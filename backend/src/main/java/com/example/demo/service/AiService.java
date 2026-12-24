package com.example.demo.service;

import java.util.*;

import org.springframework.stereotype.Service;

import com.example.demo.Entity.enums.EvaluationDecision;

import tools.jackson.databind.ObjectMapper;

/**
 * Production AI orchestration service backed by local Ollama (qwen3:1.7b).
 * Falls back gracefully to MlMockService only if Ollama is offline or returns malformed output,
 * clearly labeling the source in every response.
 */
@Service
public class AiService {

    private final OllamaClientService ollama;
    private final MlMockService fallback;
    private final ObjectMapper objectMapper;

    public AiService(OllamaClientService ollama, MlMockService fallback, ObjectMapper objectMapper) {
        this.ollama = ollama;
        this.fallback = fallback;
        this.objectMapper = objectMapper;
    }

    public boolean isAiOnline() {
        return ollama.isAvailable();
    }

    public String activeModelLabel() {
        return ollama.getModel();
    }

    public Map<String, Object> analyzeResume(String fileName, String extractedText) {
        String snippet = truncate(extractedText, 4500);
        if (snippet.isBlank()) {
            Map<String, Object> base = new LinkedHashMap<>(fallback.analyzeResumeStatic(fileName));
            base.put("projects", List.of());
            base.put("experienceSummary", "Could not extract readable text from file (possibly a scanned image PDF).");
            base.put("source", "fallback:unreadable-resume");
            return base;
        }

        String system = """
                You are an expert technical recruiter and resume reviewer.
                Respond ONLY with a single valid JSON object. No markdown, no extra text.
                Required JSON keys:
                - "score": number between 40 and 98
                - "extractedSkills": comma-separated string of technical skills actually present in the resume
                - "missingSkills": comma-separated string of 3-5 important relevant skills missing for SDE roles
                - "projects": array of up to 4 short project titles/summaries from the resume
                - "experienceSummary": 1-2 sentence summary of candidate level and background
                - "suggestions": concise actionable improvement advice (2-3 sentences)
                """;
        String user = "Resume filename: " + safe(fileName) + "\n\nResume text:\n" + snippet;

        try {
            Map<String, Object> json = ollama.chatJson(system, user, 0.45, 480);
            double score = clamp(toDouble(json.get("score"), 78.0), 40.0, 98.0);
            String extractedSkills = toCsvString(json.get("extractedSkills"), "General Software Engineering");
            String missingSkills = toCsvString(json.get("missingSkills"), "System Design, Distributed Caching, Automated Testing");
            String suggestions = nonBlank(json.get("suggestions"), "Quantify impact with concrete metrics and highlight technical ownership.");
            String expSummary = nonBlank(json.get("experienceSummary"), "Software engineering candidate.");
            List<String> projects = toStringList(json.get("projects"));

            Map<String, Object> out = new LinkedHashMap<>();
            out.put("score", Math.round(score * 10.0) / 10.0);
            out.put("extractedSkills", extractedSkills);
            out.put("missingSkills", missingSkills);
            out.put("suggestions", suggestions);
            out.put("projects", projects);
            out.put("experienceSummary", expSummary);
            out.put("source", "ollama:" + ollama.getModel());
            return out;
        } catch (Exception e) {
            Map<String, Object> base = new LinkedHashMap<>(fallback.analyzeResumeStatic(fileName));
            base.put("projects", List.of());
            base.put("experienceSummary", "Ollama offline — heuristic fallback used.");
            base.put("source", "fallback:ollama-offline");
            return base;
        }
    }

