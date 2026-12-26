package com.example.demo.controller;

import java.util.*;

import org.springframework.web.bind.annotation.*;

import com.example.demo.Entity.User;
import com.example.demo.service.AiService;
import com.example.demo.service.AuthUserHelper;
import com.example.demo.service.CodingService;
import com.example.demo.service.MlMockService;

@RestController
@RequestMapping("/api")
public class CodingController {

    private final AuthUserHelper authUserHelper;
    private final CodingService codingService;
    private final MlMockService mlMockService;
    private final AiService aiService;

    public CodingController(
            AuthUserHelper authUserHelper,
            CodingService codingService,
            MlMockService mlMockService,
            AiService aiService
    ) {
        this.authUserHelper = authUserHelper;
        this.codingService = codingService;
        this.mlMockService = mlMockService;
        this.aiService = aiService;
    }

    @GetMapping("/coding/meta")
    public Map<String, Object> getMeta() {
        return codingService.getMeta();
    }

    @GetMapping("/coding/problems")
    public Map<String, Object> getProblems(
            @RequestParam(defaultValue = "") String search,
            @RequestParam(defaultValue = "All") String difficulty,
            @RequestParam(defaultValue = "All") String topic,
            @RequestParam(defaultValue = "All") String company,
            @RequestParam(defaultValue = "All") String status,
            @RequestParam(defaultValue = "false") boolean bookmarksOnly,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "asc") String sortOrder,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int pageSize
    ) {
        User user = authUserHelper.requireCurrentUser();
        return codingService.getProblems(user, search, difficulty, topic, company, status, bookmarksOnly, sortBy, sortOrder, page, pageSize);
    }

    @GetMapping("/coding/problems/{id}")
    public Map<String, Object> getProblemById(@PathVariable Long id) {
        User user = authUserHelper.requireCurrentUser();
        return codingService.getProblemDetail(user, id);
    }

    @PostMapping("/coding/problems/{id}/bookmark")
    public Map<String, Object> toggleBookmark(@PathVariable Long id) {
        User user = authUserHelper.requireCurrentUser();
        return codingService.toggleBookmark(user, id);
    }

    @PutMapping("/coding/problems/{id}/code")
    public Map<String, Object> saveCode(@PathVariable Long id, @RequestBody Map<String, String> body) {
        User user = authUserHelper.requireCurrentUser();
        return codingService.saveUserCode(
                user,
                id,
                body.getOrDefault("language", "javascript"),
                body.getOrDefault("code", "")
        );
    }

    @PostMapping("/coding/run")
    public Map<String, Object> runCode(@RequestBody Map<String, Object> body) {
        User user = authUserHelper.requireCurrentUser();
        Long problemId = ((Number) body.get("problemId")).longValue();
        String language = String.valueOf(body.getOrDefault("language", "javascript"));
        String code = String.valueOf(body.getOrDefault("code", ""));
        String customInput = body.get("customInput") == null ? null : String.valueOf(body.get("customInput"));
        return codingService.runCode(user, problemId, language, code, customInput);
    }

    @PostMapping("/coding/submit")
    public Map<String, Object> submitCode(@RequestBody Map<String, Object> body) {
        User user = authUserHelper.requireCurrentUser();
        Long problemId = ((Number) body.get("problemId")).longValue();
        String language = String.valueOf(body.getOrDefault("language", "javascript"));
        String code = String.valueOf(body.getOrDefault("code", ""));
        return codingService.submitCode(user, problemId, language, code);
    }

    @GetMapping("/coding/submissions")
    public List<Map<String, Object>> getSubmissions() {
        User user = authUserHelper.requireCurrentUser();
        return codingService.getSubmissions(user);
    }

    @GetMapping("/coding/daily")
    public Map<String, Object> getDailyChallenge() {
        User user = authUserHelper.requireCurrentUser();
        return codingService.getDailyChallenge(user);
    }

    @GetMapping("/coding/statistics")
    public Map<String, Object> getStatistics() {
        User user = authUserHelper.requireCurrentUser();
        return codingService.getStatistics(user);
    }

    @GetMapping("/coding/topics")
    public List<Map<String, Object>> getTopicProgress() {
        User user = authUserHelper.requireCurrentUser();
        return codingService.getTopicProgress(user);
    }

    @GetMapping("/coding/recommendations")
    public List<Map<String, Object>> getRecommendations() {
        User user = authUserHelper.requireCurrentUser();
        return codingService.getRecommendations(user);
    }

    @GetMapping("/coding/assistant/actions")
    public List<Map<String, String>> getAssistantActions() {
        return mlMockService.getCodingAiActions();
    }

    @SuppressWarnings("unchecked")
    @PostMapping("/coding/assistant")
    public Map<String, Object> askCodingAssistant(@RequestBody Map<String, Object> body) {
        User user = authUserHelper.requireCurrentUser();
        Long problemId = ((Number) body.get("problemId")).longValue();
        Map<String, Object> problem = codingService.getProblemDetail(user, problemId);
        String action = String.valueOf(body.getOrDefault("action", "hint"));
        String language = String.valueOf(body.getOrDefault("language", "javascript"));
        String userCode = String.valueOf(body.getOrDefault("userCode", ""));
        String customPrompt = body.get("customPrompt") == null ? "" : String.valueOf(body.get("customPrompt"));
        int hintLevel = body.get("currentHintLevel") instanceof Number n ? n.intValue() : 1;

        // For code-debug / review questions, execute the user's actual code against visible tests first
        // so the AI debugger NEVER hallucinates fake "infinite loop" bugs on passing code!
        String executionSummary = "";
        boolean wantsDebugCheck = "debug".equalsIgnoreCase(action)
                || (userCode != null && !userCode.isBlank() && customPrompt.toLowerCase(Locale.ROOT).matches(
                        ".*\\b(my\\s+code|this\\s+code|in\\s+my|err|error|errors|bug|bugs|wrong|fix|issue|issues|mistake|fail|failing|not\\s+working|comment|commented|check\\s+code|review|debug|compile|syntax)\\b.*"
                ));
        if (wantsDebugCheck && userCode != null && !userCode.isBlank()) {
            try {
                Map<String, Object> runRes = codingService.runCode(user, problemId, language, userCode, null);
                executionSummary = summarizeExecutionForAi(runRes);
            } catch (Exception ignored) {
                executionSummary = "";
            }
        }

        return aiService.answerCodingAssistant(
                action,
                problemId,
                String.valueOf(problem.get("title")),
                (List<String>) problem.get("topics"),
                (List<String>) problem.get("constraints"),
                (List<Map<String, String>>) problem.get("examples"),
                language,
                userCode,
                customPrompt,
                hintLevel,
                executionSummary
        );
    }

    @SuppressWarnings("unchecked")
    private String summarizeExecutionForAi(Map<String, Object> runRes) {
        if (runRes == null || runRes.isEmpty()) return "";
        String status = String.valueOf(runRes.getOrDefault("status", "Unknown"));
        String err = runRes.get("error") == null ? "" : String.valueOf(runRes.get("error")).trim();
        Object resultsObj = runRes.get("results");
        int passed = 0;
        int total = 0;
        String firstFail = "";
        if (resultsObj instanceof List<?> list) {
            total = list.size();
            for (Object item : list) {
                if (item instanceof Map<?, ?> r) {
                    boolean ok = Boolean.TRUE.equals(r.get("passed"));
                    if (ok) {
                        passed++;
                    } else if (firstFail.isEmpty()) {
                        firstFail = "Input=" + r.get("input") + " | Expected=" + r.get("expected") + " | Actual=" + r.get("actual");
                    }
                }
            }
        }
        if ("Accepted".equalsIgnoreCase(status) || (total > 0 && passed == total && err.isEmpty())) {
            return "PASSED:" + passed + "/" + total;
        }
        StringBuilder sb = new StringBuilder("FAILED status=").append(status);
        if (total > 0) sb.append(" (").append(passed).append("/").append(total).append(" passed)");
        if (!err.isEmpty()) sb.append(" | Error: ").append(err.length() > 400 ? err.substring(0, 400) : err);
        if (!firstFail.isEmpty()) sb.append(" | First failing case: ").append(firstFail);
        return sb.toString();
    }

    @GetMapping("/contests")
    public List<Map<String, Object>> getContests() {
        User user = authUserHelper.requireCurrentUser();
        return codingService.getContests(user);
    }

    @PostMapping("/contests/{slug}/register")
    public Map<String, Object> registerContest(@PathVariable String slug) {
        User user = authUserHelper.requireCurrentUser();
        return codingService.registerForContest(user, slug);
    }

    @GetMapping("/contests/leaderboard")
    public List<Map<String, Object>> getLeaderboard() {
        User user = authUserHelper.requireCurrentUser();
        return codingService.getContestLeaderboard(user);
    }
}
