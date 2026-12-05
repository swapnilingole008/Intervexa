package com.example.demo.service;

import java.util.*;

import org.springframework.stereotype.Service;

/**
 * Static ML Model Output Service.
 * Our ML inference pipeline is not integrated yet, so this service provides
 * structured, realistic static responses for AI interview evaluation,
 * resume analysis, speech/behavioral diagnostics, and coding copilot coaching.
 */
@Service
public class MlMockService {

    public List<Map<String, String>> getDashboardAssistantSuggestions() {
        return List.of(
                Map.of("text", "Practice questions for Java", "icon", "MessageSquare"),
                Map.of("text", "Analyze my weak topics", "icon", "BarChart3"),
                Map.of("text", "System design interview tips", "icon", "Lightbulb")
        );
    }

    public Map<String, Object> answerDashboardAssistant(String message, String userName) {
        String q = message == null ? "" : message.trim();
        String reply;
        if (q.equalsIgnoreCase("Practice questions for Java")) {
            reply = "Here are 3 frequently asked Java questions for senior roles:\n"
                    + "1. How does Java's ConcurrentHashMap achieve thread safety without locking the whole table?\n"
                    + "2. What is the difference between G1GC and ZGC?\n"
                    + "3. Explain the Java Memory Model with happens-before relationships.";
        } else if (q.equalsIgnoreCase("Analyze my weak topics")) {
            reply = "Based on our ML evaluation model, your lowest confidence area is System Design (78%) — "
                    + "specifically Cache Invalidation and Partitioning. Technical Accuracy is strong at 88%.";
        } else if (q.equalsIgnoreCase("System design interview tips")) {
            reply = "Key strategy: 1) Clarify functional & non-functional requirements (QPS, storage, latency). "
                    + "2) Sketch high-level API & data models. 3) Deep dive into bottlenecks (replication, sharding, caching).";
        } else {
            reply = "Great question on \"" + q + "\", " + (userName != null ? userName : "Candidate")
                    + ". Focus on stating constraints upfront, walking through time/space trade-offs, and validating edge cases before finalizing your solution.";
        }
        return Map.of("reply", reply, "source", "ml-static-v1");
    }

    public List<Map<String, String>> getCodingAiActions() {
        return List.of(
                Map.of("id", "hint", "label", "Get Progressive Hint", "icon", "Lightbulb", "desc", "Step-by-step guidance without spoiling the solution"),
                Map.of("id", "explain_problem", "label", "Explain Problem", "icon", "BookOpen", "desc", "Understand requirements with intuitive real-world examples"),
                Map.of("id", "explain_code", "label", "Explain My Code", "icon", "Code2", "desc", "Line-by-line walkthrough of your current implementation"),
                Map.of("id", "debug", "label", "Debug & Find Bugs", "icon", "Bug", "desc", "Check edge cases, off-by-one errors & potential runtime pitfalls"),
                Map.of("id", "optimize", "label", "Optimize My Approach", "icon", "Zap", "desc", "Improve time/space complexity towards optimal bounds"),
                Map.of("id", "complexity", "label", "Complexity Analysis", "icon", "BarChart3", "desc", "Formal Big-O Time & Space complexity breakdown"),
                Map.of("id", "approaches", "label", "Compare Approaches", "icon", "GitCompare", "desc", "Brute Force vs. Better vs. Optimal trade-offs"),
                Map.of("id", "similar", "label", "Similar Questions", "icon", "Compass", "desc", "Recommended follow-up questions to reinforce patterns")
        );
    }