    @SuppressWarnings("unchecked")
    public List<Map<String, String>> generateInterviewQuestions(
            String type,
            String experience,
            String difficulty,
            String company,
            String resumeParsedJson,
            String resumeText,
            String previousSessionContext
    ) {
        String safeType = nonBlank(type, "Technical");
        String safeExp = nonBlank(experience, "Fresher");
        String safeDiff = nonBlank(difficulty, "Medium");
        String safeCompany = nonBlank(company, "Google");

        StringBuilder resumeCtx = new StringBuilder();
        if (resumeParsedJson != null && !resumeParsedJson.isBlank()) {
            resumeCtx.append("\nCandidate parsed resume: ").append(truncate(resumeParsedJson, 1200));
        } else if (resumeText != null && !resumeText.isBlank()) {
            resumeCtx.append("\nCandidate resume snippet: ").append(truncate(resumeText, 1200));
        }
        if (previousSessionContext != null && !previousSessionContext.isBlank()) {
            resumeCtx.append("\n\nPrevious Interview Session Context (build on weak areas and prior topics):\n")
                    .append(truncate(previousSessionContext, 900));
        }

        String system = """
                You are a senior interviewer at %s conducting a %s interview (%s level, %s difficulty).
                Generate exactly 5 sharp, realistic, non-generic interview questions tailored to the candidate's background if provided.
                Respond ONLY with valid JSON:
                {
                  "questions": [
                    {
                      "questionText": "clear interview question",
                      "topic": "short topic label",
                      "questionType": "Technical Deep Dive | Algorithmic | System Design | Behavioral (STAR) | Resume Project"
                    }
                  ]
                }
                """.formatted(safeCompany, safeType, safeExp, safeDiff);

        String user = "Generate 5 distinct interview questions for a " + safeExp + " candidate interviewing for "
                + safeCompany + " (" + safeType + ", " + safeDiff + ")." + resumeCtx;

        try {
            Map<String, Object> json = ollama.chatJson(system, user, 0.6, 512);
            Object qObj = json.get("questions");
            List<Map<String, String>> result = new ArrayList<>();
            if (qObj instanceof List<?> list) {
                for (Object item : list) {
                    if (item instanceof Map<?, ?> m) {
                        String text = nonBlank(m.get("questionText"), "");
                        if (!text.isEmpty()) {
                            result.add(Map.of(
                                    "questionText", text,
                                    "topic", nonBlank(m.get("topic"), safeType),
                                    "questionType", nonBlank(m.get("questionType"), safeType)
                            ));
                        }
                    }
                }
            }
            if (result.size() >= 3) {
                return result.size() > 5 ? result.subList(0, 5) : result;
            }
        } catch (Exception ignored) {
            // Fall through to static fallback below
        }
        return fallback.generateInterviewQuestionsStatic(safeType, safeDiff, safeCompany);
    }

