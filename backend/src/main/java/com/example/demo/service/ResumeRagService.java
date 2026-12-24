package com.example.demo.service;

import java.util.*;
import java.util.regex.Pattern;

import org.springframework.stereotype.Service;

import com.example.demo.Entity.Resume;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

/**
 * Lightweight, zero-dependency in-app RAG retriever for uploaded resumes.
 * Tuned for 8 GB RAM / Intel integrated graphics:
 * - No external vector DB (Chroma/Qdrant) or extra Python sidecar needed for 1-2 page resumes.
 * - Section-aware overlapping chunking + TF/IDF-like weighted keyword overlap retrieval (<1 ms per turn).
 * - Produces compact, grounded resume snippets for Ollama qwen3:1.7b prompts.
 */
@Service
public class ResumeRagService {

    private static final int DEFAULT_CHUNK_CHARS = 420;
    private static final int DEFAULT_OVERLAP_CHARS = 80;

    private static final Pattern SECTION_HEADER = Pattern.compile(
            "(?i)^(projects?|academic projects?|personal projects?|experience|work experience|internships?|employment|skills?|technical skills?|technologies|education|certifications?|achievements?|summary|objective|profile)\\s*:?\\s*$"
    );

    private static final Set<String> STOPWORDS = Set.of(
            "the", "and", "for", "with", "that", "this", "from", "are", "was", "were",
            "have", "has", "had", "into", "using", "used", "your", "you", "about", "what",
            "how", "why", "when", "where", "which", "can", "will", "would", "could", "should",
            "not", "but", "all", "any", "one", "two", "also", "more", "some", "than", "then",
            "them", "they", "their", "our", "out", "over", "very", "just", "know", "like", "explain"
    );

    private final ObjectMapper objectMapper;

    public ResumeRagService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public record ResumeChunk(String section, String text) {}

    /**
     * Splits resume text into section-aware overlapping chunks (~350-450 chars each).
     */
    public List<ResumeChunk> chunkResume(String extractedText, int maxChunkChars, int overlapChars) {
        if (extractedText == null || extractedText.isBlank()) {
            return List.of();
        }
        int limit = Math.max(200, maxChunkChars);
        int overlap = Math.max(0, Math.min(overlapChars, limit / 3));

        String normalized = extractedText.replace("\r\n", "\n").replace('\r', '\n');
        String[] lines = normalized.split("\n");

        List<ResumeChunk> chunks = new ArrayList<>();
        String currentSection = "Overview";
        StringBuilder buf = new StringBuilder();

        for (String rawLine : lines) {
            String line = rawLine.trim();
            if (line.isEmpty()) {
                if (buf.length() >= limit / 2) {
                    chunks.add(new ResumeChunk(currentSection, buf.toString().trim()));
                    String tail = keepOverlapTail(buf.toString(), overlap);
                    buf.setLength(0);
                    if (!tail.isEmpty()) buf.append(tail).append(' ');
                }
                continue;
            }

            if (line.length() <= 40 && SECTION_HEADER.matcher(line).matches()) {
                if (buf.length() > 0) {
                    chunks.add(new ResumeChunk(currentSection, buf.toString().trim()));
                    buf.setLength(0);
                }
                currentSection = line.replaceAll(":$", "").trim();
                continue;
            }

            if (buf.length() + line.length() + 1 > limit && buf.length() > 0) {
                chunks.add(new ResumeChunk(currentSection, buf.toString().trim()));
                String tail = keepOverlapTail(buf.toString(), overlap);
                buf.setLength(0);
                if (!tail.isEmpty()) buf.append(tail).append(' ');
            }
            buf.append(line).append(' ');
        }

        if (buf.length() > 0) {
            chunks.add(new ResumeChunk(currentSection, buf.toString().trim()));
        }
        return chunks;
    }

