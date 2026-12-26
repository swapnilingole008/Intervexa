package com.example.demo.service;

import java.util.*;
import java.util.regex.Pattern;

import org.springframework.stereotype.Service;

import com.example.demo.Entity.enums.DifficultyLevel;
import com.example.demo.Entity.enums.EvaluationDecision;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

/**
 * Intelligent Adaptive AI Interview Engine tuned for local Ollama qwen3:4b.
 * Uses Qwen3 4B's stronger reasoning and instruction-following to provide:
 * 1) Strict Introduction Gate with Repeat Intro / Skip Intro flow
 * 2) Cumulative Rolling Session Summary (persisted in MySQL, replaced every turn)
 * 3) Strict Off-Topic / Irrelevant Question Detection & Escalating Warnings
 * 4) Prerequisite/knowledge-gap detection & difficulty stepping
 * 5) Type-specific weighted evaluation rubrics
 */
@Service
public class AdaptiveInterviewService {

    public static final String CLS_CORRECT = "CORRECT";
    public static final String CLS_PARTIAL = "PARTIALLY_CORRECT";
    public static final String CLS_INCORRECT = "INCORRECT";
    public static final String CLS_UNKNOWN = "UNKNOWN_NOT_ATTEMPTED";
    public static final String CLS_NEEDS_CLARIFICATION = "NEEDS_CLARIFICATION";
    public static final String CLS_OFF_TOPIC = "OFF_TOPIC";
    public static final String CLS_CONFUSION = "CONCEPTUAL_CONFUSION";

    private static final Pattern UNKNOWN_PATTERN = Pattern.compile(
            "\\b(i\\s+don'?t\\s+know|dont\\s+know|no\\s+idea|haven'?t\\s+studied|havent\\s+studied|not\\s+studied|never\\s+studied|never\\s+learned|not\\s+familiar|don'?t\\s+remember|forgot|no\\s+clue|cannot\\s+answer|can'?t\\s+answer|unable\\s+to\\s+answer|not\\s+sure|i\\s+am\\s+not\\s+aware|don'?t\\s+understand|skip|pass)\\b",
            Pattern.CASE_INSENSITIVE);

    private static final Pattern CONFUSION_PATTERN = Pattern.compile(
            "\\b(can\\s+you\\s+explain|please\\s+explain|explain\\s+this|explain\\s+in\\s+simple|i\\s+am\\s+confused|confused|what\\s+does\\s+that\\s+mean|what\\s+is\\s+that|give\\s+me\\s+an?\\s+example|give\\s+me\\s+a\\s+hint|help\\s+me\\s+understand|i\\s+only\\s+know)\\b",
            Pattern.CASE_INSENSITIVE);

    private static final Pattern PUSHBACK_PATTERN = Pattern.compile(
            "\\b(already\\s+told|already\\s+said|already\\s+answered|already\\s+explained|that'?s\\s+why\\s+i\\s+told|same\\s+question|you\\s+just\\s+asked|asking\\s+again|repeating\\s+the\\s+same|i\\s+just\\s+said|i\\s+told\\s+you)\\b",
            Pattern.CASE_INSENSITIVE);

    private static final Pattern META_QUESTION_PATTERN = Pattern.compile(
            "\\b(which\\s+(question|answer|one)|two\\s+questions|2\\s+questions|to\\s+questions|what\\s+should\\s+i\\s+answer|which\\s+should\\s+i\\s+answer|asked\\s+(me\\s+)?two|both\\s+questions|firstly\\s+the.*or\\s+the)\\b",
            Pattern.CASE_INSENSITIVE);

    private static final Pattern TOPIC_SWITCH_PATTERN = Pattern.compile(
            "\\b(ask\\s+(me\\s+)?(about|on|base[d]?\\s+on)|can\\s+we\\s+(switch|move|keep|talk|focus|ask)|instead\\s+of\\s+(ai|this|system)|prefer\\s+to\\s+talk\\s+about|other\\s+(related\\s+)?skill|change\\s+the\\s+topic)\\b",
            Pattern.CASE_INSENSITIVE);

    private static final Pattern GREETING_ONLY_INTRO = Pattern.compile(
            "^(hi|hello|hey|good\\s+morning|good\\s+afternoon|good\\s+evening|testing|test|mic\\s+test|hello\\s+there|hey\\s+there|yes|no|okay|ok|fine|nothing|nope|sure)[!.\\s]*$",
            Pattern.CASE_INSENSITIVE);

    private static final Pattern OFF_TOPIC_FAST_PATTERN = Pattern.compile(
            "\\b(cricket|football|soccer|ipl|fifa|world\\s*cup|ind\\s*vs\\s*pak|india\\s*vs\\s*pakistan|match\\s+score|who\\s+won|kohli|rohit|dhoni|messi|ronaldo|bollywood|hollywood|movie|cinema|netflix|youtube\\s+video|song|music|lyrics|weather|forecast|temperature|recipe|cook|biryani|pizza|burger|politics|election|prime\\s+minister|president|horoscope|astrology|tell\\s+me\\s+a\\s+joke|crack\\s+a\\s+joke|write\\s+a\\s+poem|poem\\s+about|girlfriend|boyfriend|stock\\s+price|bitcoin\\s+price|crypto\\s+price)\\b",
            Pattern.CASE_INSENSITIVE);

    private static final List<String> SWITCHABLE_TOPICS = List.of(
            "spring boot", "javascript", "typescript", "python", "react", "node", "mysql",
            "sql", "dbms", "java", "dsa", "data structures", "oop", "html", "css", "git",
            "rest api", "arrays", "linked list", "hashmap", "system design", "c++", "ai"
    );

    private static final Set<String> INTENT_GOAL_WORDS = Set.of("goal", "objective", "purpose", "aim", "mission",
            "overview");
    private static final Set<String> INTENT_TECH_WORDS = Set.of("stack", "technology", "technologies", "framework",
            "architecture", "backend", "frontend", "database", "built");
    private static final Set<String> INTENT_CHALLENGE_WORDS = Set.of("challenge", "difficult", "problem", "issue",
            "struggle", "bug", "hardest", "debug");

    private static final List<String> KNOWN_CONCEPT_KEYWORDS = List.of(
            "array", "arrays", "arraylist", "linked list", "linked lists", "string", "strings",
            "stack", "queue", "hashmap", "hash map", "hashing", "recursion", "tree", "trees",
            "graph", "graphs", "dynamic programming", "dp", "oop", "inheritance", "polymorphism",
            "encapsulation", "abstraction", "java", "python", "javascript", "react", "spring boot",
            "sql", "dbms", "database", "rest api", "basic data structures", "data structures",
            "basic programming", "loops", "sorting", "binary search", "caching", "system design",
            "networking", "tcp", "udp", "os", "threads", "concurrency", "git", "html", "css");

    private static final Map<String, PrerequisiteStep> PREREQUISITE_LADDER = buildPrerequisiteLadder();

    private final OllamaClientService ollama;
    private final CompanyPrepService companyPrep;
    private final ObjectMapper objectMapper;

    public AdaptiveInterviewService(
            OllamaClientService ollama,
            CompanyPrepService companyPrep,
            ObjectMapper objectMapper) {
        this.ollama = ollama;
        this.companyPrep = companyPrep;
        this.objectMapper = objectMapper;
    }

    public record PrerequisiteStep(
            String simpleExplanation,
            String nextSimpleTopic,
            String nextSimpleQuestion,
            String expectedConcepts) {
    }

    public Map<String, Object> createInitialKnowledgeProfile(String declaredTechnologies, String resumeParsedJson) {
        Set<String> known = new LinkedHashSet<>();
        if (declaredTechnologies != null && !declaredTechnologies.isBlank()) {
            for (String s : declaredTechnologies.split(",")) {
                String t = s.trim();
                if (!t.isEmpty())
                    known.add(t);
            }
        }
        if (resumeParsedJson != null && !resumeParsedJson.isBlank()) {
            try {
                Map<String, Object> parsed = objectMapper.readValue(resumeParsedJson, new TypeReference<>() {
                });
                Object skillsObj = parsed.get("extractedSkills");
                if (skillsObj != null) {
                    for (String s : String.valueOf(skillsObj).split(",")) {
                        String t = s.trim();
                        if (!t.isEmpty() && known.size() < 12)
                            known.add(t);
                    }
                }
            } catch (Exception ignored) {
            }
        }
        Map<String, Object> profile = new LinkedHashMap<>();
        profile.put("knownConcepts", new ArrayList<>(known));
        profile.put("masteredConcepts", new ArrayList<String>());
        profile.put("weakConcepts", new ArrayList<String>());
        profile.put("unknownConcepts", new ArrayList<String>());
        profile.put("revisionTopics", new ArrayList<String>());
        return profile;
    }

    public Map<String, Object> parseKnowledgeProfile(String json) {
        if (json == null || json.isBlank())
            return createInitialKnowledgeProfile("", "");
        try {
            Map<String, Object> m = objectMapper.readValue(json, new TypeReference<>() {
            });
            ensureListKey(m, "knownConcepts");
            ensureListKey(m, "masteredConcepts");
            ensureListKey(m, "weakConcepts");
            ensureListKey(m, "unknownConcepts");
            ensureListKey(m, "revisionTopics");
            return m;
        } catch (Exception e) {
            return createInitialKnowledgeProfile("", "");
        }
    }

    public String writeJson(Object o) {
        try {
            return objectMapper.writeValueAsString(o);
        } catch (Exception e) {
            return "{}";
        }
    }