    public Map<String, Object> evaluateAnswer(
            String questionText,
            String topic,
            String difficulty,
            String company,
            String answerText
    ) {
        String ans = safe(answerText).trim();
        if (ans.length() < 8) {
            Map<String, Object> brief = new LinkedHashMap<>();
            brief.put("correctnessScore", 25.0);
            brief.put("relevanceScore", 30.0);
            brief.put("feedback", "Your response is too brief to evaluate properly. Explain your reasoning, key concepts, and trade-offs in 2-5 sentences.");
            brief.put("missingConcepts", "Core explanation, concrete examples, edge cases");
            brief.put("mistakes", "Incomplete answer");
            brief.put("decision", EvaluationDecision.CLARIFY.name());
            brief.put("followUpQuestion", "Could you elaborate on your approach and walk through a concrete example?");
            brief.put("source", "heuristic:too-brief");
            return brief;
        }

        String system = """
                You are a strict but fair %s technical interviewer evaluating a candidate's answer (%s difficulty).
                Respond ONLY with a valid JSON object:
                {
                  "correctnessScore": number 0-100,
                  "relevanceScore": number 0-100,
                  "feedback": "2-3 sentences of constructive, specific feedback referencing their answer",
                  "missingConcepts": "comma-separated concepts they missed (or 'None major')",
                  "mistakes": "brief note on factual/design errors (or 'None critical')",
                  "decision": "ASK_DEEPER | CLARIFY | GIVE_HINT | CORRECT_AND_RETRY | MOVE_TOPIC",
                  "followUpQuestion": "one concise follow-up question or empty string"
                }
                """.formatted(nonBlank(company, "FAANG"), nonBlank(difficulty, "Medium"));

        String user = "Topic: " + nonBlank(topic, "General")
                + "\nQuestion: " + safe(questionText)
                + "\nCandidate Answer: " + truncate(ans, 2500);

        try {
            Map<String, Object> json = ollama.chatJson(system, user, 0.5, 420);
            double correctness = clamp(toDouble(json.get("correctnessScore"), 70.0), 0.0, 100.0);
            double relevance = clamp(toDouble(json.get("relevanceScore"), 72.0), 0.0, 100.0);
            String decisionStr = nonBlank(json.get("decision"), "MOVE_TOPIC").toUpperCase(Locale.ROOT);
            EvaluationDecision decision;
            try {
                decision = EvaluationDecision.valueOf(decisionStr);
            } catch (Exception e) {
                decision = correctness < 55 ? EvaluationDecision.GIVE_HINT : EvaluationDecision.MOVE_TOPIC;
            }

            Map<String, Object> out = new LinkedHashMap<>();
            out.put("correctnessScore", Math.round(correctness * 10.0) / 10.0);
            out.put("relevanceScore", Math.round(relevance * 10.0) / 10.0);
            out.put("feedback", nonBlank(json.get("feedback"), "Solid attempt. Strengthen your answer with concrete trade-offs and complexity analysis."));
            out.put("missingConcepts", nonBlank(json.get("missingConcepts"), "None major"));
            out.put("mistakes", nonBlank(json.get("mistakes"), "None critical"));
            out.put("decision", decision.name());
            out.put("followUpQuestion", safe(json.get("followUpQuestion")));
            out.put("source", "ollama:" + ollama.getModel());
            return out;
        } catch (Exception e) {
            Map<String, Object> base = new LinkedHashMap<>(fallback.evaluateAnswerStatic(ans));
            base.put("decision", EvaluationDecision.MOVE_TOPIC.name());
            base.put("followUpQuestion", "");
            base.put("source", "fallback:ollama-offline");
            return base;
        }
    }

    public Map<String, Object> generateInterviewReport(
            String topic,
            String difficulty,
            double computedOverallScore,
            List<Map<String, Object>> qaSummaries
    ) {
        String system = """
                You are an interview hiring panel lead writing a concise final candidate scorecard.
                Respond ONLY with valid JSON:
                {
                  "strengths": "2-3 concrete strengths observed across the answers",
                  "weaknesses": "2-3 concrete gaps or areas needing polish",
                  "recommendations": "2-3 actionable next study steps"
                }
                """;
        String user;
        try {
            user = "Interview: " + safe(topic) + " (" + safe(difficulty) + "), Avg Score: " + Math.round(computedOverallScore)
                    + "%\nQ&A Summary JSON:\n" + truncate(objectMapper.writeValueAsString(qaSummaries), 3500);
        } catch (Exception e) {
            user = "Interview: " + safe(topic) + " Avg Score: " + Math.round(computedOverallScore) + "%";
        }

        try {
            Map<String, Object> json = ollama.chatJson(system, user, 0.5, 380);
            Map<String, Object> out = new LinkedHashMap<>();
            out.put("overallScore", Math.round(computedOverallScore * 10.0) / 10.0);
            out.put("strengths", nonBlank(json.get("strengths"), "Structured answers and willingness to reason through trade-offs."));
            out.put("weaknesses", nonBlank(json.get("weaknesses"), "Add deeper edge-case coverage and quantitative metrics."));
            out.put("recommendations", nonBlank(json.get("recommendations"), "Practice timed follow-ups on your lowest-scoring topics."));
            out.put("source", "ollama:" + ollama.getModel());
            return out;
        } catch (Exception e) {
            Map<String, Object> out = new LinkedHashMap<>();
            out.put("overallScore", Math.round(computedOverallScore * 10.0) / 10.0);
            out.put("strengths", "Consistent participation and clear baseline technical communication.");
            out.put("weaknesses", "Expand depth on scalability trade-offs, edge cases, and measurable impact.");
            out.put("recommendations", "Review weak topics and retry a timed mock interview once Ollama is online for detailed coaching.");
            out.put("source", "fallback:ollama-offline");
            return out;
        }
    }