    public Map<String, Object> answerCodingAssistant(
            String action,
            Long problemId,
            String problemTitle,
            List<String> topics,
            List<String> constraints,
            List<Map<String, String>> examples,
            String language,
            String userCode,
            int currentHintLevel
    ) {
        String safeCode = userCode == null ? "" : userCode.trim();
        String primaryTopic = (topics != null && !topics.isEmpty()) ? topics.get(0) : "Hashing or Two Pointers";

        switch (action == null ? "" : action) {
            case "hint" -> {
                List<String> hints;
                if ("Two Sum".equals(problemTitle)) {
                    hints = List.of(
                            "💡 **Hint 1 (Observation)**: A brute force search checks all pairs (i, j), taking O(N²) time. Can you check if the complement `target - nums[i]` has already been seen in O(1) time?",
                            "💡 **Hint 2 (Data Structure)**: Maintain a Hash Map where keys are numbers seen so far and values are their indices.",
                            "💡 **Hint 3 (Algorithm)**: In a single pass, check `map.containsKey(target - nums[i])`. If found, return `[map.get(target - nums[i]), i]`; otherwise store `nums[i] -> i`."
                    );
                } else if ("Longest Substring Without Repeating Characters".equals(problemTitle)) {
                    hints = List.of(
                            "💡 **Hint 1 (Observation)**: All characters inside a valid substring must be unique. When you hit a duplicate, contract from the left.",
                            "💡 **Hint 2 (Pattern)**: Use a **Sliding Window** `[left, right]` with a Hash Map storing each character's last seen index.",
                            "💡 **Hint 3 (Algorithm)**: If `s[right]` was seen at `prevIdx >= left`, set `left = prevIdx + 1` and update `maxLen`."
                    );
                } else {
                    hints = List.of(
                            "💡 **Hint 1**: Break down the constraints for **" + problemTitle + "**. Identify the bottleneck in the naive approach.",
                            "💡 **Hint 2**: Apply **" + primaryTopic + "** to eliminate redundant scans.",
                            "💡 **Hint 3**: Trace the state invariant on the sample input before writing your loop."
                    );
                }
                int level = Math.min(Math.max(currentHintLevel, 1), hints.size());
                int nextLevel = level < hints.size() ? level + 1 : level;
                String text = "### 🎯 Level " + level + " Hint\n\n" + hints.get(level - 1)
                        + "\n\n*Click \"Next Hint\" when you need a deeper clue.*";
                return Map.of("text", text, "hintLevel", nextLevel, "hasMoreHints", level < hints.size());
            }
            case "explain_problem" -> {
                String consText = constraints == null ? "" : String.join("\n", constraints.stream().map(c -> "- `" + c + "`").toList());
                String exText = "";
                if (examples != null && !examples.isEmpty()) {
                    Map<String, String> ex = examples.get(0);
                    exText = "**Example Walkthrough:**\nInput: `" + ex.getOrDefault("input", "")
                            + "`\nOutput: `" + ex.getOrDefault("output", "")
                            + "`\nWhy: " + ex.getOrDefault("explanation", "");
                }
                String text = "### 📘 Problem Explanation: " + problemTitle + "\n\n"
                        + "**Core Objective:** Solve **" + problemTitle + "** efficiently within the given bounds.\n\n"
                        + "**Key Requirements:**\n" + consText + "\n\n"
                        + exText + "\n\n**Edge Cases to Watch:**\n1. Empty or minimal length inputs\n2. Boundary values\n3. Duplicate or negative entries.";
                return Map.of("text", text);
            }
            case "explain_code" -> {
                String snippet = safeCode.isEmpty() ? "// (No code written yet)" : safeCode;
                String tip = safeCode.length() < 50
                        ? "⚠️ *Tip: Add your core implementation in the editor for a deeper line-by-line inspection.*"
                        : "✅ *Structure looks clean. Verify all return types and edge conditions against the problem signature.*";
                String text = "### 🔍 Code Walkthrough (" + language + ")\n\n```" + language + "\n" + snippet
                        + "\n```\n\n**Walkthrough Summary:**\n1. Signature declares entrypoint for **" + problemTitle
                        + "**.\n2. Intermediate variables maintain loop invariants.\n3. Final expression returns the computed output.\n\n" + tip;
                return Map.of("text", text);
            }
            case "debug" -> {
                String text = "### 🐞 Bug & Edge Case Inspection\n\nAnalyzed your **" + language + "** solution for **" + problemTitle + "**:\n\n"
                        + "1. **Empty / Null Input**: Guard against zero-length arrays or strings before indexing.\n"
                        + "2. **Off-by-One Bounds**: Verify loop termination (`< length` vs `<= length - 1`).\n"
                        + "3. **Integer Overflow**: Use 64-bit types if intermediate sums exceed `10^9`.\n"
                        + "4. **Duplicate Handling**: Ensure duplicate elements don't overwrite required state.\n\n"
                        + "*Click **Run Code** to validate against the test suite.*";
                return Map.of("text", text);
            }
            case "optimize" -> {
                String text = "### ⚡ Optimization Opportunities\n\nFor **" + problemTitle + "**:\n"
                        + "- **Target Time Complexity:** `O(N)` or `O(N log N)`\n"
                        + "- **Target Space Complexity:** `O(1)` or `O(N)`\n\n"
                        + "**Recommended Techniques:**\n1. Replace nested scans with a Hash Map / Set lookup.\n"
                        + "2. Use Two Pointers or Sliding Window when order permits.\n3. Add early termination when a result is guaranteed.";
                return Map.of("text", text);
            }
            case "complexity" -> {
                String text = "### 📊 Formal Complexity Analysis\n\n"
                        + "- **Time Complexity:** `O(N)` — Single pass over input elements.\n"
                        + "- **Space Complexity:** `O(N)` — Auxiliary lookup structure.\n\n"
                        + "| Input Size (N) | O(N²) | O(N log N) | O(N) |\n|---|---|---|---|\n"
                        + "| 1,000 | 1,000,000 | ~10,000 | 1,000 |\n"
                        + "| 100,000 | TLE ❌ | ~1.7M ✅ | 100,000 ✅ |";
                return Map.of("text", text);
            }
            case "approaches" -> {
                String text = "### ⚖️ Approach Comparison for " + problemTitle + "\n\n"
                        + "1. **Brute Force (`O(N²)` / `O(1)`)**: Nested loops checking every pair. Simple but hits TLE on large inputs.\n"
                        + "2. **Better (`O(N log N)`)**: Sort input first and apply Binary Search or Two Pointers.\n"
                        + "3. **Optimal (`O(N)` / `O(N)`)**: Single-pass " + primaryTopic + " solution ideal for FAANG interviews.";
                return Map.of("text", text);
            }
            case "similar" -> {
                String text = "### 🧭 Recommended Next Questions\n\n"
                        + "1. **#2 Valid Anagram** (Easy) — Frequency counting & hash maps\n"
                        + "2. **#3 Longest Substring Without Repeating Characters** (Medium) — Dynamic sliding window\n"
                        + "3. **#5 Maximum Subarray** (Medium) — Kadane's dynamic greedy pattern\n"
                        + "4. **#11 Trapping Rain Water** (Hard) — Multi-pointer elevation boundaries";
                return Map.of("text", text);
            }
            default -> {
                return Map.of("text", "I'm your Intervexa AI Coding Copilot for **" + problemTitle
                        + "**. Select an action button or ask about hints, debugging, complexity, or optimal approaches!");
            }
        }
    }

