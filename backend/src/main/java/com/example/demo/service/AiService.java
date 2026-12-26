package com.example.demo.service;

import java.util.*;

import org.springframework.stereotype.Service;

import com.example.demo.Entity.enums.EvaluationDecision;

import tools.jackson.databind.ObjectMapper;

/**
 * Production AI orchestration service backed by local Ollama (qwen3:4b).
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
            Map<String, Object> json = ollama.chatJson(system, user, 0.35, 560);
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
        return generateInterviewReport(topic, difficulty, computedOverallScore, qaSummaries, null);
    }

    public Map<String, Object> generateInterviewReport(
            String topic,
            String difficulty,
            double computedOverallScore,
            List<Map<String, Object>> qaSummaries,
            String rollingSummary
    ) {
        String system = """
                You are an interview hiring panel lead writing a concise final candidate scorecard.
                Use ONLY the provided rolling session summary and recorded Q&A scores — never invent stats.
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
                    + "%"
                    + (rollingSummary != null && !rollingSummary.isBlank() ? "\nFinal Rolling Summary:\n" + truncate(rollingSummary, 700) : "")
                    + "\nQ&A Summary JSON:\n" + truncate(objectMapper.writeValueAsString(qaSummaries), 3500);
        } catch (Exception e) {
            user = "Interview: " + safe(topic) + " Avg Score: " + Math.round(computedOverallScore) + "%";
        }

        try {
            Map<String, Object> json = ollama.chatJson(system, user, 0.35, 520);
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
            "\\b(cricket|football|soccer|ipl|fifa|world\\s*cup|ind\\s*vs\\s*pak|india\\s*vs\\s*pakistan|match\\s*score|live\\s*score|wicket|batsman|bowler|kohli|rohit|dhoni|messi|ronaldo|movie|cinema|bollywood|hollywood|netflix|actor|actress|celebrity|song|music|lyrics|weather|forecast|temperature\\s+in|recipe|cook|biryani|pizza|burger|restaurant|politics|election|minister|president|horoscope|astrology|girlfriend|boyfriend|joke|poem|meme|travel|vacation|stock\\s+price|bitcoin\\s+price|crypto\\s+price|gaming)\\b",
            java.util.regex.Pattern.CASE_INSENSITIVE
    );

    public Map<String, Object> answerDashboardAssistant(String message, String userName) {
        String q = safe(message).trim();
        if (q.isEmpty()) {
            return Map.of("reply", "Ask me anything about **Intervexa AI**, interview preparation, DSA, system design, resumes, or IT careers!", "source", "local");
        }
        // Strict scope guard: immediately stop unrelated topics (sports, movies, weather, politics, etc.)
        if (NON_WEBSITE_TOPICS.matcher(q).find()) {
            return Map.of(
                    "reply", "⚠️ **Not Related to Intervexa AI**\n\nI can only answer questions related to this platform — such as:\n- **Mock interview** prep & sample questions\n- **DSA / Coding Practice** concepts & complexity\n- **Resume tips**, **System Design**, & **HR/Behavioral** rounds\n- **IT roles & career roadmaps**\n\nPlease ask something related to your interview preparation!",
                    "source", "guard:off-topic"
            );
        }
        String system = """
                You are Intervexa AI Interview Coach helping %s prepare for software engineering & IT interviews.
                ONLY answer questions related to Intervexa, interviews, coding/DSA, system design, resumes, databases, software engineering, and IT careers.
                If unrelated (sports, movies, fashion, recipes, weather, politics, travel, jokes, poems, personal gossip, trivia), set "onTopic": false and leave other fields empty.
                Return 1 compact JSON object only:
                {"onTopic":true,"title":"Short Heading","summary":"One-sentence direct answer.","points":["Key point 1 with **bold** term","Key point 2","Key point 3"]}
                """.formatted(nonBlank(userName, "the candidate"));
        try {
            Map<String, Object> json = ollama.chatJson(system, q, 0.3, 420);
            boolean onTopic = !Boolean.FALSE.equals(json.get("onTopic"))
                    && !"false".equalsIgnoreCase(String.valueOf(json.get("onTopic")));
            if (!onTopic) {
                return Map.of(
                        "reply", "⚠️ **Not Related to Intervexa AI** — I can only help with mock interviews, coding/DSA, resumes, system design, and IT career preparation. Please ask a relevant question.",
                        "source", "ollama:" + ollama.getModel()
                );
            }
            String formatted = renderStructuredMarkdown(
                    nonBlank(json.get("title"), "Intervexa AI Answer"),
                    nonBlank(json.get("summary"), ""),
                    toStringList(json.get("points")),
                    "",
                    ""
            );
            if (!formatted.isBlank()) {
                return Map.of("reply", formatted, "source", "ollama:" + ollama.getModel());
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
        return answerCodingAssistant(action, problemId, problemTitle, topics, constraints, examples,
                language, userCode, customPrompt, currentHintLevel, "");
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
            int currentHintLevel,
            String executionSummary
    ) {
        String safeAction = nonBlank(action, "custom").toLowerCase(Locale.ROOT);
        String safeLang = nonBlank(language, "javascript").toLowerCase(Locale.ROOT);
        String qText = nonBlank(customPrompt, "").trim();
        String qLower = qText.toLowerCase(Locale.ROOT);
        boolean hasCode = userCode != null && !userCode.isBlank();
        String execInfo = safe(executionSummary).trim();

        boolean forbidsCode = qLower.matches(".*\\b(no\\s+code|without\\s+code|only\\s+explain|just\\s+explain|summary|summarize|briefly|in\\s+short|tldr|tl;dr|don'?t\\s+give|not\\s+giv|do\\s+not\\s+give)\\b.*");
        boolean asksForSummary = qLower.matches(".*\\b(summary|summarize|summarise|brief|short\\s+ans|tldr|tl;dr|in\\s+short|one\\s+liner|quick\\s+overview)\\b.*");
        boolean asksAboutOwnCode = hasCode && qLower.matches(
                ".*\\b(my\\s+code|this\\s+code|in\\s+my|err|error|errors|bug|bugs|wrong|fix|issue|issues|mistake|fail|failing|not\\s+working|comment|commented|check\\s+code|review|debug|compile|syntax)\\b.*"
        );
        boolean asksForSolutionCode = !forbidsCode && !asksAboutOwnCode && (
                qLower.matches(".*\\b(solution|give\\s+ans|full\\s+ans|whole\\s+code|full\\s+code|entire\\s+code|all\\s+code|source\\s+code|complete\\s+code|code\\s+in|code\\s+for|java\\s+code|cpp\\s+code|python\\s+code|javascript\\s+code|js\\s+code|implement|solve\\s+this|solve\\s+in)\\b.*")
                || qLower.matches(".*\\b(write|give|show|send|provide|generate|need|want|get|share|print|display|tell)\\b.*\\b(code|solution|program|impl)\\b.*")
                || qLower.matches(".*\\bin\\s+(java|cpp|c\\+\\+|python|javascript|js)\\b.*")
                || qLower.contains("c++")
                || qLower.trim().equals("code")
                || qLower.contains("code please")
                || qLower.contains("code plz")
        );

        boolean isCodeDebugMode = "debug".equals(safeAction) || ("custom".equals(safeAction) && asksAboutOwnCode);
        String numberedCode = hasCode ? addLineNumbers(truncate(userCode, 2800)) : "";

        try {
            String formatted;
            if (isCodeDebugMode && hasCode) {
                // Scan for commented-out executable statements (e.g., "// set.add(ch);")
                String commentedHint = findCommentedCodeLines(truncate(userCode, 2800));

                // REAL EXECUTION VERIFICATION: If the compiler ran the user's code and ALL visible tests PASSED
                // (and no commented-out executable statement exists), NEVER hallucinate a fake bug!
                if (execInfo.startsWith("PASSED:") && commentedHint.isEmpty()) {
                    String counts = execInfo.substring("PASSED:".length());
                    String okReply = "### No Errors Found in Your Code\n\n"
                            + "- **Test Result:** Passed **`" + counts + "`** visible test cases in **`" + safeLang + "`**.\n"
                            + "- **Status:** Your logic handles the visible cases cleanly with no syntax or runtime errors.\n"
                            + "- **Next Step:** Click **Submit** to verify hidden edge cases (empty input, single character, all duplicates, or large input size).";
                    return Map.of("text", okReply, "source", "compiler+verified");
                }

                // If tests FAILED or there's a commented-out line, pass the REAL evidence to qwen3:4b!
                String system = """
                        Senior %s code reviewer. You are given REAL test execution output and the candidate's numbered code.
                        - If the real execution PASSED and there is no actual bug, set "hasBug": false and "title": "No Errors Found".
                        - Otherwise report ONLY the real bug causing the failure or commented-out code issue. Never invent a fake infinite loop.
                        Return 1 compact JSON object only with real findings (never copy example words):
                        {"title":"Bug Analysis","hasBug":true,"line":"Line 19","issue":"Describe the real mistake here.","whyItBreaks":"Explain using the failing case or input.","fix":"Describe the exact change.","correctedSnippet":"set.add(ch);"}
                        """.formatted(safeLang);
                String user = "Problem: #" + problemId + " " + safe(problemTitle)
                        + (execInfo.isEmpty() ? "" : "\nREAL Compiler/Test Result: " + execInfo)
                        + (commentedHint.isEmpty() ? "" : "\nCommented-out code line(s) found: " + commentedHint)
                        + "\nUser Question: " + (qText.isEmpty() ? "Find the exact error or bug in my code." : qText)
                        + "\n\nEditor Code (" + safeLang + "):\n" + numberedCode;

                Map<String, Object> json = ollama.chatJson(system, user, 0.2, 520);
                boolean hasBug = !Boolean.FALSE.equals(json.get("hasBug"))
                        && !"false".equalsIgnoreCase(String.valueOf(json.get("hasBug")));
                StringBuilder md = new StringBuilder();
                md.append("### ").append(nonBlank(json.get("title"), hasBug ? "Bug Found in Your Code" : "No Errors Found")).append("\n\n");
                if (!execInfo.isEmpty()) {
                    String niceExec = execInfo.startsWith("PASSED:")
                            ? "Passed `" + execInfo.substring("PASSED:".length()) + "` visible test cases"
                            : execInfo;
                    md.append("- **Actual Run Result:** ").append(niceExec).append("\n");
                }
                String lineRef = nonBlank(json.get("line"), "");
                if (!lineRef.isEmpty() && hasBug) {
                    md.append("- **Exact Line:** `").append(lineRef.replace("`", "")).append("`\n");
                }
                md.append("- **").append(hasBug ? "Issue" : "Summary").append(":** ")
                        .append(nonBlank(json.get("issue"), hasBug ? "Check the highlighted line above." : "No errors found in your visible test run.")).append("\n");
                String why = nonBlank(json.get("whyItBreaks"), "");
                if (!why.isEmpty() && hasBug) {
                    md.append("- **Why It Breaks:** ").append(why).append("\n");
                }
                String fix = nonBlank(json.get("fix"), "");
                if (!fix.isEmpty() && hasBug) {
                    md.append("- **Fix:** ").append(fix).append("\n");
                }
                String snippet = nonBlank(json.get("correctedSnippet"), "").replaceAll("(?m)^\\s*\\d+:\\s*", "");
                if (!snippet.isEmpty() && hasBug && !snippet.contains("<")) {
                    md.append("\n```").append(safeLang).append("\n").append(snippet).append("\n```");
                }
                formatted = md.toString().trim();
            } else if ("custom".equals(safeAction) && asksForSummary) {
                String system = """
                        Concise DSA coding tutor. Return 1 compact JSON object only (NO code dump):
                        {"goal":"1 sentence goal.","approach":"Exact pattern and data structure.","steps":["Step 1","Step 2","Step 3"],"complexity":"Time O(n) | Space O(min(n, k))"}
                        """;
                String user = "Problem: #" + problemId + " " + safe(problemTitle)
                        + " | Topics: " + String.join(", ", topics == null ? List.of() : topics)
                        + " | Request: " + qText;
                Map<String, Object> json = ollama.chatJson(system, user, 0.25, 320);
                StringBuilder md = new StringBuilder("### Summary\n\n");
                md.append("- **Core Goal:** ").append(nonBlank(json.get("goal"), "")).append("\n");
                md.append("- **Approach:** ").append(nonBlank(json.get("approach"), "")).append("\n");
                List<String> steps = toStringList(json.get("steps"));
                if (!steps.isEmpty()) {
                    md.append("- **How It Works:**\n");
                    for (String st : steps) md.append("  - ").append(st).append("\n");
                }
                md.append("- **Complexity:** `").append(nonBlank(json.get("complexity"), "See optimal approach")).append("`");
                formatted = md.toString().trim();
            } else if (asksForSolutionCode) {
                List<String> requestedLangs = detectRequestedLanguages(qLower, safeLang);
                // Fetch short crisp metadata via JSON (NO code inside JSON so placeholders & escape bugs can NEVER happen!)
                String metaSys = """
                        Senior DSA tutor. Return 1 compact JSON object only:
                        {"title":"Optimal Solution","approach":["Use sliding window with two pointers.","Track seen characters for O(1) lookup."],"time":"O(n)","space":"O(min(n, k))","keyPoints":["Each character is visited at most twice."]}
                        """;
                String metaUser = "Problem: #" + problemId + " " + safe(problemTitle)
                        + "\nTopics: " + String.join(", ", topics == null ? List.of() : topics)
                        + "\nConstraints: " + String.join("; ", constraints == null ? List.of() : constraints);
                String primaryTitle = safe(problemTitle) + " — Complete Solution";
                List<String> approach = List.of();
                String timeComp = "O(n)";
                String spaceComp = "O(min(n, k))";
                List<String> keyPts = List.of();
                try {
                    Map<String, Object> metaJson = ollama.chatJson(metaSys, metaUser, 0.25, 280);
                    primaryTitle = nonBlank(metaJson.get("title"), primaryTitle);
                    approach = toStringList(metaJson.get("approach"));
                    timeComp = nonBlank(metaJson.get("time"), timeComp);
                    spaceComp = nonBlank(metaJson.get("space"), spaceComp);
                    keyPts = toStringList(metaJson.get("keyPoints"));
                } catch (Exception ignored) {
                }

                // Generate each requested language via JSON mode (think=false, ZERO reasoning leak!) using a REAL example shape
                // (never angle-bracket placeholders like <complete valid class> which Qwen3 echoes literally!)
                StringBuilder codeBlocks = new StringBuilder();
                for (String lang : requestedLangs) {
                    String langLabel = "cpp".equals(lang) ? "C++" : ("javascript".equals(lang) ? "JavaScript" : capitalizeFirst(lang));
                    String shapeExample = switch (lang) {
                        case "cpp" -> "{\"code\":\"#include <unordered_set>\\n#include <string>\\nusing namespace std;\\nclass Solution {\\npublic:\\n    int example(int n) {\\n        return n;\\n    }\\n};\"}";
                        case "python" -> "{\"code\":\"class Solution:\\n    def example(self, n: int) -> int:\\n        return n\"}";
                        case "javascript" -> "{\"code\":\"function example(n) {\\n    return n;\\n}\"}";
                        default -> "{\"code\":\"import java.util.*;\\nclass Solution {\\n    public int example(int n) {\\n        return n;\\n    }\\n}\"}";
                    };
                    String codeSys = "Senior " + langLabel + " engineer. Return 1 valid JSON object containing the complete, compiling, optimal "
                            + langLabel + " solution for the requested problem (imports/headers included, 4-space indentation, all braces closed).\n"
                            + "JSON shape example: " + shapeExample;
                    String codeUser = "Problem: #" + problemId + " " + safe(problemTitle)
                            + "\nTopics: " + String.join(", ", topics == null ? List.of() : topics)
                            + "\nWrite the complete optimal " + langLabel + " Solution.";
                    Map<String, Object> codeJson = ollama.chatJson(codeSys, codeUser, 0.2, 680);
                    String extracted = nonBlank(codeJson.get("code"), "");
                    if (isValidSolutionCode(extracted)) {
                        if (requestedLangs.size() > 1) {
                            codeBlocks.append("\n**").append(langLabel).append(" Solution**\n");
                        }
                        codeBlocks.append("```").append(lang).append("\n").append(extracted).append("\n```\n");
                    }
                }

                StringBuilder md = new StringBuilder();
                md.append("### ").append(primaryTitle).append("\n\n");
                if (!approach.isEmpty()) {
                    md.append("**Approach**\n");
                    for (String a : approach) md.append("- ").append(a).append("\n");
                    md.append("\n");
                }
                if (codeBlocks.length() > 0) {
                    md.append(codeBlocks).append("\n");
                }
                md.append("**Complexity**\n");
                md.append("- **Time:** `").append(timeComp).append("`\n");
                md.append("- **Space:** `").append(spaceComp).append("`\n");
                if (!keyPts.isEmpty()) {
                    md.append("\n**Key Points**\n");
                    for (String p : keyPts) md.append("- ").append(p).append("\n");
                }
                formatted = md.toString().trim();
            } else if ("custom".equals(safeAction)) {
                String system = """
                        Friendly, clear DSA tutor. Answer ONLY the user's exact question. No solution code unless asked.
                        Return 1 compact JSON object only:
                        {"title":"Concept Heading","summary":"Clear 1-2 sentence answer or definition.","analogy":"Optional short everyday analogy.","points":["Step or key point 1","Step or key point 2","Step or key point 3"],"example":"Tiny dry-run example (e.g. input 'abca')."}
                        """;
                String user = "Problem Context: " + safe(problemTitle) + " (" + safeLang + ")"
                        + "\nQuestion: " + (qText.isEmpty() ? "Explain the key idea behind this problem." : qText);
                Map<String, Object> json = ollama.chatJson(system, user, 0.35, 420);
                StringBuilder md = new StringBuilder("### ").append(nonBlank(json.get("title"), "Explanation")).append("\n\n");
                String summary = nonBlank(json.get("summary"), "");
                if (!summary.isEmpty()) md.append(summary).append("\n\n");
                String analogy = nonBlank(json.get("analogy"), "");
                if (!analogy.isEmpty()) md.append("- **Analogy:** ").append(analogy).append("\n");
                for (String p : toStringList(json.get("points"))) {
                    md.append("- ").append(p).append("\n");
                }
                String example = nonBlank(json.get("example"), "");
                if (!example.isEmpty()) md.append("\n- **Example:** ").append(example);
                formatted = md.toString().trim();
            } else {
                String taskInstruction = switch (safeAction) {
                    case "hint" -> "Give ONLY a Level " + Math.min(Math.max(currentHintLevel, 1), 3)
                            + " progressive hint (1=key observation, 2=data structure/pattern, 3=short step outline). No solution code.";
                    case "explain_problem" -> "Explain the problem clearly with intuition, input/output, one small example, and edge cases. No solution code.";
                    case "explain_code" -> "Walk through the user's numbered code step by step and note any subtle issue.";
                    case "optimize" -> "Explain how to optimize the time/space complexity of the user's code toward the optimal bound.";
                    case "complexity" -> "Give the exact Time and Space Big-O complexity (with brief reasoning) of the user's code and optimal approach.";
                    case "approaches" -> "Compare Brute Force vs Better vs Optimal approaches concisely with Time/Space Big-O trade-offs.";
                    case "similar" -> "Recommend 3-4 classic similar LeetCode-style problems with the shared pattern in 1 line each.";
                    default -> "Help the candidate reason about this problem.";
                };
                boolean includeCode = switch (safeAction) {
                    case "explain_code", "optimize", "complexity" -> hasCode;
                    default -> false;
                };
                String system = """
                        Intervexa AI Coding Copilot. Answer the requested task directly and concisely.
                        Return 1 compact JSON object only:
                        {"title":"Short Heading","summary":"1-2 sentence direct answer.","points":["Concise point 1","Concise point 2","Concise point 3"]}
                        """;
                String user = "Problem: #" + problemId + " " + safe(problemTitle)
                        + "\nTopics: " + String.join(", ", topics == null ? List.of() : topics)
                        + "\nConstraints: " + String.join("; ", constraints == null ? List.of() : constraints)
                        + "\nLanguage: " + safeLang
                        + "\nTask: " + taskInstruction
                        + (includeCode ? "\n\nEditor Code (" + safeLang + "):\n" + numberedCode : "");
                Map<String, Object> json = ollama.chatJson(system, user, 0.3, 420);
                formatted = renderStructuredMarkdown(
                        nonBlank(json.get("title"), "AI Copilot"),
                        nonBlank(json.get("summary"), ""),
                        toStringList(json.get("points")),
                        "",
                        ""
                );
            }

            if (!formatted.isBlank()) {
                Map<String, Object> out = new LinkedHashMap<>();
                out.put("text", formatted);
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

    private String extractCodeBlock(String raw, String lang) {
        if (raw == null || raw.isBlank()) return "";
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("```(?:[a-zA-Z0-9+#]*)\\s*\\n([\\s\\S]*?)```").matcher(raw);
        if (m.find()) {
            return m.group(1).trim();
        }
        return raw.replace("```", "").trim();
    }

    private boolean isValidSolutionCode(String code) {
        if (code == null || code.trim().length() < 35) return false;
        String lower = code.toLowerCase(Locale.ROOT);
        if (lower.contains("<complete") || lower.contains("<valid") || lower.contains("solution class>")) return false;
        return code.contains("class ") || code.contains("def ") || code.contains("function ") || code.contains("return ");
    }

    private String findCommentedCodeLines(String code) {
        if (code == null || code.isBlank()) return "";
        String[] lines = code.split("\\r?\\n");
        List<String> hits = new ArrayList<>();
        for (int i = 0; i < lines.length && hits.size() < 5; i++) {
            String trimmed = lines[i].trim();
            // Detect single-line comments that look like disabled code statements (e.g. "// set.add(ch);")
            if ((trimmed.startsWith("//") || trimmed.startsWith("#"))
                    && !trimmed.toLowerCase(Locale.ROOT).contains("todo")
                    && !trimmed.toLowerCase(Locale.ROOT).contains("write your solution")
                    && trimmed.matches("^(?://|#)\\s*[a-zA-Z_][\\w.\\[\\]]*\\s*(?:\\(.*\\)|=|\\+\\+|--).*$")) {
                hits.add("Line " + (i + 1) + ": " + trimmed);
            }
        }
        return String.join(" | ", hits);
    }

    private List<String> detectRequestedLanguages(String qLower, String defaultLang) {
        List<String> found = new ArrayList<>();
        if (qLower.matches(".*\\bjava\\b.*")) found.add("java");
        if (qLower.contains("c++") || qLower.matches(".*\\bcpp\\b.*")) found.add("cpp");
        if (qLower.matches(".*\\b(python|py)\\b.*")) found.add("python");
        if (qLower.matches(".*\\b(javascript|js)\\b.*")) found.add("javascript");
        if (found.isEmpty()) {
            found.add(defaultLang == null || defaultLang.isBlank() ? "java" : defaultLang);
        }
        return found.size() > 3 ? found.subList(0, 3) : found;
    }

    private String capitalizeFirst(String s) {
        if (s == null || s.isEmpty()) return "";
        return Character.toUpperCase(s.charAt(0)) + s.substring(1);
    }

    private String addLineNumbers(String code) {
        if (code == null || code.isBlank()) return "";
        String[] lines = code.split("\\r?\\n");
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < lines.length; i++) {
            sb.append(i + 1).append(": ").append(lines[i]).append("\n");
        }
        return sb.toString().trim();
    }

    private String renderStructuredMarkdown(String title, String summary, List<String> points, String lang, String codeSnippet) {
        StringBuilder md = new StringBuilder();
        if (!title.isBlank()) md.append("### ").append(title).append("\n\n");
        if (!summary.isBlank()) md.append(summary).append("\n\n");
        for (String p : points) {
            md.append("- ").append(p).append("\n");
        }
        if (!codeSnippet.isBlank()) {
            md.append("\n```").append(lang).append("\n").append(codeSnippet).append("\n```");
        }
        return md.toString().trim();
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