    /**
     * Conducts a live conversational interview turn using the full prior Q&A history.
     * Evaluates the candidate's latest spoken/typed answer and produces a natural spoken reply
     * plus the next adaptive follow-up or topic question grounded in what the candidate said earlier.
     */
    public Map<String, Object> conductLiveTurn(
            String company,
            String interviewType,
            String experience,
            String difficulty,
            String resumeContext,
            List<Map<String, String>> history,
            String currentQuestion,
            String currentTopic,
            String latestAnswer,
            int turnNumber,
            int maxTurns
    ) {
        String safeCompany = nonBlank(company, "Google");
        String safeType = nonBlank(interviewType, "Technical");
        String safeExp = nonBlank(experience, "Fresher");
        String safeDiff = nonBlank(difficulty, "Medium");
        String ans = safe(latestAnswer).trim();
        int wordCount = ans.isEmpty() ? 0 : ans.split("\\s+").length;
        boolean shouldWrapUp = turnNumber >= maxTurns;

        // Instant deterministic guard for very short / filler utterances
        if (wordCount < 4) {
            String redirect = "I didn't catch a complete answer to that question. Please stay focused and answer: " + safe(currentQuestion);
            Map<String, Object> eval = new LinkedHashMap<>();
            eval.put("correctnessScore", 0.0);
            eval.put("relevanceScore", 0.0);
            eval.put("feedback", "Your spoken response was too short. Please explain your answer clearly.");
            eval.put("missingConcepts", "Complete technical explanation");
            eval.put("mistakes", "Incomplete / too brief");
            eval.put("decision", EvaluationDecision.CLARIFY.name());
            eval.put("offTopic", true);
            eval.put("source", "validation:too-short");

            Map<String, Object> out = new LinkedHashMap<>();
            out.put("evaluation", eval);
            out.put("offTopic", true);
            out.put("aiReply", redirect);
            out.put("nextQuestion", "");
            out.put("nextTopic", nonBlank(currentTopic, safeType));
            out.put("nextQuestionType", "Redirect");
            out.put("source", "validation:too-short");
            return out;
        }

        StringBuilder historyText = new StringBuilder();
        if (history != null && !history.isEmpty()) {
            int start = Math.max(0, history.size() - 6);
            for (int i = start; i < history.size(); i++) {
                Map<String, String> h = history.get(i);
                historyText.append("Q").append(i + 1).append(" (").append(safe(h.get("topic"))).append("): ")
                        .append(truncate(safe(h.get("question")), 300)).append("\n");
                historyText.append("Candidate A").append(i + 1).append(": ")
                        .append(truncate(safe(h.get("answer")), 450)).append("\n\n");
            }
        }

        String system = """
                You are a strict, realistic senior interviewer at %s conducting a live VOICE-ONLY %s interview (%s level, %s difficulty).
                Step 1 — VALIDATE RELEVANCE FIRST:
                Decide if the candidate's latest spoken answer actually tries to answer the current interview question.
                - If the candidate talks about something unrelated, random chatter, greetings, testing the mic, jokes, or completely off-topic text:
                  set "onTopic": false, "relevanceScore": 0-25, "correctnessScore": 0-20, "decision": "CLARIFY".
                  In "aiReply", politely redirect them aloud (example: "That doesn't seem related to the interview question. Please stay on topic and answer how you would...") and restate the question briefly.
                  Set "nextQuestion": "".
                - If the candidate IS on-topic and genuinely answering:
                  set "onTopic": true, score fairly (0-100), remember their earlier answers, acknowledge a specific point they just made in "aiReply" (1-2 natural spoken sentences), and %s
                Respond ONLY with valid JSON:
                {
                  "onTopic": true or false,
                  "correctnessScore": number 0-100,
                  "relevanceScore": number 0-100,
                  "feedback": "1-2 sentences of specific coaching feedback",
                  "missingConcepts": "comma-separated missed concepts or 'None major'",
                  "mistakes": "brief note or 'None critical'",
                  "decision": "ASK_DEEPER | CLARIFY | GIVE_HINT | CORRECT_AND_RETRY | MOVE_TOPIC",
                  "aiReply": "natural spoken response (redirect if off-topic, otherwise acknowledge what they said)",
                  "nextQuestion": "single follow-up/next question building on their previous answers (empty string if off-topic or wrapping up)",
                  "nextTopic": "short topic label",
                  "nextQuestionType": "Follow-Up | Technical Deep Dive | System Design | Behavioral (STAR) | Algorithmic"
                }
                """.formatted(
                safeCompany,
                safeType,
                safeExp,
                safeDiff,
                shouldWrapUp
                        ? "since this is the FINAL turn, wrap up warmly in aiReply and set nextQuestion to empty string."
                        : "ask ONE sharp follow-up question in nextQuestion that directly builds on what they said in this or previous answers."
        );

        String user = (resumeContext != null && !resumeContext.isBlank()
                ? "Candidate Resume / Previous Session Context:\n" + truncate(resumeContext, 1000) + "\n\n" : "")
                + (historyText.length() > 0 ? "Prior Conversation In This Session:\n" + historyText : "")
                + "Current Turn (" + turnNumber + "/" + maxTurns + "):\n"
                + "Current Question (" + nonBlank(currentTopic, safeType) + "): " + safe(currentQuestion) + "\n"
                + "Candidate Just Said (speech transcript): " + truncate(ans, 2000);

        try {
            Map<String, Object> json = ollama.chatJson(system, user, 0.55, 512);
            double correctness = clamp(toDouble(json.get("correctnessScore"), 70.0), 0.0, 100.0);
            double relevance = clamp(toDouble(json.get("relevanceScore"), 70.0), 0.0, 100.0);
            boolean modelSaysOnTopic = !Boolean.FALSE.equals(json.get("onTopic"))
                    && !"false".equalsIgnoreCase(String.valueOf(json.get("onTopic")));

            // Hard validation guard: never accept an off-topic / irrelevant answer even if the 1.7B model forgets onTopic=false
            boolean offTopic = !modelSaysOnTopic || relevance < 40.0 || (correctness < 20.0 && relevance < 55.0);

            String decisionStr = nonBlank(json.get("decision"), offTopic ? "CLARIFY" : "ASK_DEEPER").toUpperCase(Locale.ROOT);
            EvaluationDecision decision;
            try {
                decision = offTopic ? EvaluationDecision.CLARIFY : EvaluationDecision.valueOf(decisionStr);
            } catch (Exception e) {
                decision = offTopic ? EvaluationDecision.CLARIFY : EvaluationDecision.ASK_DEEPER;
            }

            String aiReply;
            String nextQuestion;
            if (offTopic) {
                String candidateReply = nonBlank(json.get("aiReply"), "");
                if (candidateReply.isEmpty() || candidateReply.toLowerCase(Locale.ROOT).startsWith("i understand")) {
                    aiReply = "That doesn't seem related to the interview question. Please stay focused and answer: " + safe(currentQuestion);
                } else {
                    aiReply = candidateReply + " Let's come back to the question: " + safe(currentQuestion);
                }
                nextQuestion = "";
            } else {
                aiReply = nonBlank(json.get("aiReply"), "Good point — thank you for explaining that.");
                nextQuestion = shouldWrapUp ? "" : nonBlank(json.get("nextQuestion"), "");
                if (!shouldWrapUp && nextQuestion.isEmpty()) {
                    nextQuestion = "Building on what you just described, how would you handle edge cases and scale that under heavy load?";
                }
            }

            Map<String, Object> eval = new LinkedHashMap<>();
            eval.put("correctnessScore", Math.round(correctness * 10.0) / 10.0);
            eval.put("relevanceScore", Math.round(relevance * 10.0) / 10.0);
            eval.put("feedback", nonBlank(json.get("feedback"), aiReply));
            eval.put("missingConcepts", nonBlank(json.get("missingConcepts"), offTopic ? "On-topic answer to the question" : "None major"));
            eval.put("mistakes", nonBlank(json.get("mistakes"), offTopic ? "Off-topic response" : "None critical"));
            eval.put("decision", decision.name());
            eval.put("offTopic", offTopic);
            eval.put("source", "ollama:" + ollama.getModel());

            Map<String, Object> out = new LinkedHashMap<>();
            out.put("evaluation", eval);
            out.put("offTopic", offTopic);
            out.put("aiReply", aiReply);
            out.put("nextQuestion", nextQuestion);
            out.put("nextTopic", nonBlank(json.get("nextTopic"), safeType));
            out.put("nextQuestionType", offTopic ? "Redirect" : nonBlank(json.get("nextQuestionType"), "Follow-Up"));
            out.put("source", "ollama:" + ollama.getModel());
            return out;
        } catch (Exception e) {
            Map<String, Object> baseEval = new LinkedHashMap<>(fallback.evaluateAnswerStatic(ans));
            baseEval.put("decision", EvaluationDecision.ASK_DEEPER.name());
            baseEval.put("offTopic", false);
            baseEval.put("source", "fallback:ollama-offline");

            Map<String, Object> out = new LinkedHashMap<>();
            out.put("evaluation", baseEval);
            out.put("offTopic", false);
            out.put("aiReply", "Got it, thank you for walking through that.");
            out.put("nextQuestion", shouldWrapUp ? "" : "Can you elaborate on the trade-offs and edge cases of the approach you just mentioned?");
            out.put("nextTopic", nonBlank(currentTopic, safeType));
            out.put("nextQuestionType", "Follow-Up");
            out.put("source", "fallback:ollama-offline");
            return out;
        }
    }