    public Map<String, Object> analyzeResumeStatic(String fileName) {
        return Map.of(
                "score", 84.5,
                "extractedSkills", "Java, Spring Boot, React.js, MySQL, REST APIs, Data Structures & Algorithms",
                "missingSkills", "Kubernetes, Redis Distributed Caching, Apache Kafka",
                "suggestions", "Quantify backend throughput improvements (e.g. latency reduced by 35%) and highlight system design ownership for " + fileName + "."
        );
    }

    public List<Map<String, String>> generateInterviewQuestionsStatic(String topic, String difficulty, String company) {
        return List.of(
                Map.of(
                        "questionText", "Walk me through your most technically challenging backend or full-stack project and explain one key architectural trade-off you made.",
                        "topic", topic != null ? topic : "Architecture",
                        "questionType", "Technical Deep Dive"
                ),
                Map.of(
                        "questionText", "In a " + (company != null ? company : "FAANG") + "-scale service, how would you design a rate limiter that handles 100K requests/sec with minimal latency?",
                        "topic", "System Design",
                        "questionType", "Scalability (" + (difficulty != null ? difficulty : "Medium") + ")"
                ),
                Map.of(
                        "questionText", "Tell me about a time you disagreed with a technical approach on your team. How did you resolve it using data?",
                        "topic", "Leadership & Behavioral",
                        "questionType", "STAR Behavioral"
                )
        );
    }

