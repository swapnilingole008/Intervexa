package com.example.demo.service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;
import java.util.regex.Pattern;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

/**
 * Lightweight HTTP client for local Ollama inference (default: qwen3:4b).
 * Tuned for Qwen3 4B reasoning quality & low latency:
 *  - Configurable num_ctx (default 4096) & num_predict (up to 1024)
 *  - Sharp low-temperature support (down to 0.25) for precise JSON evaluation
 *  - Anti-repetition sampling (repeat_penalty, repeat_last_n, top_p, top_k)
 *  - At most ONE retry with a shorter prompt and stronger repetition penalty
 *  - Defensive Qwen3 <think> stripping & balanced JSON object extraction
 *  - Privacy-safe debug logging (never logs raw user answers, resumes, or credentials)
 */
@Service
public class OllamaClientService {

    private static final Logger log = LoggerFactory.getLogger(OllamaClientService.class);
    private static final Pattern THINK_BLOCK = Pattern.compile("<think>.*?</think>", Pattern.DOTALL | Pattern.CASE_INSENSITIVE);
    private static final Pattern CODE_FENCE = Pattern.compile("```(?:json)?", Pattern.CASE_INSENSITIVE);
    private static final Pattern MULTI_NEWLINE = Pattern.compile("\\n{3,}");
    private static final Pattern REASONING_MONOLOGUE_START = Pattern.compile(
            "^\\s*(?:okay|alright|wait|hmm|let me|first,\\s+i\\s+need|we are (?:given|to|asked)|the user(?:'s| wants| is asking)|looking at the instructions)",
            Pattern.CASE_INSENSITIVE
    );

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final String baseUrl;
    private final String model;
    private final Duration timeout;
    private final String keepAlive;
    private final boolean think;
    private final boolean chatThink;
    private final int defaultMaxTokens;
    private final int defaultNumCtx;
    private final double defaultTopP;
    private final int defaultTopK;
    private final double defaultRepeatPenalty;
    private final int defaultRepeatLastN;

    public OllamaClientService(
            ObjectMapper objectMapper,
            @Value("${app.ai.ollama.base-url:http://localhost:11434}") String baseUrl,
            @Value("${app.ai.ollama.model:qwen3:4b}") String model,
            @Value("${app.ai.ollama.timeout-seconds:120}") long timeoutSeconds,
            @Value("${app.ai.ollama.keep-alive:10m}") String keepAlive,
            @Value("${app.ai.ollama.think:false}") boolean think,
            @Value("${app.ai.ollama.chat-think:false}") boolean chatThink,
            @Value("${app.ai.ollama.max-tokens:768}") int defaultMaxTokens,
            @Value("${app.ai.ollama.num-ctx:4096}") int defaultNumCtx,
            @Value("${app.ai.ollama.top-p:0.9}") double defaultTopP,
            @Value("${app.ai.ollama.top-k:40}") int defaultTopK,
            @Value("${app.ai.ollama.repeat-penalty:1.12}") double defaultRepeatPenalty,
            @Value("${app.ai.ollama.repeat-last-n:128}") int defaultRepeatLastN
    ) {
        this.objectMapper = objectMapper;
        this.baseUrl = baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl;
        this.model = model;
        this.timeout = Duration.ofSeconds(Math.max(10, timeoutSeconds));
        this.keepAlive = keepAlive;
        this.think = think;
        this.chatThink = chatThink;
        this.defaultMaxTokens = Math.max(128, Math.min(defaultMaxTokens, 1024));
        this.defaultNumCtx = Math.max(1024, Math.min(defaultNumCtx, 8192));
        this.defaultTopP = clamp(defaultTopP, 0.5, 0.98);
        this.defaultTopK = Math.max(10, Math.min(defaultTopK, 100));
        this.defaultRepeatPenalty = clamp(defaultRepeatPenalty, 1.05, 1.35);
        this.defaultRepeatLastN = Math.max(32, Math.min(defaultRepeatLastN, 512));
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .build();
    }

    public String getModel() {
        return model;
    }

    public String getBaseUrl() {
        return baseUrl;
    }