    /**
     * Natural, human-like time-aware interview greeting & warm-up opener (Q1).
     * Greets the candidate by name, sets expectations, and asks for a brief
     * self-introduction
     * before transitioning smoothly into resume projects / technical questions on
     * Q2.
     */
    public Map<String, String> buildWarmGreetingOpener(
            String candidateFullName,
            String company,
            String jobRole,
            String interviewType,
            boolean hasResume,
            String resumeFileName) {
        int hour = java.time.LocalTime.now().getHour();
        String timeGreeting = hour < 12 ? "Good morning" : (hour < 17 ? "Good afternoon" : "Good evening");

        String firstName = "";
        if (candidateFullName != null && !candidateFullName.isBlank()) {
            firstName = candidateFullName.trim().split("\\s+")[0];
        }
        String namePart = firstName.isEmpty() ? "" : ", " + firstName;
        String safeCompany = nonBlank(company, "our team");
        String safeRole = nonBlank(jobRole, "Software Engineer");

        String questionText;
        if (hasResume) {
            questionText = timeGreeting + namePart + "! Welcome to your " + safeCompany + " " + safeRole
                    + " mock interview. I've reviewed your resume — before we dive into your projects and technical skills, could you please briefly introduce yourself and tell me a little about your background?";
        } else {
            questionText = timeGreeting + namePart + "! Welcome to your " + safeCompany + " " + safeRole
                    + " " + nonBlank(interviewType, "Technical")
                    + " mock interview. Before we begin with the technical questions, could you briefly introduce yourself and share the areas you're most comfortable with?";
        }

        return Map.of(
                "questionText", questionText,
                "topic", "Introduction & Warm-Up",
                "questionType", "HR / Behavioral",
                "questionSource", hasResume ? "RESUME_RAG" : "INTERVIEW_INTRO",
                "expectedConcepts", "Name/background, core skills, key project or experience, interest in the role",
                "hintText",
                "Keep it concise (30-60 seconds): your current study/role, strongest technical skills, and one highlight project.");
    }

    /**
     * Generates the adaptive opening question honoring resume RAG context (top
     * priority when uploaded),
     * company, job role, experience, declared technologies, difficulty, and
     * previous interview weaknesses.
     */
    public Map<String, String> generateOpeningQuestion(
            String company,
            String jobRole,
            String interviewType,
            String experience,
            String difficulty,
            String technologies,
            String sessionMode,
            String resumeSummary,
            String previousSessionContext) {
        return generateOpeningQuestion(
                company, jobRole, interviewType, experience, difficulty,
                technologies, sessionMode, resumeSummary, previousSessionContext, null);
    }

    public Map<String, String> generateOpeningQuestion(
            String company,
            String jobRole,
            String interviewType,
            String experience,
            String difficulty,
            String technologies,
            String sessionMode,
            String resumeSummary,
            String previousSessionContext,
            Map<String, String> resumeFallbackOpener) {
        CompanyPrepService.CompanyBlueprint bp = companyPrep.getBlueprint(company);
        DifficultyLevel diffLevel = parseDifficulty(difficulty);

        String safeRole = nonBlank(jobRole, "Software Engineer");
        String safeType = nonBlank(interviewType, "Technical");
        boolean hasResume = resumeSummary != null && !resumeSummary.isBlank();
        String safeTech = nonBlank(technologies, String.join(", ", bp.recommendedSkills().stream().limit(4).toList()));

        String system;
        StringBuilder user = new StringBuilder();

        if (hasResume) {
            system = """
                    Interviewer at %s for %s (%s, %s). Return 1 compact JSON object only:
                    {"questionText":"","topic":"","questionType":"Resume Project","expectedConcepts":"","hintText":""}
                    Ask ONE simple %s-level opening question DIRECTLY about a specific project, framework, or skill mentioned in the candidate's Resume Context below. Do NOT ask generic textbook questions or mention any previous session. Keep it under 28 words.
                    """
                    .formatted(bp.company(), safeRole, nonBlank(experience, "Fresher"), diffLevel.name(),
                            diffLevel.name());
            user.append("Resume Context:\n").append(truncate(resumeSummary, 680));
            if (technologies != null && !technologies.isBlank()) {
                user.append("\nSkills: ").append(truncate(technologies, 160));
            }
        } else {
            system = """
                    Interviewer at %s for %s (%s, %s). Return 1 compact JSON object only:
                    {"questionText":"","topic":"","questionType":"%s","expectedConcepts":"","hintText":""}
                    Ask one simple %s-level opening question using the selected skills. For BEGINNER, use basic everyday CS concepts only (no backpressure, sharding, or distributed systems). Keep it under 25 words.
                    """
                    .formatted(bp.company(), safeRole, nonBlank(experience, "Fresher"), diffLevel.name(), safeType,
                            diffLevel.name());
            user.append("Skills: ").append(safeTech).append(" | Focus: ")
                    .append(String.join(", ", bp.coreTopics().stream().limit(3).toList()));
            if (previousSessionContext != null && !previousSessionContext.isBlank()
                    && diffLevel != DifficultyLevel.BEGINNER) {
                user.append("\nPrev session: ").append(truncate(previousSessionContext, 250));
            }
        }

        try {
            Map<String, Object> json = ollama.chatJson(system, user.toString(), 0.45, 360);
            String qText = nonBlank(json.get("questionText"), "");
            if (!qText.isEmpty()) {
                return Map.of(
                        "questionText", qText,
                        "topic", nonBlank(json.get("topic"), hasResume ? "Resume Project" : safeType),
                        "questionType", nonBlank(json.get("questionType"), hasResume ? "Resume Project" : safeType),
                        "questionSource", hasResume ? "RESUME_RAG" : "AI_GENERATED_COMPANY_STYLE",
                        "expectedConcepts", nonBlank(json.get("expectedConcepts"), "Core concepts, clear example"),
                        "hintText", nonBlank(json.get("hintText"), hasResume
                                ? "Walk through the project goal, tech stack you picked, and one challenge you solved."
                                : "Break the concept down with a simple real-world example."));
            }
        } catch (Exception ignored) {
        }

        // Resume-grounded fallback takes priority whenever a resume was uploaded
        if (hasResume && resumeFallbackOpener != null && !resumeFallbackOpener.isEmpty()) {
            return new LinkedHashMap<>(resumeFallbackOpener);
        }

        // Clean curated fallback matching requested difficulty (transparently tagged)
        Map<String, String> pick = bp.curatedStarters().stream()
                .filter(s -> s.get("difficulty").equalsIgnoreCase(diffLevel.name()))
                .findFirst()
                .orElse(bp.curatedStarters().get(0));
        Map<String, String> out = new LinkedHashMap<>(pick);
        out.putIfAbsent("questionType", safeType);
        out.putIfAbsent("hintText", "Start with the basic definition, then give a practical example.");
        return out;
    }

    /**
     * Configurable rubric weights per question type (must sum to 1.0).
     */
    public Map<String, Double> getWeightsForQuestionType(String questionType) {
        String t = (questionType == null ? "" : questionType).toLowerCase(Locale.ROOT);
        if (t.contains("coding") || t.contains("algorithm") || t.contains("dsa")) {
            return orderedWeights(0.50, 0.25, 0.15, 0.10);
        }
        if (t.contains("system") || t.contains("design") || t.contains("scalab")) {
            return orderedWeights(0.35, 0.30, 0.20, 0.15);
        }
        if (t.contains("hr") || t.contains("behavior") || t.contains("leadership") || t.contains("star")) {
            return orderedWeights(0.20, 0.25, 0.30, 0.25);
        }
        // Standard technical rubric requested: 40% / 25% / 20% / 15%
        return orderedWeights(0.40, 0.25, 0.20, 0.15);
    }

    private Map<String, Double> orderedWeights(double correctness, double conceptual, double relevance,
            double clarity) {
        Map<String, Double> w = new LinkedHashMap<>();
        w.put("correctness", correctness);
        w.put("conceptual", conceptual);
        w.put("relevance", relevance);
        w.put("clarity", clarity);
        return w;
    }

    /**
     * Core adaptive turn processor. Strictly obeys:
     * - "I don't know" / "I am confused" / "Explain this" => NEVER off-topic!
     * - In LEARNING mode => explains simply with example, steps DOWN difficulty,
     * asks prerequisite.
     * - In ASSESSMENT mode => records unanswered accurately without leaking answer,
     * moves on smoothly.
     * - Compact context only (last 2 turns + knowledge profile).
     */
    public Map<String, Object> processAdaptiveTurn(
            String company,
            String jobRole,
            String interviewType,
            String sessionMode,
            DifficultyLevel currentDifficulty,
            String questionText,
            String questionTopic,
            String questionType,
            String expectedConcepts,
            String candidateAnswer,
            Map<String, Object> knowledgeProfile,
            List<Map<String, String>> recentTurns,
            int validTurnNumber,
            int maxTurns) {
        return processAdaptiveTurn(
                company, jobRole, interviewType, sessionMode, currentDifficulty,
                questionText, questionTopic, questionType, expectedConcepts, candidateAnswer,
                knowledgeProfile, recentTurns, validTurnNumber, maxTurns, null);
    }

    /**
     * Skips the introduction gracefully (when the candidate clicks "Skip Intro")
     * and jumps straight to the first technical / resume-based question while seeding the rolling summary.
     */
    public Map<String, Object> buildSkipIntroResult(
            String company,
            String jobRole,
            String interviewType,
            String experience,
            String sessionMode,
            DifficultyLevel currentDifficulty,
            String technologies,
            Map<String, Object> knowledgeProfile,
            String resumeRagContext,
            Map<String, String> resumeFallbackOpener) {
        boolean isLearningMode = !"ASSESSMENT".equalsIgnoreCase(sessionMode);
        boolean hasResumeCtx = resumeRagContext != null && !resumeRagContext.isBlank();

        Map<String, String> q = generateOpeningQuestion(
                company, jobRole, interviewType, experience, currentDifficulty.name(),
                technologies, sessionMode, hasResumeCtx ? resumeRagContext : null,
                null, resumeFallbackOpener);

        String nextQ = nonBlank(q.get("questionText"),
                hasResumeCtx ? "Walk me through the main project on your resume and the technologies you used."
                        : "Can you explain one core technical concept from your target skills with a simple example?");
        String nextTopic = nonBlank(q.get("topic"), hasResumeCtx ? "Resume Project Walkthrough" : nonBlank(interviewType, "Technical"));
        String nextQType = nonBlank(q.get("questionType"), hasResumeCtx ? "Resume Project" : nonBlank(interviewType, "Technical"));
        String nextSource = nonBlank(q.get("questionSource"), hasResumeCtx ? "RESUME_RAG" : "AI_GENERATED_COMPANY_STYLE");
        String nextExpected = nonBlank(q.get("expectedConcepts"), "Core concept, practical example");
        addAskedQuestion(knowledgeProfile, nextQ);

        String aiReply = "No problem at all — let's skip the introduction and move straight into your first question.";
        String seededSummary = "Interview for " + nonBlank(company, "Intervexa") + " (" + nonBlank(jobRole, "Software Engineer")
                + "). Candidate skipped the introduction. Starting directly with " + nextTopic + ".";

        Map<String, Object> eval = buildEvalMap(
                null, null, null, null, null, CLS_UNKNOWN,
                "Introduction skipped — not penalized. Moving directly to your first question.",
                "Candidate opted to skip the warm-up introduction.",
                "None", "None", "None",
                aiReply, EvaluationDecision.MOVE_TOPIC.name(), getWeightsForQuestionType(nextQType), false);

        return buildTurnResult(eval, aiReply, isLearningMode, false, "", nextQ,
                nextTopic, nextQType, nextExpected, currentDifficulty, nextSource,
                false, knowledgeProfile, "adaptive:skip-intro", seededSummary, false);
    }