    /**
     * Retrieves the top-K most relevant resume chunks using lightweight TF/IDF-style keyword scoring.
     * Boosts Projects & Experience chunks so interview questions probe real candidate work.
     */
    public String retrieveRelevantContext(Resume resume, String query, int topK) {
        if (resume == null) return "";
        String extracted = resume.getExtractedText();
        List<ResumeChunk> chunks = chunkResume(extracted, DEFAULT_CHUNK_CHARS, DEFAULT_OVERLAP_CHARS);

        if (chunks.isEmpty()) {
            return buildResumeInterviewSeed(resume);
        }

        int k = Math.max(1, Math.min(topK, 4));
        Set<String> queryTokens = tokenize(query);
        // Compute document frequency (DF) across chunks for IDF weighting
        Map<String, Integer> df = new HashMap<>();
        List<Map<String, Integer>> tfList = new ArrayList<>();
        for (ResumeChunk c : chunks) {
            Map<String, Integer> tf = termFrequency(c.section() + " " + c.text());
            tfList.add(tf);
            for (String term : tf.keySet()) {
                df.merge(term, 1, Integer::sum);
            }
        }

        int n = chunks.size();
        boolean queryMentionsProject = query != null && query.toLowerCase(Locale.ROOT).matches(".*(project|built|experience|intern|work|resume|app|system).*");

        List<double[]> scored = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            ResumeChunk c = chunks.get(i);
            Map<String, Integer> tf = tfList.get(i);
            double score = 0.0;

            for (String qt : queryTokens) {
                int count = tf.getOrDefault(qt, 0);
                if (count > 0) {
                    double idf = Math.log((n + 1.0) / (df.getOrDefault(qt, 1) + 0.5)) + 1.0;
                    score += (1.0 + Math.log(count)) * idf;
                }
            }

            // Boost Projects, Experience & Skills sections so technical interviews stay grounded
            String secLower = c.section().toLowerCase(Locale.ROOT);
            if (secLower.contains("project")) score += queryMentionsProject ? 2.4 : 1.4;
            else if (secLower.contains("experience") || secLower.contains("intern")) score += queryMentionsProject ? 2.0 : 1.2;
            else if (secLower.contains("skill") || secLower.contains("tech")) score += 0.9;
            else if (secLower.contains("education") && score == 0.0) score -= 0.3;

            // Slight preference for substantive chunks over 2-word headers
            if (c.text().length() < 40) score *= 0.4;
            scored.add(new double[]{i, score});
        }

        scored.sort((a, b) -> Double.compare(b[1], a[1]));

        StringBuilder out = new StringBuilder();
        int maxTotalChars = 720;
        int added = 0;
        for (double[] pair : scored) {
            if (added >= k || out.length() >= maxTotalChars) break;
            ResumeChunk c = chunks.get((int) pair[0]);
            String snippet = "[" + c.section() + "] " + c.text();
            int remaining = maxTotalChars - out.length();
            if (remaining < 60) break;
            if (snippet.length() > remaining) {
                snippet = snippet.substring(0, remaining - 3).trim() + "...";
            }
            if (out.length() > 0) out.append("\n");
            out.append(snippet);
            added++;
        }