    public boolean isAvailable() {
        try {
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(baseUrl + "/api/tags"))
                    .timeout(Duration.ofSeconds(3))
                    .GET()
                    .build();
            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            return res.statusCode() >= 200 && res.statusCode() < 300;
        } catch (Exception e) {
            return false;
        }
    }

    /**
     * Calls Ollama /api/chat with anti-repetition sampling and at most ONE shorter-prompt retry.
     */
    public String chat(String systemPrompt, String userPrompt, boolean jsonFormat, double temperature, int numPredict) {
        boolean useThinking = !jsonFormat && (chatThink || think);
        double safeTemp = clamp(temperature, 0.25, 0.9);
        int safePredict = useThinking
                ? Math.max(1400, Math.min(Math.max(numPredict, 1800), 2048))
                : Math.max(96, Math.min(numPredict, defaultMaxTokens));

        try {
            String out = invokeOnce(systemPrompt, userPrompt, jsonFormat, safeTemp, defaultTopP, defaultRepeatPenalty, safePredict, 1);
            if (!out.isBlank()) {
                return out;
            }
            log.warn("Ollama returned blank output (model={}, json={}, attempt=1). Retrying once with compact prompt.", model, jsonFormat);
        } catch (Exception firstErr) {
            if (!isRetryable(firstErr)) {
                throw new IllegalStateException("Ollama inference failed: " + firstErr.getMessage(), firstErr);
            }
            log.warn("Ollama attempt 1 failed (model={}, json={}, reason={}). Retrying once with shorter prompt & higher repeat_penalty.",
                    model, jsonFormat, firstErr.getMessage());
        }

        // Single retry with shorter prompt, stronger anti-repetition, and safe token cap
        String shortSys = shortenPrompt(systemPrompt, 600) + " Be concise. Do not repeat words or sentences.";
        String shortUser = shortenPrompt(userPrompt, 1200);
        int retryPredict = useThinking ? 1800 : Math.min(safePredict, 512);
        double retryTemp = clamp(safeTemp + 0.12, 0.35, 0.85);
        double retryPenalty = clamp(defaultRepeatPenalty + 0.04, 1.14, 1.25);

        try {
            String retryOut = invokeOnce(shortSys, shortUser, jsonFormat, retryTemp, 0.92, retryPenalty, retryPredict, 2);
            if (retryOut.isBlank()) {
                throw new IllegalStateException("Ollama returned empty output after retry");
            }
            return retryOut;
        } catch (Exception secondErr) {
            log.warn("Ollama attempt 2 failed (model={}, json={}, reason={}). Returning fallback to caller.",
                    model, jsonFormat, secondErr.getMessage());
            throw new IllegalStateException("Ollama inference failed after retry: " + secondErr.getMessage(), secondErr);
        }
    }

    /**
     * Calls Ollama in JSON mode and parses the first balanced JSON object.
     * Retries once with a shorter prompt if parsing fails or repeat limit is hit.
     */
    public Map<String, Object> chatJson(String systemPrompt, String userPrompt, double temperature, int numPredict) {
        double safeTemp = clamp(temperature, 0.25, 0.85);
        int safePredict = Math.max(128, Math.min(numPredict, defaultMaxTokens));

        String raw1 = null;
        try {
            raw1 = invokeOnce(systemPrompt, userPrompt, true, safeTemp, defaultTopP, defaultRepeatPenalty, safePredict, 1);
            return parseFirstJsonObject(raw1);
        } catch (Exception firstErr) {
            log.warn("Ollama JSON attempt 1 failed (model={}, reason={}, outLen={}). Retrying once with compact prompt.",
                    model, firstErr.getMessage(), raw1 == null ? 0 : raw1.length());
        }

        // Exactly ONE retry with shorter prompt & stronger repetition penalty
        String shortSys = shortenPrompt(systemPrompt, 600) + " Return one compact valid JSON object only. No repetition.";
        String shortUser = shortenPrompt(userPrompt, 1200);
        int retryPredict = Math.min(safePredict, 512);
        double retryTemp = clamp(safeTemp + 0.12, 0.35, 0.82);
        double retryPenalty = clamp(defaultRepeatPenalty + 0.04, 1.14, 1.25);

        String raw2 = null;
        try {
            raw2 = invokeOnce(shortSys, shortUser, true, retryTemp, 0.92, retryPenalty, retryPredict, 2);
            return parseFirstJsonObject(raw2);
        } catch (Exception secondErr) {
            log.warn("Ollama JSON attempt 2 failed (model={}, reason={}, outLen={}). Falling back gracefully.",
                    model, secondErr.getMessage(), raw2 == null ? 0 : raw2.length());
            throw new IllegalStateException("Ollama JSON inference failed after retry: " + secondErr.getMessage(), secondErr);
        }
    }

    private String invokeOnce(
            String systemPrompt,
            String userPrompt,
            boolean jsonFormat,
            double temperature,
            double topP,
            double repeatPenalty,
            int numPredict,
            int attempt
    ) throws Exception {
        long startMs = System.currentTimeMillis();

        List<Map<String, String>> messages = new ArrayList<>();
        if (systemPrompt != null && !systemPrompt.isBlank()) {
            messages.add(Map.of("role", "system", "content", systemPrompt.trim()));
        }
        messages.add(Map.of("role", "user", "content", userPrompt == null ? "" : userPrompt.trim()));

        Map<String, Object> options = new LinkedHashMap<>();
        options.put("temperature", round2(temperature));
        options.put("top_p", round2(topP));
        options.put("top_k", defaultTopK);
        options.put("repeat_penalty", round2(repeatPenalty));
        options.put("repeat_last_n", defaultRepeatLastN);
        options.put("num_predict", numPredict);
        options.put("num_ctx", defaultNumCtx); // Configurable context window for Qwen3 4B

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("model", model);
        payload.put("messages", messages);
        payload.put("stream", false);
        // Use Ollama native thinking separation for non-JSON chat replies (qwen3:4b routes reasoning to message.thinking)
        // so message.content stays 100% pure ChatGPT/Claude-style formatted text with zero monologue leak!
        // Keep JSON interview turns on think=false for fast live voice latency.
        boolean effectiveThink = !jsonFormat && (chatThink || think);
        payload.put("think", effectiveThink);
        payload.put("keep_alive", keepAlive);
        payload.put("options", options);
        if (jsonFormat) {
            payload.put("format", "json");
        }

        String jsonBody = objectMapper.writeValueAsString(payload);
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(baseUrl + "/api/chat"))
                .timeout(timeout)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(jsonBody))
                .build();

        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        long latencyMs = System.currentTimeMillis() - startMs;

        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            String errSummary = sanitizeErrorBody(response.body());
            log.debug("Ollama HTTP error (attempt={}, status={}, latencyMs={}, model={}, err={})",
                    attempt, response.statusCode(), latencyMs, model, errSummary);
            throw new IllegalStateException("Ollama HTTP " + response.statusCode() + ": " + errSummary);
        }

        Map<String, Object> parsed = objectMapper.readValue(response.body(), new TypeReference<>() {});
        String doneReason = String.valueOf(parsed.getOrDefault("done_reason", "unknown"));
        Object evalCount = parsed.getOrDefault("eval_count", -1);

        Object messageObj = parsed.get("message");
        String rawContent = "";
        if (messageObj instanceof Map<?, ?> msgMap && msgMap.get("content") != null) {
            rawContent = String.valueOf(msgMap.get("content"));
        } else if (parsed.get("response") != null) {
            rawContent = String.valueOf(parsed.get("response"));
        }

        String cleaned = cleanOutput(rawContent, jsonFormat);
        log.debug("Ollama OK (attempt={}, model={}, json={}, sysLen={}, userLen={}, temp={}, repeatPenalty={}, numPredict={}, evalCount={}, doneReason={}, latencyMs={})",
                attempt, model, jsonFormat,
                systemPrompt == null ? 0 : systemPrompt.length(),
                userPrompt == null ? 0 : userPrompt.length(),
                round2(temperature), round2(repeatPenalty), numPredict,
                evalCount, doneReason, latencyMs);

        return cleaned;
    }

    private Map<String, Object> parseFirstJsonObject(String raw) {
        String candidate = extractFirstBalancedJsonObject(raw);
        if (candidate == null || candidate.isBlank()) {
            throw new IllegalStateException("No JSON object found in Ollama response");
        }
        try {
            return normalizeJsonKeys(objectMapper.readValue(candidate, new TypeReference<>() {}));
        } catch (Exception e) {
            // Minor cleanup: trailing commas before } or ]
            String repaired = candidate.replaceAll(",\\s*([}\\]])", "$1");
            try {
                return normalizeJsonKeys(objectMapper.readValue(repaired, new TypeReference<>() {}));
            } catch (Exception e2) {
                throw new IllegalStateException("Invalid JSON returned by Ollama: " + e2.getMessage(), e2);
            }
        }
    }

    private Map<String, Object> normalizeJsonKeys(Map<String, Object> raw) {
        Map<String, Object> normalized = new LinkedHashMap<>();
        if (raw == null) return normalized;
        for (Map.Entry<String, Object> entry : raw.entrySet()) {
            String key = entry.getKey() == null ? "" : entry.getKey().trim();
            normalized.put(key, entry.getValue());
        }
        return normalized;
    }

    private String cleanOutput(String raw, boolean jsonFormat) {
        if (raw == null) return "";
        String cleaned = THINK_BLOCK.matcher(raw).replaceAll("").trim();
        int closeIdx = cleaned.toLowerCase(Locale.ROOT).indexOf("</think>");
        if (closeIdx >= 0) {
            cleaned = cleaned.substring(closeIdx + "</think>".length()).trim();
        }
        cleaned = MULTI_NEWLINE.matcher(cleaned).replaceAll("\n\n").trim();
        if (jsonFormat) return cleaned;
        String collapsed = collapseRepeatedLines(cleaned);
        return stripLeakedReasoning(collapsed);
    }

    /**
     * Safety net for thinking-capable models (e.g., Qwen3 4B 2507):
     * if raw chain-of-thought leaks into content without a closing </think> tag,
     * discard the monologue cleanly instead of showing it to the user.
     */
    private String stripLeakedReasoning(String text) {
        if (text == null || text.isBlank()) return "";
        if (!REASONING_MONOLOGUE_START.matcher(text).find()) {
            return text;
        }
        // Check if an explicit final warning line exists
        int warnIdx = text.indexOf("⚠️");
        if (warnIdx >= 0) {
            return text.substring(warnIdx).trim();
        }
        // Check if a clean markdown answer heading follows the reasoning monologue
        int headingIdx = text.indexOf("\n#");
        if (headingIdx >= 0 && headingIdx < text.length() - 20) {
            return text.substring(headingIdx).trim();
        }
        // Otherwise signal blank so OllamaClientService retries / caller uses clean fallback
        log.warn("Suppressed unclosed Qwen3 reasoning monologue from chat response (len={}).", text.length());
        return "";
    }

    private String extractFirstBalancedJsonObject(String raw) {
        if (raw == null) return "";
        String s = CODE_FENCE.matcher(raw).replaceAll("").trim();
        int start = s.indexOf('{');
        if (start < 0) return "";

        int depth = 0;
        boolean inString = false;
        boolean escaped = false;
        for (int i = start; i < s.length(); i++) {
            char c = s.charAt(i);
            if (escaped) {
                escaped = false;
                continue;
            }
            if (c == '\\' && inString) {
                escaped = true;
                continue;
            }
            if (c == '"') {
                inString = !inString;
                continue;
            }
            if (!inString) {
                if (c == '{') depth++;
                else if (c == '}') {
                    depth--;
                    if (depth == 0) {
                        return s.substring(start, i + 1);
                    }
                }
            }
        }
        // Fallback if truncated right before closing brace
        return s.substring(start) + (depth > 0 ? "}".repeat(Math.min(depth, 3)) : "");
    }

    private String collapseRepeatedLines(String text) {
        String[] lines = text.split("\\r?\\n");
        StringBuilder out = new StringBuilder();
        String prevNorm = "";
        int repeats = 0;
        for (String line : lines) {
            String norm = line.trim().toLowerCase(Locale.ROOT);
            // Never collapse short structural/code lines like "}", ");", "end", etc.
            boolean isRepeatableProse = norm.length() >= 12 && norm.matches(".*[a-z]{3,}.*");
            if (isRepeatableProse && norm.equals(prevNorm)) {
                repeats++;
                if (repeats >= 1) continue;
            } else {
                repeats = 0;
                prevNorm = norm;
            }
            if (out.length() > 0) out.append('\n');
            out.append(line);
        }
        return out.toString().trim();
    }

    private boolean isRetryable(Exception e) {
        String msg = e.getMessage() == null ? "" : e.getMessage().toLowerCase(Locale.ROOT);
        return msg.contains("repeat limit")
                || msg.contains("prediction aborted")
                || msg.contains("http 500")
                || msg.contains("http 503")
                || msg.contains("invalid json")
                || msg.contains("empty output")
                || msg.contains("timed out");
    }

    private String shortenPrompt(String text, int maxChars) {
        if (text == null) return "";
        String trimmed = text.replaceAll("\\s+", " ").trim();
        return trimmed.length() <= maxChars ? trimmed : trimmed.substring(0, maxChars);
    }

    private String sanitizeErrorBody(String body) {
        if (body == null || body.isBlank()) return "Empty error response";
        String compact = body.replaceAll("\\s+", " ").trim();
        return compact.length() > 200 ? compact.substring(0, 200) : compact;
    }

    private double clamp(double v, double min, double max) {
        return Math.max(min, Math.min(max, v));
    }

    private double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }
}