    public Map<String, Object> processAdaptiveTurn(
            String company,
            String jobRole,
            String interviewType,
            String sessionMode,
            DifficultyLevel currentDifficulty,
            String questionText,
            String questionTopic,
            String questionType,
            String expectedConcepts,
            String candidateAnswer,
            Map<String, Object> knowledgeProfile,
            List<Map<String, String>> recentTurns,
            int validTurnNumber,
            int maxTurns,
            String resumeRagContext) {
        return processAdaptiveTurn(
                company, jobRole, interviewType, sessionMode, currentDifficulty,
                questionText, questionTopic, questionType, expectedConcepts, candidateAnswer,
                knowledgeProfile, recentTurns, validTurnNumber, maxTurns, resumeRagContext, null);
    }

    public Map<String, Object> processAdaptiveTurn(
            String company,
            String jobRole,
            String interviewType,
            String sessionMode,
            DifficultyLevel currentDifficulty,
            String questionText,
            String questionTopic,
            String questionType,
            String expectedConcepts,
            String candidateAnswer,
            Map<String, Object> knowledgeProfile,
            List<Map<String, String>> recentTurns,
            int validTurnNumber,
            int maxTurns,
            String resumeRagContext,
            String previousRollingSummary) {
        boolean isLearningMode = !"ASSESSMENT".equalsIgnoreCase(sessionMode);
        boolean hasResumeCtx = resumeRagContext != null && !resumeRagContext.isBlank();
        String ans = safe(candidateAnswer).trim();
        String prevSummary = safe(previousRollingSummary).trim();
        Map<String, Double> weights = getWeightsForQuestionType(questionType);

        // Extract any technologies/topics the candidate explicitly says they know (e.g.
        // "I only know arrays and linked lists")
        extractDeclaredKnownConcepts(ans, knowledgeProfile);

        boolean matchesUnknown = UNKNOWN_PATTERN.matcher(ans).find();
        boolean matchesConfusion = CONFUSION_PATTERN.matcher(ans).find();
        boolean matchesPushback = PUSHBACK_PATTERN.matcher(ans).find();
        boolean matchesMeta = META_QUESTION_PATTERN.matcher(ans).find();
        boolean matchesTopicSwitch = TOPIC_SWITCH_PATTERN.matcher(ans).find();
        boolean matchesOffTopicFast = OFF_TOPIC_FAST_PATTERN.matcher(ans).find();
        int wordCount = ans.isEmpty() ? 0 : ans.split("\\s+").length;
        boolean shouldWrapUp = validTurnNumber >= maxTurns;
        boolean isIntroTurn = questionTopic != null && questionTopic.toLowerCase(Locale.ROOT).contains("introduction");

        // Track asked questions inside knowledgeProfile so AI never repeats a question
        addAskedQuestion(knowledgeProfile, questionText);
        List<String> askedQuestions = getAskedQuestions(knowledgeProfile);

        // ============================================================
        // PATH 00: Strict Intro Gate fast guard (random/greeting-only/off-topic intro)
        // Offers Repeat Intro & Skip Intro buttons without advancing turn count!
        // ============================================================
        if (isIntroTurn && !matchesUnknown && isObviouslyBadIntro(ans, wordCount, matchesOffTopicFast)) {
            int warnCount = matchesOffTopicFast ? incrementOffTopicWarning(knowledgeProfile) : getOffTopicWarningCount(knowledgeProfile);
            String aiReply = matchesOffTopicFast
                    ? "Warning " + warnCount + "/3: That is not related to the interview introduction. Please briefly introduce yourself, or use Repeat Intro or Skip Intro below."
                    : "That doesn't seem like a complete introduction yet. Please briefly share your name, background, and technical skills — or use Repeat Intro or Skip Intro below.";
            Map<String, Object> eval = buildEvalMap(
                    null, null, 20.0, null, null, matchesOffTopicFast ? CLS_OFF_TOPIC : CLS_NEEDS_CLARIFICATION,
                    "Please introduce your background, skills, or a key project — or click Skip Intro to start technical questions right away.",
                    "Introduction gate kept Q1 active because the response did not contain a valid self-introduction.",
                    "Name/background, core skills, key project or experience",
                    "None",
                    matchesOffTopicFast ? "Unrelated chatter during introduction" : "Incomplete introduction",
                    aiReply, EvaluationDecision.CLARIFY.name(), weights, true);
            return buildTurnResult(eval, aiReply, isLearningMode, true, "", "",
                    nonBlank(questionTopic, "Introduction & Warm-Up"), nonBlank(questionType, "HR / Behavioral"),
                    nonBlank(expectedConcepts, "Name/background, core skills, key project"), currentDifficulty,
                    "INTERVIEW_INTRO", false, knowledgeProfile, "adaptive:intro-gate", prevSummary, true);
        }

        // ============================================================
        // PATH 0A: Candidate asks "which question should I answer?" (meta clarification)
        // NEVER score as OFF_TOPIC 15%! Apologize and present ONE clean question.
        // ============================================================
        if (matchesMeta) {
            String aiReply = "Good catch — sorry for asking more than one thing! Let's focus on just this single question.";
            String singleQ = nonBlank(questionText, "What was the main technical challenge you solved in your project?");
            Map<String, Object> eval = buildEvalMap(
                    null, null, 100.0, null, null, CLS_NEEDS_CLARIFICATION,
                    "Fair question! This turn is not penalized. Focus only on the single question below.",
                    "Candidate asked which question to answer — clarified to keep strictly one question per turn.",
                    "None", "None", "None", aiReply, EvaluationDecision.CLARIFY.name(), weights, false);
            return buildTurnResult(eval, aiReply, isLearningMode, false, "", singleQ,
                    nonBlank(questionTopic, interviewType), nonBlank(questionType, "Technical"),
                    nonBlank(expectedConcepts, "Clear single-topic answer"), currentDifficulty,
                    "ADAPTIVE_FOLLOW_UP", false, knowledgeProfile, "adaptive:single-question-clarify", prevSummary, false);
        }

        // ============================================================
        // PATH 0B: Candidate politely asks to switch topic (e.g. "ask on Java and React")
        // NEVER score as OFF_TOPIC 0%! Honor their skill preference like a real interviewer.
        // ============================================================
        if (matchesTopicSwitch) {
            String requestedSkill = detectRequestedSkill(ans, questionTopic);
            if (requestedSkill != null) {
                addUnique(knowledgeProfile, "knownConcepts", requestedSkill);
                String nextTopic = requestedSkill;
                String nextQ = shouldWrapUp ? "" : buildSkillSwitchQuestion(requestedSkill, askedQuestions);
                if (!nextQ.isEmpty()) addAskedQuestion(knowledgeProfile, nextQ);
                String aiReply = "Of course! Let's switch our focus to " + requestedSkill + ".";
                String updatedSummary = mergeSummary(prevSummary, "Candidate requested switching focus to " + requestedSkill + ".");
                Map<String, Object> eval = buildEvalMap(
                        null, null, 100.0, null, null, CLS_NEEDS_CLARIFICATION,
                        "Topic switched to " + requestedSkill + " as requested — not penalized as off-topic.",
                        "Honored candidate's request to focus on a skill from their background.",
                        "None", "None", "None", aiReply, EvaluationDecision.MOVE_TOPIC.name(), weights, false);
                return buildTurnResult(eval, aiReply, isLearningMode, false, "", nextQ,
                        nextTopic, "Technical", requestedSkill + " fundamentals & practical usage",
                        currentDifficulty, hasResumeCtx ? "RESUME_RAG" : "ADAPTIVE_FOLLOW_UP",
                        shouldWrapUp, knowledgeProfile, "adaptive:topic-switch", updatedSummary, false);
            }
        }

        // ============================================================
        // PATH 0C: Candidate says "I already told you" / pushback on repeated question
        // Never hallucinate "Correct Answer 78%" — politely acknowledge & move forward!
        // ============================================================
        if (matchesPushback) {
            String aiReply = "Fair point — my apologies for repeating that! Let's move forward to a new question.";
            String nextTopic = hasResumeCtx ? "Project Implementation & Stack" : "Core Technical Depth";
            String nextQ = shouldWrapUp ? ""
                    : pickNextProgressionQuestion(hasResumeCtx, resumeRagContext, askedQuestions, knowledgeProfile);
            if (!nextQ.isEmpty())
                addAskedQuestion(knowledgeProfile, nextQ);
            String updatedSummary = mergeSummary(prevSummary, "Moved past already-discussed topic into " + nextTopic + ".");

            Map<String, Object> eval = buildEvalMap(
                    null, null, 100.0, null, null, CLS_NEEDS_CLARIFICATION,
                    "Acknowledged — you already covered this point earlier, so this turn is not penalized and we've moved to a new question.",
                    "Pushback detected on a repeated/overlapping question; moved interview forward instead of scoring incorrectly.",
                    "None",
                    "None",
                    "None",
                    aiReply, EvaluationDecision.MOVE_TOPIC.name(), weights, false);
            return buildTurnResult(eval, aiReply, isLearningMode, false, "", nextQ,
                    nextTopic, hasResumeCtx ? "Resume Project" : "Technical",
                    "Architecture, tools used, concrete technical decisions", currentDifficulty,
                    hasResumeCtx ? "RESUME_RAG" : "ADAPTIVE_FOLLOW_UP",
                    shouldWrapUp, knowledgeProfile, "adaptive:anti-repeat-pivot", updatedSummary, false);
        }

        // ============================================================
        // PATH 0D: Fast deterministic off-topic warning mid-interview
        // (sports, weather, movies, jokes, poems, etc. — never advance turn!)
        // ============================================================
        if (!isIntroTurn && matchesOffTopicFast && !matchesUnknown) {
            int warnCount = incrementOffTopicWarning(knowledgeProfile);
            String aiReply = buildOffTopicWarningReply(warnCount, questionText);
            Map<String, Object> eval = buildEvalMap(
                    0.0, 0.0, 0.0, 0.0, 0.0, CLS_OFF_TOPIC,
                    "Warning " + warnCount + "/3: That question/comment is unrelated to your interview. Please stay focused on the active question.",
                    "Deterministic off-topic guard stopped unrelated chatter before advancing the session.",
                    nonBlank(expectedConcepts, questionTopic),
                    "None",
                    "Off-topic / unrelated question",
                    aiReply, EvaluationDecision.CLARIFY.name(), weights, true);
            return buildTurnResult(eval, aiReply, isLearningMode, true, "", "",
                    nonBlank(questionTopic, interviewType), "Redirect",
                    nonBlank(expectedConcepts, "On-topic answer"), currentDifficulty,
                    "ADAPTIVE_FOLLOW_UP", false, knowledgeProfile, "guard:off-topic-warning", prevSummary, false);
        }

        // ============================================================
        // PATH 1: Legitimate "I don't know" / "I am confused" / Request explanation
        // ============================================================
        if (matchesUnknown || matchesConfusion) {
            if (isIntroTurn) {
                return buildSkipIntroResult(company, jobRole, interviewType, "Fresher", sessionMode,
                        currentDifficulty, "", knowledgeProfile, resumeRagContext, null);
            }
            String classification = matchesConfusion && !matchesUnknown ? CLS_CONFUSION : CLS_UNKNOWN;
            addUnique(knowledgeProfile, "unknownConcepts", nonBlank(questionTopic, "Current Topic"));
            addUnique(knowledgeProfile, "revisionTopics", nonBlank(questionTopic, "Current Topic"));
            DifficultyLevel nextDiff = stepDown(currentDifficulty);

            PrerequisiteStep step = findPrerequisiteStep(questionTopic, questionText, knowledgeProfile);
            String updatedSummary = mergeSummary(prevSummary,
                    "Gap noted on " + nonBlank(questionTopic, "current topic") + " (candidate asked for basics/explanation). Stepping to " + step.nextSimpleTopic() + ".");

            if (!isLearningMode) {
                // ASSESSMENT MODE: do NOT reveal answer, mark accurately as unanswered, move to
                // simpler topic
                String aiReply = "Understood — no problem at all. I've marked this question as unanswered for your assessment and we'll move to a foundational question instead.";
                String nextQ = shouldWrapUp ? ""
                        : generateAdaptiveNextQuestion(
                                company, jobRole, interviewType, nextDiff, knowledgeProfile, questionTopic,
                                "unanswered", step);

                Map<String, Object> eval = buildEvalMap(
                        null, null, 100.0, null, null, classification,
                        "Marked as unanswered (not penalized as off-topic). Review "
                                + nonBlank(questionTopic, "this topic") + " after the assessment.",
                        "Candidate honestly stated they were unfamiliar with this concept.",
                        nonBlank(expectedConcepts, questionTopic),
                        nonBlank(questionTopic, "Topic gap"),
                        "None — honest response",
                        aiReply, EvaluationDecision.MOVE_TOPIC.name(), weights, false);
                return buildTurnResult(eval, aiReply, isLearningMode, false, "", nextQ,
                        step.nextSimpleTopic(), "Foundational", step.expectedConcepts(), nextDiff,
                        "CURATED_TOPIC", shouldWrapUp, knowledgeProfile, "adaptive:assessment-unknown", updatedSummary, false);
            }

            // LEARNING MODE: empathetic mentor explanation + practical example + simpler
            // prerequisite question!
            Map<String, String> mentor = generateMentorExplanationAndNextQ(
                    company, questionTopic, questionText, ans, knowledgeProfile, step, nextDiff, shouldWrapUp);
            String explanation = mentor.get("explanation");
            String aiReply = mentor.get("aiReply");
            String nextQ = shouldWrapUp ? "" : mentor.get("nextQuestion");
            String nextTopic = mentor.get("nextTopic");

            Map<String, Object> eval = buildEvalMap(
                    null, null, 100.0, null, null, classification,
                    "Great honesty! Recognizing a knowledge gap is the fastest way to improve. I've explained this simply and moved to a foundational prerequisite.",
                    "In Learning Mode, admitting you don't know a concept is NOT graded as 0% or off-topic.",
                    nonBlank(questionTopic, "Foundational prerequisite"),
                    nonBlank(questionTopic, "Prerequisite gap detected"),
                    "None — legitimate learning request",
                    aiReply, EvaluationDecision.GIVE_HINT.name(), weights, false);
            return buildTurnResult(eval, aiReply, true, false, explanation, nextQ,
                    nextTopic, "Foundational", mentor.get("expectedConcepts"), nextDiff,
                    mentor.getOrDefault("source", "AI_GENERATED_COMPANY_STYLE"), shouldWrapUp, knowledgeProfile,
                    mentor.getOrDefault("modelSource", "adaptive:learning-mentor"), updatedSummary, false);
        }

        // ============================================================
        // PATH 2: Evaluate actual attempt via Ollama qwen3:4b + Rolling Summary!
        // ============================================================
        StringBuilder compactHistory = new StringBuilder();
        if (recentTurns != null && !recentTurns.isEmpty()) {
            int start = Math.max(0, recentTurns.size() - 2);
            for (int i = start; i < recentTurns.size(); i++) {
                Map<String, String> h = recentTurns.get(i);
                compactHistory.append("Last T").append(i + 1).append(" Q: ").append(truncate(safe(h.get("question")), 140))
                        .append(" | A: ").append(truncate(safe(h.get("answer")), 160)).append("\n");
            }
        }

        String progressionRule = isIntroTurn
                ? (hasResumeCtx
                        ? "INTRO TURN CHECK: First set \"introAppropriate\": true ONLY if the candidate genuinely introduces themselves (name/study/role/skills/projects). Set \"introAppropriate\": false if it is random, unrelated, rude, or not a self-introduction (and leave nextQuestion empty). If appropriate, warmly greet them in aiReply (NO question marks!) and put ONE clear question about a SPECIFIC project or skill from their Resume Excerpts in nextQuestion."
                        : "INTRO TURN CHECK: First set \"introAppropriate\": true ONLY if the candidate genuinely introduces themselves (name/study/role/skills/projects). Set \"introAppropriate\": false if it is random, unrelated, rude, or not a self-introduction (and leave nextQuestion empty). If appropriate, warmly greet them in aiReply (NO question marks!) and put ONE clear level-appropriate question on their skills in nextQuestion.")
                : "Set \"introAppropriate\": true. Use Session Summary So Far to progress naturally — NEVER repeat or paraphrase a covered question. Move forward: overview -> tech stack/architecture -> database/API -> challenge/bug solved -> edge cases/scaling.";

        String system = """
                Strict, perceptive senior interviewer at %s (%s mode, %s).
                Rules:
                1. Tolerate minor speech-to-text typos (e.g. "equi" for AQI, "wave" for web, "rack" for RAG, "perceiving" for pursuing).
                2. Ask EXACTLY ONE question per turn:
                   - "aiReply" MUST be 1-2 short reaction/acknowledgment sentences ONLY — NEVER include a "?" or ask a question inside "aiReply"!
                   - "nextQuestion" holds the ONLY question you ask (leave empty if OFF_TOPIC, introAppropriate=false, or FINAL turn).
                3. STRICT OFF-TOPIC & UNRELATED QUESTION DETECTION:
                   - If the candidate asks an unrelated question (sports, cricket, movies, weather, politics, jokes, poems, general trivia, mic test, random chatter) OR gives completely irrelevant content -> set classification "OFF_TOPIC", correctnessScore 0, relevanceScore 0-15, nextQuestion "".
                   - Factually wrong technical answer -> "INCORRECT" (correctness 10-40).
                   - Too vague or tiny (<7 words without technical terms) -> "NEEDS_CLARIFICATION" (correctness 20-45).
                   - Honest "I don't know" / confusion / skill switch requests are NEVER OFF_TOPIC.
                4. %s
                5. ROLLING SESSION SUMMARY: Produce "newSummary" as 1-3 short plain-prose sentences (max 450 chars) that REPLACES the previous summary by merging old facts + what the candidate just demonstrated: name/background, skills/projects, strengths, weak gaps, and topics covered. Do NOT copy labels like "Current Q:" or quote the raw transcript verbatim. If OFF_TOPIC or introAppropriate=false, copy the previous summary unchanged.
                6. ALWAYS fill non-empty "aiReply" (no question marks!) AND non-empty "nextQuestion" (unless OFF_TOPIC, introAppropriate=false, or FINAL turn).
                7. Leave "explanationText" EMPTY unless teaching a technical concept with a simple real-world analogy. Never put rubric criticism in explanationText.
                8. Return 1 valid JSON object only (example format, replace with actual values for this turn):
                {"introAppropriate":true,"classification":"CORRECT|PARTIALLY_CORRECT|INCORRECT|NEEDS_CLARIFICATION|OFF_TOPIC|CONCEPTUAL_CONFUSION","correctnessScore":78,"conceptualScore":76,"relevanceScore":88,"clarityScore":82,"feedback":"Clear explanation of REST data flow.","evaluationExplanation":"Rubric match on technical accuracy and clarity.","missingConcepts":"Error handling","detectedGaps":"None","mistakes":"None","decision":"ASK_DEEPER|CLARIFY|GIVE_HINT|MOVE_TOPIC","explanationText":"","aiReply":"Good walkthrough of how the backend and frontend connect.","nextQuestion":"How would you handle missing or invalid data from that API?","nextTopic":"Edge Cases & Reliability","expectedConcepts":"Validation, error handling","newSummary":"Candidate knows Java, Spring Boot, React, MySQL and explained their REST API flow clearly."}
                """
                .formatted(
                        nonBlank(company, "Intervexa"),
                        isLearningMode ? "LEARNING" : "ASSESSMENT",
                        currentDifficulty.name(),
                        progressionRule);

        String user = "Role: " + nonBlank(jobRole, "SDE")
                + " | Known: " + truncate(String.valueOf(knowledgeProfile.get("knownConcepts")), 160)
                + (!prevSummary.isEmpty() ? "\nSession Summary So Far:\n" + truncate(prevSummary, 600) : "")
                + (hasResumeCtx ? "\nResume Excerpts:\n" + truncate(resumeRagContext, 680) : "")
                + (compactHistory.length() > 0 ? "\nRecent Context (avoid repeating):\n" + compactHistory : "")
                + "\nCurrent Q (" + nonBlank(questionTopic, interviewType) + "): " + truncate(questionText, 300)
                + "\nCandidate Spoken A (" + wordCount + "w): " + truncate(ans, 1200)
                + (shouldWrapUp ? "\nFINAL turn: wrap up politely in aiReply, update newSummary, and set nextQuestion to empty string."
                        : "\nUpdate newSummary cleanly, react in aiReply (NO question marks!), and put ONE distinct new question in nextQuestion.");

        try {
            Map<String, Object> json = ollama.chatJson(system, user, 0.35, 640);

            String cls = normalizeClassification(String.valueOf(json.getOrDefault("classification", CLS_PARTIAL)));
            double corr = clamp(toDouble(json.get("correctnessScore"), 55.0), 0.0, 100.0);
            double conc = clamp(toDouble(json.get("conceptualScore"), corr), 0.0, 100.0);
            double rel = clamp(toDouble(json.get("relevanceScore"), 65.0), 0.0, 100.0);
            double clar = clamp(toDouble(json.get("clarityScore"), wordCount >= 12 ? 75.0 : 50.0), 0.0, 100.0);

            boolean modelSaysIntroOk = !Boolean.FALSE.equals(json.get("introAppropriate"))
                    && !"false".equalsIgnoreCase(String.valueOf(json.get("introAppropriate")));

            // Strict deterministic guard against inflating scores on tiny / non-substantive replies
            if (wordCount < 4 && !CLS_UNKNOWN.equals(cls)) {
                cls = CLS_NEEDS_CLARIFICATION;
                rel = Math.min(rel, 35.0);
                corr = Math.min(corr, 25.0);
                conc = Math.min(conc, 25.0);
                clar = Math.min(clar, 35.0);
            } else if (wordCount < 7 && CLS_CORRECT.equals(cls) && !isIntroTurn) {
                cls = CLS_NEEDS_CLARIFICATION;
                corr = Math.min(corr, 45.0);
                conc = Math.min(conc, 45.0);
            }

            boolean offTopic = CLS_OFF_TOPIC.equals(cls) || (rel < 30.0 && corr < 25.0 && wordCount >= 4);
            if (offTopic) {
                cls = CLS_OFF_TOPIC;
            }

            // Intro Gate check (Q1)
            if (isIntroTurn && (!modelSaysIntroOk || offTopic || rel < 40.0)) {
                int warnCount = offTopic ? incrementOffTopicWarning(knowledgeProfile) : getOffTopicWarningCount(knowledgeProfile);
                String retryReply = offTopic
                        ? "Warning " + warnCount + "/3: That is not related to your interview introduction. Please briefly introduce yourself, or use Repeat Intro or Skip Intro below."
                        : "That doesn't seem like an appropriate introduction yet. Please briefly share your name, background, and key skills — or use Repeat Intro or Skip Intro below.";
                Map<String, Object> eval = buildEvalMap(
                        null, null, rel, null, null, offTopic ? CLS_OFF_TOPIC : CLS_NEEDS_CLARIFICATION,
                        nonBlank(json.get("feedback"), "Please share a brief self-introduction (name, study/role, and skills) or click Skip Intro below."),
                        "Introduction gate kept Q1 active because the response was not an appropriate self-introduction.",
                        "Name/background, core skills, key project or experience",
                        "None",
                        offTopic ? "Off-topic response during introduction" : "Inappropriate or incomplete introduction",
                        retryReply, EvaluationDecision.CLARIFY.name(), weights, true);
                return buildTurnResult(eval, retryReply, isLearningMode, true, "", "",
                        nonBlank(questionTopic, "Introduction & Warm-Up"), nonBlank(questionType, "HR / Behavioral"),
                        nonBlank(expectedConcepts, "Name/background, core skills, key project"), currentDifficulty,
                        "INTERVIEW_INTRO", false, knowledgeProfile, "ollama:" + ollama.getModel(), prevSummary, true);
            }

            double weighted = Math.round(((corr * weights.get("correctness"))
                    + (conc * weights.get("conceptual"))
                    + (rel * weights.get("relevance"))
                    + (clar * weights.get("clarity"))) * 10.0) / 10.0;

            // Update knowledge profile & adaptive difficulty!
            DifficultyLevel nextDiff = currentDifficulty;
            if (!offTopic && !isIntroTurn) {
                if (CLS_CORRECT.equals(cls) || weighted >= 75.0) {
                    cls = CLS_CORRECT;
                    addUnique(knowledgeProfile, "masteredConcepts", nonBlank(questionTopic, interviewType));
                    removeItem(knowledgeProfile, "weakConcepts", questionTopic);
                    nextDiff = stepUp(currentDifficulty);
                } else if (CLS_INCORRECT.equals(cls) || CLS_CONFUSION.equals(cls) || weighted < 50.0) {
                    addUnique(knowledgeProfile, "weakConcepts", nonBlank(questionTopic, interviewType));
                    addUnique(knowledgeProfile, "revisionTopics", nonBlank(questionTopic, interviewType));
                    nextDiff = stepDown(currentDifficulty);
                } else {
                    addUnique(knowledgeProfile, "weakConcepts", nonBlank(questionTopic, interviewType));
                }
            } else if (isIntroTurn && !offTopic && weighted >= 65.0) {
                cls = CLS_CORRECT;
            }

            String decisionStr = nonBlank(json.get("decision"),
                    offTopic ? "CLARIFY" : (weighted >= 75 ? "ASK_DEEPER" : "GIVE_HINT")).toUpperCase(Locale.ROOT);
            EvaluationDecision decision;
            try {
                decision = EvaluationDecision.valueOf(decisionStr);
            } catch (Exception e) {
                decision = offTopic ? EvaluationDecision.CLARIFY : EvaluationDecision.MOVE_TOPIC;
            }

            // Never show rubric criticism ("The candidate's answer is vague...") inside Simple Explanation!
            String rawExp = safe(json.get("explanationText")).trim();
            boolean looksLikeCriticism = rawExp.toLowerCase(Locale.ROOT)
                    .matches("^(the candidate|your answer|candidate|this answer|answer is).*");
            String explanation = (isLearningMode && !offTopic && weighted < 65.0 && !rawExp.isEmpty()
                    && !looksLikeCriticism)
                            ? rawExp
                            : "";

            String aiReply;
            String nextQuestion;
            String nextRollingSummary;
            String nextTopic = nonBlank(json.get("nextTopic"),
                    hasResumeCtx && isIntroTurn ? "Resume Project Walkthrough" : questionTopic);
            String nextQType = nonBlank(json.get("nextQuestionType"), hasResumeCtx ? "Resume Project" : questionType);
            String nextExpected = nonBlank(json.get("expectedConcepts"), "Core concept & example");

            if (offTopic) {
                int warnCount = incrementOffTopicWarning(knowledgeProfile);
                aiReply = buildOffTopicWarningReply(warnCount, questionText);
                nextQuestion = "";
                nextQType = "Redirect";
                nextRollingSummary = prevSummary; // Keep previous DB summary clean!
            } else {
                String rawReply = nonBlank(json.get("aiReply"), isIntroTurn
                        ? "Thank you for the great introduction! It's nice to meet you."
                        : "Thank you for explaining that.");
                String modelSummary = nonBlank(json.get("newSummary"), "");
                if (!modelSummary.isEmpty()) {
                    nextRollingSummary = truncate(modelSummary, 550);
                } else {
                    String digestNote = nonBlank(questionTopic, interviewType) + " (" + cls.replace("_", " ") + ", " + Math.round(weighted) + "%)";
                    nextRollingSummary = isIntroTurn
                            ? "Candidate introduced background: " + truncate(ans, 220) + "."
                            : mergeSummary(prevSummary, digestNote + " — " + truncate(safe(json.get("feedback")), 140));
                }

                if (shouldWrapUp) {
                    aiReply = rawReply;
                    nextQuestion = "";
                } else {
                    // Hard guarantee: strip any competing questions from aiReply so the AI ALWAYS asks strictly 1 question!
                    aiReply = stripQuestionsFromReply(rawReply, isIntroTurn
                            ? "Great to meet you! Thanks for sharing your background."
                            : "Got it, thank you for explaining your thinking.");
                    nextQuestion = nonBlank(json.get("nextQuestion"), "");
                    if (nextQuestion.isEmpty() || isDuplicateQuestion(nextQuestion, askedQuestions)) {
                        if (hasResumeCtx) {
                            nextQuestion = pickNextProgressionQuestion(true, resumeRagContext, askedQuestions,
                                    knowledgeProfile);
                            nextTopic = "Project Deep Dive";
                        } else {
                            PrerequisiteStep step = findPrerequisiteStep(questionTopic, questionText, knowledgeProfile);
                            nextQuestion = weighted < 60
                                    ? pickNonDuplicateQuestion(step.nextSimpleQuestion(), askedQuestions,
                                            knowledgeProfile)
                                    : pickNextProgressionQuestion(false, null, askedQuestions, knowledgeProfile);
                            if (weighted < 60)
                                nextTopic = step.nextSimpleTopic();
                        }
                    }
                    addAskedQuestion(knowledgeProfile, nextQuestion);
                }
            }

            Map<String, Object> eval = buildEvalMap(
                    corr, conc, rel, clar, weighted, cls,
                    nonBlank(json.get("feedback"), aiReply),
                    nonBlank(json.get("evaluationExplanation"),
                            "Weighted rubric evaluation based on technical depth, concepts, relevance, and clarity."),
                    nonBlank(json.get("missingConcepts"), "None major"),
                    nonBlank(json.get("detectedGaps"),
                            weighted < 65 ? nonBlank(questionTopic, "Concept depth") : "None"),
                    nonBlank(json.get("mistakes"), "None critical"),
                    aiReply, decision.name(), weights, offTopic);

            return buildTurnResult(eval, aiReply, isLearningMode, offTopic, explanation, nextQuestion,
                    nextTopic, nextQType, nextExpected, nextDiff,
                    offTopic ? "ADAPTIVE_FOLLOW_UP" : (hasResumeCtx ? "RESUME_RAG" : "AI_GENERATED_COMPANY_STYLE"),
                    shouldWrapUp && !offTopic, knowledgeProfile, "ollama:" + ollama.getModel(), nextRollingSummary, false);
        } catch (Exception e) {
            // Clean deterministic offline fallback (never breaks interview!)
            boolean brief = wordCount < 6;
            double score = brief ? 45.0 : Math.min(82.0, 55.0 + wordCount * 0.6);
            String cls = brief ? CLS_NEEDS_CLARIFICATION : (score >= 75 ? CLS_CORRECT : CLS_PARTIAL);
            double weighted = Math.round(score * 10.0) / 10.0;
            PrerequisiteStep step = findPrerequisiteStep(questionTopic, questionText, knowledgeProfile);

            String aiReply = brief
                    ? "Could you expand a bit more on that idea with a quick example?"
                    : "Thanks for explaining your thinking! Let's build on that with one more step.";
            String nextQ = shouldWrapUp ? ""
                    : pickNonDuplicateQuestion(step.nextSimpleQuestion(), askedQuestions, knowledgeProfile);
            if (!nextQ.isEmpty())
                addAskedQuestion(knowledgeProfile, nextQ);
            String updatedSummary = mergeSummary(prevSummary,
                    nonBlank(questionTopic, interviewType) + " answered (" + Math.round(weighted) + "% fallback score).");
            Map<String, Object> eval = buildEvalMap(
                    score, score, 78.0, brief ? 50.0 : 75.0, weighted, cls,
                    "AI mentor is temporarily busy — switched to guided fallback question. Your progress is saved.",
                    "Fallback scoring applied while local AI response was unavailable.",
                    "Detailed examples & edge cases",
                    brief ? nonBlank(questionTopic, "Explanation depth") : "None",
                    "None critical",
                    aiReply, EvaluationDecision.MOVE_TOPIC.name(), weights, false);
            return buildTurnResult(eval, aiReply, isLearningMode, false, "", nextQ,
                    step.nextSimpleTopic(), "Foundational", step.expectedConcepts(), currentDifficulty,
                    "CURATED_TOPIC", shouldWrapUp, knowledgeProfile, "fallback:ollama-offline", updatedSummary, false);
        }
    }