    private static final java.util.regex.Pattern NON_WEBSITE_TOPICS = java.util.regex.Pattern.compile(
            "\\b(cricket|football|soccer|ipl|fifa|world\\s*cup|ind\\s*vs\\s*pak|india\\s*vs\\s*pakistan|match\\s*score|live\\s*score|wicket|batsman|bowler|kohli|rohit|dhoni|messi|ronaldo|movie|cinema|bollywood|hollywood|actor|actress|song|music|lyrics|weather|forecast|temperature\\s+in|recipe|cook|biryani|pizza|burger|politics|election|minister|president|horoscope|astrology|girlfriend|boyfriend|joke|meme|stock\\s+price|bitcoin\\s+price|crypto\\s+price)\\b",
            java.util.regex.Pattern.CASE_INSENSITIVE
    );

    public Map<String, Object> answerDashboardAssistant(String message, String userName) {
        String q = safe(message).trim();
        if (q.isEmpty()) {
            return Map.of("reply", "Ask me anything about **Intervexa AI**, interview preparation, DSA, system design, resumes, or IT careers!", "source", "local");
        }
        // Strict scope guard: immediately decline unrelated topics (sports, movies, weather, politics, etc.)
        if (NON_WEBSITE_TOPICS.matcher(q).find()) {
            return Map.of(
                    "reply", "**Not related to Intervexa AI**\n\nI can only answer questions related to this platform — such as:\n- **Mock interview** prep & sample questions\n- **DSA / Coding Practice** concepts & complexity\n- **Resume tips**, **System Design**, & **HR/Behavioral** rounds\n- **IT roles & career roadmaps**\n\nPlease ask something related to your interview preparation!",
                    "source", "guard:off-topic"
            );
        }
        String system = """
                You are Intervexa AI Interview Coach helping %s prepare for software engineering & IT interviews on the Intervexa portal.
                STRICT SCOPE RULE:
                - ONLY answer questions related to Intervexa, interviews, coding/DSA, system design, resumes, software engineering, and IT careers.
                - If the question is NOT related to this website (e.g., sports, matches, movies, news, politics, recipes, weather, general trivia, jokes), reply ONLY:
                  "**Not related to Intervexa AI** — I can only help with interview preparation, coding/DSA, resumes, system design, and IT career topics."
                FORMATTING:
                - Start with a short bold title or 1-sentence summary.
                - Use concise bullet points with **bold** key terms and backticks for technical terms/complexity.
                - Keep it practical, accurate, and under 200 words.
                """.formatted(nonBlank(userName, "the candidate"));
        try {
            String reply = ollama.chat(system, q, false, 0.6, 400);
            if (!reply.isBlank()) {
                return Map.of("reply", reply, "source", "ollama:" + ollama.getModel());
            }
        } catch (Exception ignored) {
        }
        return fallback.answerDashboardAssistant(q, userName);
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
            String customPrompt,
            int currentHintLevel
    ) {
        String safeAction = nonBlank(action, "custom").toLowerCase(Locale.ROOT);
        String safeLang = nonBlank(language, "javascript").toLowerCase(Locale.ROOT);
        String qText = nonBlank(customPrompt, "").trim();
        String qLower = qText.toLowerCase(Locale.ROOT);

        boolean forbidsCode = qLower.matches(".*\\b(no\\s+code|without\\s+code|only\\s+explain|just\\s+explain|don'?t\\s+give|not\\s+giv|do\\s+not\\s+give)\\b.*");
        boolean asksForSolutionCode = !forbidsCode && qLower.matches(
                ".*\\b(solution|give\\s+ans|full\\s+ans|write\\s+(the\\s+)?code|give\\s+(me\\s+)?(the\\s+)?code|show\\s+code|implement|solve\\s+this|complete\\s+code)\\b.*"
        );

        String taskInstruction = switch (safeAction) {
            case "hint" -> "Give ONLY a Level " + Math.min(Math.max(currentHintLevel, 1), 3)
                    + " progressive hint (1=key observation, 2=data structure/pattern, 3=short step outline). Do NOT give solution code.";
            case "explain_problem" -> "Explain the problem clearly with intuition, input/output, one small example walkthrough, and key edge cases. No solution code.";
            case "explain_code" -> "Give a concise line-by-line walkthrough of the user's code and flag any subtle issue.";
            case "debug" -> "Inspect the user's code for bugs, off-by-one errors, null/empty edge cases, or wrong return types. Be specific.";
            case "optimize" -> "Explain how to improve the time/space complexity of the user's approach toward the optimal bound.";
            case "complexity" -> "Provide ONLY the exact Time and Space Big-O complexity (with brief reasoning) of the user's code and the optimal approach.";
            case "approaches" -> "Compare Brute Force vs Better vs Optimal approaches concisely with Time/Space Big-O trade-offs. No full code dump.";
            case "similar" -> "Recommend 3-4 classic similar LeetCode-style problems with the shared pattern in 1 line each.";
            default -> qText.isEmpty() ? "Help the candidate reason about this problem." : qText;
        };

        boolean includeCodeContext = switch (safeAction) {
            case "explain_code", "debug", "optimize", "complexity" -> true;
            case "custom" -> asksForSolutionCode;
            default -> false;
        };

        String system;
        String user;

        if ("custom".equals(safeAction) && !asksForSolutionCode) {
            // Natural ChatGPT-style answer: ONLY answer what the user asked — NO forced template or code dump!
            system = """
                    You are a friendly, clear programming tutor (like ChatGPT).
                    Answer ONLY the user's exact question in natural, easy-to-read Markdown.
                    - If they ask what a concept or technique means (e.g., sliding window, recursion, HashMap, DP), teach ONLY that concept clearly:
                      1) Simple 1-sentence definition + everyday analogy
                      2) How it works step by step
                      3) One tiny dry-run example (e.g. a short string like "abca") showing each step clearly
                    - Do NOT include solution code, class Solution, ### Approach, ### Code, or ### Key Points unless asked.
                    - Keep it focused, accurate, and beginner-friendly (under 240 words).
                    """;
            user = "User Question: " + taskInstruction
                    + "\n(Context: candidate is currently practicing \"" + safe(problemTitle) + "\" in " + safeLang
                    + ". Only mention it briefly if helpful — focus directly on answering their exact question.)";
        } else if (asksForSolutionCode) {
            system = """
                    You are Intervexa AI Coding Copilot assisting a candidate solving a DSA problem.
                    Use clean, well-structured Markdown:
                    - ### Approach (short bullet explanation)
                    - ### Code (properly fenced ```%s ... ``` block with clean 4-space indentation and ALL closing braces intact)
                    - ### Complexity (accurate Time & Space Big-O; e.g., HashSet of unique chars is O(min(n, k)) space)
                    - ### Key Points (2-3 crisp bullets)
                    Be accurate and concise (under 280 words).
                    """.formatted(safeLang);
            user = "Problem: #" + problemId + " " + safe(problemTitle)
                    + "\nTopics: " + String.join(", ", topics == null ? List.of() : topics)
                    + "\nConstraints: " + String.join("; ", constraints == null ? List.of() : constraints)
                    + "\nLanguage: " + safeLang
                    + "\nTask: " + taskInstruction
                    + (userCode != null && !userCode.isBlank() ? "\n\nCurrent Code:\n```" + safeLang + "\n" + truncate(userCode, 2000) + "\n```" : "");
        } else {
            system = """
                    You are Intervexa AI Coding Copilot assisting a candidate solving a DSA problem.
                    Answer strictly what the requested task asks using clean Markdown (bullets, bold, inline code).
                    Do NOT dump a full Solution class unless the task explicitly asks for a rewrite.
                    Be accurate, concise (under 220 words), and never reveal hidden tests.
                    """;
            user = "Problem: #" + problemId + " " + safe(problemTitle)
                    + "\nTopics: " + String.join(", ", topics == null ? List.of() : topics)
                    + "\nConstraints: " + String.join("; ", constraints == null ? List.of() : constraints)
                    + "\nLanguage: " + safeLang
                    + "\nTask: " + taskInstruction
                    + (includeCodeContext && userCode != null && !userCode.isBlank()
                        ? "\n\nCurrent Code:\n```" + safeLang + "\n" + truncate(userCode, 2500) + "\n```" : "");
        }

        try {
            String text = ollama.chat(system, user, false, "custom".equals(safeAction) && !asksForSolutionCode ? 0.55 : 0.45, 512);
            if (!text.isBlank()) {
                Map<String, Object> out = new LinkedHashMap<>();
                out.put("text", text);
                out.put("source", "ollama:" + ollama.getModel());
                if ("hint".equals(safeAction)) {
                    int level = Math.min(Math.max(currentHintLevel, 1), 3);
                    out.put("hintLevel", level < 3 ? level + 1 : 3);
                    out.put("hasMoreHints", level < 3);
                }
                return out;
            }
        } catch (Exception ignored) {
        }
        Map<String, Object> base = new LinkedHashMap<>(fallback.answerCodingAssistant(
                safeAction, problemId, problemTitle, topics, constraints, examples, language, userCode, currentHintLevel
        ));
        base.put("source", "fallback:ollama-offline");
        return base;
    }