    public Map<String, Object> evaluateAnswerStatic(String answerText) {
        int len = answerText == null ? 0 : answerText.trim().length();
        double correctness = len > 120 ? 88.0 : (len > 40 ? 79.0 : 68.0);
        double relevance = len > 80 ? 90.0 : 76.0;
        String feedback = len > 80
                ? "Clear structured reasoning with concrete trade-offs. Consider adding quantitative latency or throughput numbers for an even stronger finish."
                : "Good start! Try expanding with the STAR structure or explicit time/space complexity and failure-mode handling.";
        return Map.of(
                "correctnessScore", correctness,
                "relevanceScore", relevance,
                "feedback", feedback,
                "missingConcepts", "Backpressure handling, cache eviction policy",
                "mistakes", len < 30 ? "Answer is too brief for senior-level rubric" : "None critical"
        );
    }

    public Map<String, Object> getPerformanceMlAnalytics(int solvedCount, int totalProblems, String acceptanceRate) {
        Map<String, Object> historicalTrends = new LinkedHashMap<>();
        historicalTrends.put("30d", List.of(
                Map.of("period", "Week 1", "overall", 74, "technical", 76, "communication", 72, "problemSolving", 75),
                Map.of("period", "Week 2", "overall", 78, "technical", 81, "communication", 75, "problemSolving", 79),
                Map.of("period", "Week 3", "overall", 82, "technical", 85, "communication", 79, "problemSolving", 83),
                Map.of("period", "Week 4", "overall", 87, "technical", 88, "communication", 82, "problemSolving", 86)
        ));
        historicalTrends.put("3m", List.of(
                Map.of("period", "Sep W1", "overall", 68, "technical", 70, "communication", 65, "problemSolving", 69),
                Map.of("period", "Sep W3", "overall", 72, "technical", 74, "communication", 70, "problemSolving", 72),
                Map.of("period", "Oct W1", "overall", 76, "technical", 78, "communication", 74, "problemSolving", 77),
                Map.of("period", "Oct W3", "overall", 80, "technical", 83, "communication", 77, "problemSolving", 81),
                Map.of("period", "Nov W1", "overall", 84, "technical", 86, "communication", 80, "problemSolving", 84),
                Map.of("period", "Nov W3", "overall", 87, "technical", 88, "communication", 82, "problemSolving", 86)
        ));
        historicalTrends.put("6m", List.of(
                Map.of("period", "Jun", "overall", 58, "technical", 62, "communication", 55, "problemSolving", 58),
                Map.of("period", "Jul", "overall", 64, "technical", 68, "communication", 60, "problemSolving", 64),
                Map.of("period", "Aug", "overall", 71, "technical", 75, "communication", 68, "problemSolving", 70),
                Map.of("period", "Sep", "overall", 76, "technical", 80, "communication", 73, "problemSolving", 76),
                Map.of("period", "Oct", "overall", 82, "technical", 85, "communication", 78, "problemSolving", 82),
                Map.of("period", "Nov", "overall", 87, "technical", 88, "communication", 82, "problemSolving", 86)
        ));
        historicalTrends.put("all", List.of(
                Map.of("period", "Jan", "overall", 42, "technical", 45, "communication", 40, "problemSolving", 42),
                Map.of("period", "Mar", "overall", 52, "technical", 56, "communication", 50, "problemSolving", 52),
                Map.of("period", "May", "overall", 62, "technical", 65, "communication", 58, "problemSolving", 62),
                Map.of("period", "Jul", "overall", 72, "technical", 76, "communication", 68, "problemSolving", 72),
                Map.of("period", "Sep", "overall", 80, "technical", 84, "communication", 77, "problemSolving", 80),
                Map.of("period", "Nov", "overall", 87, "technical", 88, "communication", 82, "problemSolving", 86)
        ));

        List<Map<String, Object>> competencies = List.of(
                Map.of("pillar", "Technical Mastery", "score", 88, "benchmark", 80, "level", "Advanced", "color", "#8b5cf6", "desc", "Deep knowledge of Data Structures, Java Core, and Memory Management."),
                Map.of("pillar", "Problem-Solving Depth", "score", 86, "benchmark", 80, "level", "Advanced", "color", "#6366f1", "desc", "Effective identification of algorithmic edge cases, constraints, and trade-offs."),
                Map.of("pillar", "Communication Clarity", "score", 82, "benchmark", 75, "level", "Proficient", "color", "#10b981", "desc", "Structured reasoning using STAR method, active clarification, and tone poise."),
                Map.of("pillar", "Confidence & Emotional Poise", "score", 80, "benchmark", 75, "level", "Proficient", "color", "#f59e0b", "desc", "Consistent speech tempo, relaxed body language, minimal hesitation."),
                Map.of("pillar", "System Design & Scalability", "score", 78, "benchmark", 80, "level", "Needs Polish", "color", "#0ea5e9", "desc", "Sharding, caching architectures, high-concurrency throughput strategies."),
                Map.of("pillar", "Code Efficiency & Cleanliness", "score", 89, "benchmark", 75, "level", "Master", "color", "#a855f7", "desc", "Optimal time/space Big-O, modular function boundaries, self-documenting code.")
        );

        List<Map<String, Object>> speechMetrics = List.of(
                Map.of("label", "Speech Cadence", "value", "142 WPM", "target", "130 - 150 WPM", "status", "Optimal", "badge", "emerald"),
                Map.of("label", "Filler Word Frequency", "value", "1.6 / min", "target", "< 2.5 / min", "status", "-42% this month", "badge", "emerald"),
                Map.of("label", "STAR Structure Match", "value", "85%", "target", "> 80%", "status", "Consistent", "badge", "purple"),
                Map.of("label", "Eye Contact & Presence", "value", "88%", "target", "> 75%", "status", "Confident", "badge", "indigo")
        );

        List<Map<String, Object>> companyBenchmarks = List.of(
                Map.of("company", "Microsoft", "readiness", 91, "hiringBar", 82, "status", "Offer Ready", "color", "#00A4EF"),
                Map.of("company", "Amazon", "readiness", 89, "hiringBar", 84, "status", "High Match", "color", "#FF9900"),
                Map.of("company", "Flipkart", "readiness", 88, "hiringBar", 80, "status", "Strong Match", "color", "#2874F0"),
                Map.of("company", "Google", "readiness", 86, "hiringBar", 85, "status", "Ready for Onsite", "color", "#4285F4"),
                Map.of("company", "Uber", "readiness", 84, "hiringBar", 82, "status", "Ready", "color", "#000000"),
                Map.of("company", "Meta", "readiness", 79, "hiringBar", 85, "status", "System Design Focus", "color", "#0866FF")
        );

        Map<String, Object> kpis = Map.of(
                "readiness", 87,
                "readinessDelta", 5.4,
                "mockAverage", 84,
                "personalBest", 94,
                "dsaAcceptance", acceptanceRate,
                "solvedCount", solvedCount,
                "totalProblems", totalProblems,
                "communicationIndex", 82,
                "speechPace", "142 WPM"
        );

        return Map.of(
                "kpis", kpis,
                "historicalTrends", historicalTrends,
                "competencies", competencies,
                "speechMetrics", speechMetrics,
                "companyBenchmarks", companyBenchmarks
        );
    }
}