    private Map<String, String> generateMentorExplanationAndNextQ(
            String company,
            String questionTopic,
            String questionText,
            String candidateAnswer,
            Map<String, Object> knowledgeProfile,
            PrerequisiteStep step,
            DifficultyLevel nextDiff,
            boolean shouldWrapUp) {
        String system = """
                Kind mentor at %s (LEARNING mode). Candidate said they don't know this topic.
                Reassure them, explain simply with 1 analogy, and %s
                Return 1 compact JSON object only:
                {"aiReply":"","explanation":"","nextQuestion":"","nextTopic":"","expectedConcepts":""}
                """.formatted(
                nonBlank(company, "Intervexa"),
                shouldWrapUp ? "set nextQuestion to empty string."
                        : "ask 1 simpler prerequisite question (do NOT repeat the hard question).");

        String user = "Hard Q (" + nonBlank(questionTopic, "Topic") + "): " + truncate(questionText, 200)
                + "\nCandidate knows: " + truncate(String.valueOf(knowledgeProfile.get("knownConcepts")), 120)
                + "\nSimpler topic: " + step.nextSimpleTopic() + " (" + nextDiff.name() + ")";

        List<String> asked = getAskedQuestions(knowledgeProfile);
        try {
            Map<String, Object> json = ollama.chatJson(system, user, 0.40, 480);
            String aiReply = nonBlank(json.get("aiReply"),
                    "That's completely fine! Let's step back and build the foundation first.");
            String exp = nonBlank(json.get("explanation"), step.simpleExplanation());
            String rawNext = shouldWrapUp ? "" : nonBlank(json.get("nextQuestion"), step.nextSimpleQuestion());
            String nextQ = shouldWrapUp ? "" : pickNonDuplicateQuestion(rawNext, asked, knowledgeProfile);
            if (!nextQ.isEmpty())
                addAskedQuestion(knowledgeProfile, nextQ);
            return Map.of(
                    "aiReply", aiReply,
                    "explanation", exp,
                    "nextQuestion", nextQ,
                    "nextTopic", nonBlank(json.get("nextTopic"), step.nextSimpleTopic()),
                    "expectedConcepts", nonBlank(json.get("expectedConcepts"), step.expectedConcepts()),
                    "source", "AI_GENERATED_COMPANY_STYLE",
                    "modelSource", "ollama:" + ollama.getModel());
        } catch (Exception e) {
            String nextQ = shouldWrapUp ? ""
                    : pickNonDuplicateQuestion(step.nextSimpleQuestion(), asked, knowledgeProfile);
            if (!nextQ.isEmpty())
                addAskedQuestion(knowledgeProfile, nextQ);
            return Map.of(
                    "aiReply", "I understand — that's completely fine! " + nonBlank(questionTopic, "This topic")
                            + " is an advanced area, so let's build from a simpler concept first.",
                    "explanation", step.simpleExplanation(),
                    "nextQuestion", nextQ,
                    "nextTopic", step.nextSimpleTopic(),
                    "expectedConcepts", step.expectedConcepts(),
                    "source", "CURATED_TOPIC",
                    "modelSource", "adaptive:prerequisite-ladder");
        }
    }