        return out.toString();
    }

    /**
     * Builds a compact, high-signal summary (skills + project titles + experience summary)
     * ideal for the opening question and fallback question generation.
     */
    public String buildResumeInterviewSeed(Resume resume) {
        if (resume == null) return "";
        Map<String, Object> parsed = parseJsonMap(resume.getParsedJson());
        StringBuilder seed = new StringBuilder();

        List<String> skills = extractSkillsList(resume);
        if (!skills.isEmpty()) {
            seed.append("Skills: ").append(String.join(", ", skills.stream().limit(10).toList()));
        }

        List<String> projects = extractProjectsList(resume);
        if (!projects.isEmpty()) {
            if (seed.length() > 0) seed.append(" | ");
            seed.append("Projects: ").append(String.join("; ", projects.stream().limit(4).toList()));
        }

        String exp = parsed.get("experienceSummary") != null ? String.valueOf(parsed.get("experienceSummary")).trim() : "";
        if (!exp.isEmpty() && !exp.toLowerCase(Locale.ROOT).contains("ollama offline")) {
            if (seed.length() > 0) seed.append(" | ");
            seed.append("Background: ").append(truncate(exp, 180));
        }

        if (seed.length() == 0 && resume.getExtractedText() != null && !resume.getExtractedText().isBlank()) {
            seed.append(truncate(resume.getExtractedText().replaceAll("\\s+", " ").trim(), 480));
        }
        return truncate(seed.toString(), 620);
    }

    /**
     * Extracts clean skill strings from parsedJson (handles both CSV string and JSON array).
     */
    public List<String> extractSkillsList(Resume resume) {
        if (resume == null) return List.of();
        Map<String, Object> parsed = parseJsonMap(resume.getParsedJson());
        Object skillsObj = parsed.get("extractedSkills");
        List<String> out = new ArrayList<>();
        if (skillsObj instanceof List<?> list) {
            for (Object item : list) {
                String t = String.valueOf(item).trim();
                if (!t.isEmpty()) out.add(t);
            }
        } else if (skillsObj != null) {
            for (String s : String.valueOf(skillsObj).split(",")) {
                String t = s.trim();
                if (!t.isEmpty() && !"general software engineering".equalsIgnoreCase(t)) out.add(t);
            }
        }
        return out.stream().distinct().limit(15).toList();
    }

    /**
     * Extracts project titles/summaries from parsedJson.
     */
    public List<String> extractProjectsList(Resume resume) {
        if (resume == null) return List.of();
        Map<String, Object> parsed = parseJsonMap(resume.getParsedJson());
        Object projObj = parsed.get("projects");
        List<String> out = new ArrayList<>();
        if (projObj instanceof List<?> list) {
            for (Object item : list) {
                String t = String.valueOf(item).trim();
                if (!t.isEmpty()) out.add(truncate(t, 120));
            }
        } else if (projObj != null) {
            String s = String.valueOf(projObj).trim();
            if (!s.isEmpty() && !s.equals("[]")) {
                for (String part : s.split("[;|]")) {
                    String t = part.trim();
                    if (!t.isEmpty()) out.add(truncate(t, 120));
                }
            }
        }
        return out.stream().distinct().limit(5).toList();
    }

    /**
     * Builds a grounded fallback opening question directly referencing the uploaded resume's
     * first project or top extracted skills when Ollama times out or falls back.
     */
    public Map<String, String> buildResumeFallbackOpener(Resume resume, String safeType) {
        List<String> projects = extractProjectsList(resume);
        List<String> skills = extractSkillsList(resume);

        if (!projects.isEmpty()) {
            String proj = projects.get(0);
            String shortTitle = proj.split("[:\\-–]")[0].trim();
            if (shortTitle.isEmpty()) shortTitle = proj;
            return Map.of(
                    "questionText", "I see the project \"" + shortTitle + "\" on your resume. Can you briefly explain what problem it solves and which technologies you used?",
                    "topic", "Resume Project: " + truncate(shortTitle, 32),
                    "questionType", "Resume Project",
                    "questionSource", "RESUME_RAG",
                    "expectedConcepts", skills.isEmpty() ? "Architecture, key technologies, your role" : String.join(", ", skills.stream().limit(4).toList()),
                    "hintText", "Start with the goal of the project, the main stack you chose, and one challenge you solved."
            );
        }

        if (!skills.isEmpty()) {
            String topSkill = skills.get(0);
            String second = skills.size() > 1 ? " and " + skills.get(1) : "";
            return Map.of(
                    "questionText", "Your resume highlights experience with " + topSkill + second + ". Can you share how you have used " + topSkill + " in a real project or coursework?",
                    "topic", "Resume Skill: " + truncate(topSkill, 28),
                    "questionType", "Resume-Based",
                    "questionSource", "RESUME_RAG",
                    "expectedConcepts", String.join(", ", skills.stream().limit(4).toList()),
                    "hintText", "Give a specific example showing what you built and why you chose that tool or concept."
            );
        }

        return Map.of(
                "questionText", "Could you walk me through one key project from your resume and explain the main technical challenge you solved?",
                "topic", "Resume Walkthrough",
                "questionType", safeType != null && !safeType.isBlank() ? safeType : "Resume-Based",
                "questionSource", "RESUME_RAG",
                "expectedConcepts", "Project goal, architecture, personal contribution, challenge solved",
                "hintText", "Keep it concise: problem statement, stack, your exact contribution, and outcome."
        );
    }

    private String keepOverlapTail(String text, int overlap) {
        if (overlap <= 0 || text == null || text.isEmpty()) return "";
        String t = text.trim();
        if (t.length() <= overlap) return t;
        int start = t.length() - overlap;
        int spaceIdx = t.indexOf(' ', start);
        return spaceIdx >= 0 && spaceIdx < t.length() - 1 ? t.substring(spaceIdx + 1).trim() : t.substring(start).trim();
    }

    private Map<String, Integer> termFrequency(String text) {
        Map<String, Integer> tf = new HashMap<>();
        for (String tok : tokenize(text)) {
            tf.merge(tok, 1, Integer::sum);
        }
        return tf;
    }

    private Set<String> tokenize(String text) {
        if (text == null || text.isBlank()) return Set.of();
        Set<String> tokens = new HashSet<>();
        for (String w : text.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9+#.\\s]", " ").split("\\s+")) {
            String clean = w.replaceAll("^[.]+|[.]+$", "");
            if (clean.length() >= 2 && !STOPWORDS.contains(clean)) {
                tokens.add(clean);
            }
        }
        return tokens;
    }

    private Map<String, Object> parseJsonMap(String json) {
        if (json == null || json.isBlank()) return Map.of();
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return Map.of();
        }
    }

    private String truncate(String s, int max) {
        if (s == null) return "";
        String t = s.trim();
        return t.length() > max ? t.substring(0, max).trim() + "..." : t;
    }
}