    private double toDouble(Object o, double def) {
        if (o instanceof Number n) return n.doubleValue();
        try {
            return o == null ? def : Double.parseDouble(String.valueOf(o).replaceAll("[^0-9.-]", ""));
        } catch (Exception e) {
            return def;
        }
    }

    private double clamp(double v, double min, double max) {
        return Math.max(min, Math.min(max, v));
    }

    private String toCsvString(Object o, String def) {
        if (o instanceof List<?> list) {
            String joined = String.join(", ", list.stream().map(String::valueOf).map(String::trim).filter(s -> !s.isEmpty()).toList());
            return joined.isEmpty() ? def : joined;
        }
        return nonBlank(o, def);
    }

    private List<String> toStringList(Object o) {
        if (o instanceof List<?> list) {
            return list.stream().map(String::valueOf).map(String::trim).filter(s -> !s.isEmpty()).limit(5).toList();
        }
        return List.of();
    }

    private String safe(Object o) {
        return o == null ? "" : String.valueOf(o);
    }

    private String nonBlank(Object o, String def) {
        String s = safe(o).trim();
        return s.isEmpty() ? def : s;
    }

    private String truncate(String s, int max) {
        if (s == null) return "";
        String t = s.trim();
        return t.length() > max ? t.substring(0, max) : t;
    }
}