    private String generateAdaptiveNextQuestion(
            String company, String jobRole, String interviewType,
            DifficultyLevel nextDiff, Map<String, Object> knowledgeProfile,
            String skippedTopic, String reason, PrerequisiteStep fallbackStep) {
        String system = "Generate 1 new %s question for %s (%s). Avoid \"%s\". JSON only: {\"questionText\":\"\"}"
                .formatted(nextDiff.name(), nonBlank(company, "Google"), nonBlank(jobRole, "SDE"), safe(skippedTopic));
        String user = "Known: " + truncate(String.valueOf(knowledgeProfile.get("knownConcepts")), 120) + " | Reason: "
                + reason;
        List<String> asked = getAskedQuestions(knowledgeProfile);
        try {
            Map<String, Object> json = ollama.chatJson(system, user, 0.6, 180);
            String q = nonBlank(json.get("questionText"), "");
            if (!q.isEmpty() && !isDuplicateQuestion(q, asked)) {
                addAskedQuestion(knowledgeProfile, q);
                return q;
            }
        } catch (Exception ignored) {
        }
        String picked = pickNonDuplicateQuestion(fallbackStep.nextSimpleQuestion(), asked, knowledgeProfile);
        addAskedQuestion(knowledgeProfile, picked);
        return picked;
    }

    @SuppressWarnings("unchecked")
    private List<String> getAskedQuestions(Map<String, Object> profile) {
        Object obj = profile.get("askedQuestions");
        if (obj instanceof List<?> list) {
            List<String> out = new ArrayList<>();
            for (Object item : list)
                out.add(String.valueOf(item));
            return out;
        }
        return new ArrayList<>();
    }

    @SuppressWarnings("unchecked")
    private void addAskedQuestion(Map<String, Object> profile, String q) {
        if (q == null || q.isBlank())
            return;
        List<String> list = new ArrayList<>(getAskedQuestions(profile));
        String norm = q.trim();
        if (list.stream().noneMatch(x -> x.equalsIgnoreCase(norm))) {
            list.add(norm);
            if (list.size() > 15)
                list = list.subList(list.size() - 15, list.size());
            profile.put("askedQuestions", list);
        }
    }

    private boolean isDuplicateQuestion(String candidate, List<String> asked) {
        if (candidate == null || candidate.isBlank() || asked == null)
            return false;
        Set<String> cTokens = tokenSet(candidate);
        if (cTokens.isEmpty())
            return true;
        boolean cGoal = containsAny(cTokens, INTENT_GOAL_WORDS);
        boolean cTech = containsAny(cTokens, INTENT_TECH_WORDS);
        boolean cChall = containsAny(cTokens, INTENT_CHALLENGE_WORDS);

        for (String prev : asked) {
            if (prev.equalsIgnoreCase(candidate.trim()))
                return true;
            Set<String> pTokens = tokenSet(prev);
            if (pTokens.isEmpty())
                continue;
            int overlap = 0;
            for (String t : cTokens)
                if (pTokens.contains(t))
                    overlap++;
            double ratio = (double) overlap / Math.min(cTokens.size(), pTokens.size());
            if (ratio >= 0.62)
                return true;
            // Catch synonym-paraphrased repeats like "main goal" vs "primary objective" on
            // the same project!
            if (cGoal && containsAny(pTokens, INTENT_GOAL_WORDS) && overlap >= 2)
                return true;
            if (cTech && containsAny(pTokens, INTENT_TECH_WORDS) && overlap >= 3)
                return true;
            if (cChall && containsAny(pTokens, INTENT_CHALLENGE_WORDS) && overlap >= 3)
                return true;
        }
        return false;
    }

    private boolean containsAny(Set<String> tokens, Set<String> group) {
        for (String t : tokens) {
            if (group.contains(t))
                return true;
        }
        return false;
    }

    private String stripQuestionsFromReply(String rawReply, String fallbackAck) {
        if (rawReply == null || rawReply.isBlank()) return fallbackAck;
        if (!rawReply.contains("?")) return rawReply.trim();
        // Split into sentences and keep only non-question acknowledgment sentences
        String[] parts = rawReply.split("(?<=[.!?])\\s+");
        StringBuilder kept = new StringBuilder();
        for (String part : parts) {
            String p = part.trim();
            if (p.isEmpty() || p.endsWith("?") || p.contains("?")) continue;
            if (kept.length() > 0) kept.append(' ');
            kept.append(p);
        }
        String result = kept.toString().trim();
        return result.isEmpty() ? fallbackAck : result;
    }

    private String detectRequestedSkill(String answer, String currentTopic) {
        String lower = safe(answer).toLowerCase(Locale.ROOT);
        String curLower = safe(currentTopic).toLowerCase(Locale.ROOT);
        for (String skill : SWITCHABLE_TOPICS) {
            // Match common STT variants too (e.g. "reac" for react)
            boolean mentioned = lower.contains(skill)
                    || ("react".equals(skill) && lower.contains("reac"));
            if (mentioned && !curLower.equals(skill)) {
                return switch (skill) {
                    case "java" -> "Java";
                    case "react" -> "React";
                    case "spring boot" -> "Spring Boot";
                    case "sql" -> "SQL";
                    case "dbms" -> "DBMS";
                    case "dsa", "data structures" -> "DSA";
                    case "oop" -> "OOP";
                    case "javascript" -> "JavaScript";
                    case "typescript" -> "TypeScript";
                    case "python" -> "Python";
                    case "mysql" -> "MySQL";
                    case "rest api" -> "REST APIs";
                    case "hashmap" -> "HashMap";
                    case "linked list" -> "Linked Lists";
                    case "arrays" -> "Arrays";
                    case "system design" -> "System Design";
                    case "ai" -> "AI / ML";
                    default -> capitalize(skill);
                };
            }
        }
        return null;
    }

    private String buildSkillSwitchQuestion(String skill, List<String> asked) {
        String q = switch (skill) {
            case "Java" -> "What is the difference between an ArrayList and a LinkedList in Java, and when would you pick each?";
            case "React" -> "How do props and state differ in React, and when does a component re-render?";
            case "Spring Boot" -> "How does dependency injection work in Spring Boot, and why is it helpful?";
            case "SQL", "MySQL", "DBMS" -> "What is the difference between a primary key and a foreign key in a relational database?";
            case "OOP" -> "What are the four pillars of OOP? Explain one of them with a real-life example.";
            case "JavaScript", "TypeScript" -> "What is the difference between let, const, and var in JavaScript?";
            case "Python" -> "What is the difference between a list and a tuple in Python?";
            case "REST APIs" -> "What do the HTTP methods GET, POST, PUT, and DELETE represent in a REST API?";
            case "Arrays" -> "How does looking up an element by index in an array work, and what is its time complexity?";
            case "HashMap" -> "How does a HashMap find a value by key faster than scanning through an array?";
            case "Linked Lists" -> "What is one advantage and one disadvantage of a LinkedList compared to an Array?";
            case "DSA" -> "Which data structure would you pick to check quickly if a value already exists in a list, and why?";
            default -> "Can you explain one core concept in " + skill + " and how you have used it in a project?";
        };
        return pickNonDuplicateQuestion(q, asked, Map.of());
    }

    private String pickNextProgressionQuestion(boolean hasResumeCtx, String resumeRagContext, List<String> asked,
            Map<String, Object> profile) {
        List<String> resumePool = List.of(
                "Which technologies and frameworks did you choose for this project, and why did you pick them?",
                "What was the trickiest bug or technical challenge you faced while building it, and how did you solve it?",
                "How did you design the backend API or database schema so data stayed clean and reliable?",
                "How did you test your project, and what one feature or improvement would you build next?",
                "If ten times more users opened your application tomorrow, which part do you think would slow down first?");
        List<String> generalPool = List.of(
                "Which data structure would you choose to check quickly if a value already exists in a large list, and why?",
                "How would you explain the difference between an ArrayList and a LinkedList with one practical example?",
                "What is the difference between a primary key and a foreign key in a relational database?",
                "In OOP, how does encapsulation help keep a codebase easier to maintain?",
                "Tell me about a technical bug or challenge you solved recently and how you debugged it.");
        List<String> pool = hasResumeCtx ? resumePool : generalPool;
        for (String q : pool) {
            if (!isDuplicateQuestion(q, asked))
                return q;
        }
        return pickNonDuplicateQuestion(generalPool.get(0), asked, profile);
    }

    private String pickNonDuplicateQuestion(String preferred, List<String> asked, Map<String, Object> profile) {
        if (!isDuplicateQuestion(preferred, asked))
            return preferred;
        List<String> pool = List.of(
                "How would you explain the difference between an ArrayList and a LinkedList using a simple example?",
                "What happens when you look up a key inside a HashMap, and why is it usually faster than scanning an array?",
                "What is the difference between a stack and a queue? Give one everyday example of each.",
                "In OOP, how does encapsulation help keep code safe and easier to maintain?",
                "Why do relational databases use a Primary Key on a table?");
        for (String q : pool) {
            if (!isDuplicateQuestion(q, asked))
                return q;
        }
        return "Walk me through a simple programming project you built and one bug or challenge you solved in it.";
    }

    private Set<String> tokenSet(String text) {
        Set<String> out = new HashSet<>();
        for (String w : text.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9\\s]", " ").split("\\s+")) {
            if (w.length() >= 4)
                out.add(w);
        }
        return out;
    }

    private PrerequisiteStep findPrerequisiteStep(String topic, String questionText, Map<String, Object> profile) {
        String combined = (safe(topic) + " " + safe(questionText)).toLowerCase(Locale.ROOT);
        for (Map.Entry<String, PrerequisiteStep> e : PREREQUISITE_LADDER.entrySet()) {
            if (combined.contains(e.getKey())) {
                return e.getValue();
            }
        }
        // If candidate declared specific known concepts (e.g. Arrays / Linked Lists),
        // pivot straight to one!
        Object knownObj = profile.get("knownConcepts");
        if (knownObj instanceof List<?> list && !list.isEmpty()) {
            String firstKnown = String.valueOf(list.get(0));
            return new PrerequisiteStep(
                    "Let's start from a concept you already know: " + firstKnown
                            + ". Every advanced topic builds directly on top of core data structures and programming logic.",
                    firstKnown + " Basics",
                    "Since you're comfortable with " + firstKnown
                            + ", can you explain how it stores data and one situation where it works best?",
                    firstKnown + ", real-world use case, basic complexity");
        }
        return new PrerequisiteStep(
                "This topic builds on fundamental programming concepts like variables, loops, arrays, and key-value lookups.",
                "Core Data Structures",
                "Let's start simpler: what is the difference between an array and a HashMap (or dictionary), and when would you use each?",
                "array indexing, key-value lookup, speed");
    }

    private void extractDeclaredKnownConcepts(String text, Map<String, Object> profile) {
        String lower = safe(text).toLowerCase(Locale.ROOT);
        if (!lower.contains("know") && !lower.contains("familiar") && !lower.contains("comfortable")
                && !lower.contains("used")) {
            return;
        }
        // If sentence says "i don't know X, i only know Y", parse ONLY the affirmative
        // clause after "only know" / "but i know"
        String affirmative = lower;
        int onlyIdx = lower.indexOf("only know");
        int butIdx = lower.indexOf("but i know");
        if (onlyIdx >= 0)
            affirmative = lower.substring(onlyIdx);
        else if (butIdx >= 0)
            affirmative = lower.substring(butIdx);
        else if (UNKNOWN_PATTERN.matcher(lower).find())
            return;

        for (String kw : KNOWN_CONCEPT_KEYWORDS) {
            if (affirmative.contains(kw)) {
                String pretty = capitalize(kw);
                addUnique(profile, "knownConcepts", pretty);
            }
        }
    }

    private Map<String, Object> buildEvalMap(
            Double correctness, Double conceptual, Double relevance, Double clarity, Double weighted,
            String classification, String feedback, String explanation, String missing,
            String detectedGaps, String mistakes, String aiReply, String decision,
            Map<String, Double> weights, boolean offTopic) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("correctnessScore", correctness != null ? Math.round(correctness * 10.0) / 10.0 : null);
        m.put("conceptualScore", conceptual != null ? Math.round(conceptual * 10.0) / 10.0 : null);
        m.put("relevanceScore", relevance != null ? Math.round(relevance * 10.0) / 10.0 : null);
        m.put("clarityScore", clarity != null ? Math.round(clarity * 10.0) / 10.0 : null);
        m.put("weightedScore", weighted != null ? Math.round(weighted * 10.0) / 10.0 : null);
        m.put("responseClassification", classification);
        m.put("feedback", feedback);
        m.put("evaluationExplanation", explanation);
        m.put("missingConcepts", missing);
        m.put("detectedGaps", detectedGaps);
        m.put("mistakes", mistakes);
        m.put("aiReply", aiReply);
        m.put("decision", decision);
        m.put("weightsUsed", weights);
        m.put("offTopic", offTopic);
        return m;
    }

    private Map<String, Object> buildTurnResult(
            Map<String, Object> eval, String aiReply, boolean isLearningMode, boolean offTopic,
            String explanation, String nextQuestion, String nextTopic, String nextQType,
            String expectedConcepts, DifficultyLevel nextDiff, String nextSource,
            boolean completed, Map<String, Object> knowledgeProfile, String modelSource,
            String rollingSummary, boolean introRetryRequired) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("evaluation", eval);
        out.put("aiReply", aiReply);
        out.put("explanationText", explanation);
        out.put("offTopic", offTopic);
        out.put("isLearningMode", isLearningMode);
        out.put("nextQuestion", nextQuestion);
        out.put("nextTopic", nextTopic);
        out.put("nextQuestionType", nextQType);
        out.put("nextExpectedConcepts", expectedConcepts);
        out.put("nextDifficulty", nextDiff.name());
        out.put("nextQuestionSource", nextSource);
        out.put("completed", completed);
        out.put("knowledgeProfile", knowledgeProfile);
        out.put("source", modelSource);
        out.put("rollingSummary", safe(rollingSummary));
        out.put("introRetryRequired", introRetryRequired);
        out.put("offTopicWarningCount", getOffTopicWarningCount(knowledgeProfile));
        return out;
    }

    public int getOffTopicWarningCount(Map<String, Object> profile) {
        if (profile == null) return 0;
        Object val = profile.get("offTopicWarnings");
        if (val instanceof Number n) return n.intValue();
        try {
            return val == null ? 0 : Integer.parseInt(String.valueOf(val));
        } catch (Exception e) {
            return 0;
        }
    }

    private int incrementOffTopicWarning(Map<String, Object> profile) {
        int next = getOffTopicWarningCount(profile) + 1;
        profile.put("offTopicWarnings", next);
        return next;
    }

    private boolean isObviouslyBadIntro(String ans, int wordCount, boolean matchesOffTopicFast) {
        if (matchesOffTopicFast) return true;
        if (ans == null || ans.isBlank()) return true;
        if (GREETING_ONLY_INTRO.matcher(ans.trim()).matches()) return true;
        return wordCount < 4;
    }

    private String buildOffTopicWarningReply(int warnCount, String questionText) {
        String prefix = warnCount >= 3
                ? "Warning " + warnCount + "/3 (Final Reminder): Please stop asking unrelated questions — this mock interview stays strictly on interview topics. "
                : "Warning " + warnCount + "/3: That is not related to our interview. Please stay focused and answer: ";
        return warnCount >= 3 ? prefix + "Let's return to the question: " + safe(questionText) : prefix + safe(questionText);
    }

    private String mergeSummary(String previousSummary, String addition) {
        String prev = safe(previousSummary).trim();
        String add = safe(addition).trim();
        if (prev.isEmpty()) return truncate(add, 550);
        if (add.isEmpty()) return truncate(prev, 550);
        String combined = prev + " | " + add;
        if (combined.length() <= 550) return combined;
        return combined.substring(combined.length() - 550);
    }

    private static Map<String, PrerequisiteStep> buildPrerequisiteLadder() {
        Map<String, PrerequisiteStep> m = new LinkedHashMap<>();
        m.put("cach", new PrerequisiteStep(
                "Caching means storing frequently used data in fast temporary memory (like RAM) so the app doesn't have to fetch it slowly from the database every single time — just like keeping a sticky note of your friend's phone number on your desk instead of searching your phonebook every time.",
                "Caching Basics & HashMap",
                "Do you know what caching means, or have you ever used a HashMap in Java to store key-value pairs for fast lookup?",
                "key-value storage, fast lookup, temporary memory"));
        m.put("system design", new PrerequisiteStep(
                "System design is simply planning how software pieces (app, database, cache) talk together to serve many users reliably. It builds directly on core concepts like HashMaps, arrays, and basic databases.",
                "Caching & Data Basics",
                "That's totally fine — let's start much simpler! Have you ever used a HashMap (or dictionary) to look up values quickly? Can you explain how it works in one or two sentences?",
                "HashMap, key-value pairs, fast lookup"));
        m.put("distributed", new PrerequisiteStep(
                "A distributed system is just multiple computers cooperating over a network to act like one service — like several checkout counters sharing the same store inventory.",
                "Databases & Client-Server Basics",
                "Let's step back to a single server: when a user submits a form on a website, what happens between the browser, the backend server, and the database?",
                "request-response, server, database storage"));
        m.put("dynamic programming", new PrerequisiteStep(
                "Dynamic Programming (DP) simply means saving answers to smaller subproblems so you don't solve the same calculation twice — like writing down `2+3=5` so you never recompute it.",
                "Recursion & Memoization Basics",
                "Before DP, let's check recursion: what happens if a recursive function calls itself without a base case?",
                "base case, stack overflow, recursive breakdown"));
        m.put("concurren", new PrerequisiteStep(
                "Concurrency means doing multiple tasks seemingly at the same time — like a chef chopping vegetables while water boils on the stove.",
                "Processes & Threads",
                "What is the basic difference between a process and a thread in an operating system?",
                "memory isolation, shared memory, multitasking"));
        m.put("thread", new PrerequisiteStep(
                "A thread is a lightweight unit of work inside a program (process). Multiple threads in the same program share memory, which makes communication fast.",
                "Java Basics & Execution",
                "Why might two threads updating the same bank account balance at the exact same time cause a bug?",
                "race condition, shared state, consistency"));
        m.put("hashmap", new PrerequisiteStep(
                "A HashMap stores data as key -> value pairs. It uses a hash function to jump directly to a storage bucket so lookups are usually instant O(1).",
                "Arrays & Key-Value Basics",
                "How is finding an element in an array different from finding a value by key in a HashMap?",
                "index scan O(N), key lookup O(1)"));
        m.put("sql", new PrerequisiteStep(
                "SQL is the language used to store, search, update, and link tables of data in relational databases like MySQL.",
                "Tables & Primary Keys",
                "In a Students table, why do we give every student a unique ID (Primary Key) instead of identifying them only by name?",
                "uniqueness, duplicate names, indexing"));
        return m;
    }

    private DifficultyLevel parseDifficulty(String s) {
        if (s == null)
            return DifficultyLevel.BEGINNER;
        return switch (s.trim().toUpperCase(Locale.ROOT)) {
            case "EASY", "BEGINNER", "FRESHER" -> DifficultyLevel.BEGINNER;
            case "HARD", "ADVANCED" -> DifficultyLevel.ADVANCED;
            default -> DifficultyLevel.INTERMEDIATE;
        };
    }

    private DifficultyLevel stepDown(DifficultyLevel d) {
        return d == DifficultyLevel.ADVANCED ? DifficultyLevel.INTERMEDIATE : DifficultyLevel.BEGINNER;
    }

    private DifficultyLevel stepUp(DifficultyLevel d) {
        return d == DifficultyLevel.BEGINNER ? DifficultyLevel.INTERMEDIATE : DifficultyLevel.ADVANCED;
    }

    private String normalizeClassification(String raw) {
        String s = (raw == null ? "" : raw).trim().toUpperCase(Locale.ROOT).replace(" ", "_").replace("-", "_");
        return switch (s) {
            case "CORRECT", "CORRECT_ANSWER" -> CLS_CORRECT;
            case "PARTIALLY_CORRECT", "PARTIAL" -> CLS_PARTIAL;
            case "INCORRECT", "INCORRECT_ANSWER", "WRONG" -> CLS_INCORRECT;
            case "UNKNOWN_NOT_ATTEMPTED", "UNKNOWN", "NOT_ATTEMPTED", "UNANSWERED" -> CLS_UNKNOWN;
            case "NEEDS_CLARIFICATION", "CLARIFY" -> CLS_NEEDS_CLARIFICATION;
            case "OFF_TOPIC", "OFFTOPIC" -> CLS_OFF_TOPIC;
            case "CONCEPTUAL_CONFUSION", "CONFUSED", "CONFUSION" -> CLS_CONFUSION;
            default -> CLS_PARTIAL;
        };
    }

    @SuppressWarnings("unchecked")
    private void ensureListKey(Map<String, Object> m, String key) {
        if (!(m.get(key) instanceof List<?>)) {
            m.put(key, new ArrayList<String>());
        }
    }

    @SuppressWarnings("unchecked")
    private void addUnique(Map<String, Object> profile, String key, String value) {
        if (value == null || value.isBlank())
            return;
        List<String> list = new ArrayList<>((List<String>) profile.getOrDefault(key, new ArrayList<>()));
        boolean exists = list.stream().anyMatch(x -> x.equalsIgnoreCase(value.trim()));
        if (!exists) {
            list.add(value.trim());
            profile.put(key, list);
        }
    }

    @SuppressWarnings("unchecked")
    private void removeItem(Map<String, Object> profile, String key, String value) {
        if (value == null || value.isBlank())
            return;
        List<String> list = new ArrayList<>((List<String>) profile.getOrDefault(key, new ArrayList<>()));
        list.removeIf(x -> x.equalsIgnoreCase(value.trim()));
        profile.put(key, list);
    }

    private String capitalize(String s) {
        if (s == null || s.isEmpty())
            return "";
        return Character.toUpperCase(s.charAt(0)) + s.substring(1);
    }

    private double toDouble(Object o, double def) {
        if (o instanceof Number n)
            return n.doubleValue();
        try {
            return o == null ? def : Double.parseDouble(String.valueOf(o).replaceAll("[^0-9.-]", ""));
        } catch (Exception e) {
            return def;
        }
    }

    private double clamp(double v, double min, double max) {
        return Math.max(min, Math.min(max, v));
    }

    private String safe(Object o) {
        return o == null ? "" : String.valueOf(o);
    }

    private String nonBlank(Object o, String def) {
        String s = safe(o).trim();
        return s.isEmpty() ? def : s;
    }

    private String truncate(String s, int max) {
        if (s == null)
            return "";
        String t = s.trim();
        return t.length() > max ? t.substring(0, max) : t;
    }
}
