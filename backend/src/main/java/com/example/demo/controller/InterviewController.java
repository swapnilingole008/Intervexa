package com.example.demo.controller;

import java.nio.file.*;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.example.demo.Entity.*;
import com.example.demo.Entity.enums.*;
import com.example.demo.repository.*;
import com.example.demo.security.CryptoService;
import com.example.demo.service.AdaptiveInterviewService;
import com.example.demo.service.AiService;
import com.example.demo.service.AuthUserHelper;
import com.example.demo.service.CodingService;
import com.example.demo.service.CompanyPrepService;
import com.example.demo.service.ResumeParserService;
import com.example.demo.service.ResumeRagService;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

@RestController
@RequestMapping("/api")
public class InterviewController {

    private final AuthUserHelper authUserHelper;
    private final CompanyRepository companyRepository;
    private final ResumeRepository resumeRepository;
    private final ResumeAnalysisRepository resumeAnalysisRepository;
    private final InterviewSessionRepository interviewSessionRepository;
    private final InterviewQuestionRepository interviewQuestionRepository;
    private final InterviewAnswerRepository interviewAnswerRepository;
    private final AnswerEvaluationRepository answerEvaluationRepository;
    private final InterviewReportRepository interviewReportRepository;
    private final ResumeParserService resumeParserService;
    private final ResumeRagService resumeRagService;
    private final AiService aiService;
    private final AdaptiveInterviewService adaptiveService;
    private final CompanyPrepService companyPrepService;
    private final CodingService codingService;
    private final CryptoService cryptoService;
    private final ObjectMapper objectMapper;

    @Value("${app.upload.dir:./uploads/resumes}")
    private String uploadDir;

    public InterviewController(
            AuthUserHelper authUserHelper,
            CompanyRepository companyRepository,
            ResumeRepository resumeRepository,
            ResumeAnalysisRepository resumeAnalysisRepository,
            InterviewSessionRepository interviewSessionRepository,
            InterviewQuestionRepository interviewQuestionRepository,
            InterviewAnswerRepository interviewAnswerRepository,
            AnswerEvaluationRepository answerEvaluationRepository,
            InterviewReportRepository interviewReportRepository,
            ResumeParserService resumeParserService,
            ResumeRagService resumeRagService,
            AiService aiService,
            AdaptiveInterviewService adaptiveService,
            CompanyPrepService companyPrepService,
            CodingService codingService,
            CryptoService cryptoService,
            ObjectMapper objectMapper
    ) {
        this.authUserHelper = authUserHelper;
        this.companyRepository = companyRepository;
        this.resumeRepository = resumeRepository;
        this.resumeAnalysisRepository = resumeAnalysisRepository;
        this.interviewSessionRepository = interviewSessionRepository;
        this.interviewQuestionRepository = interviewQuestionRepository;
        this.interviewAnswerRepository = interviewAnswerRepository;
        this.answerEvaluationRepository = answerEvaluationRepository;
        this.interviewReportRepository = interviewReportRepository;
        this.resumeParserService = resumeParserService;
        this.resumeRagService = resumeRagService;
        this.aiService = aiService;
        this.adaptiveService = adaptiveService;
        this.companyPrepService = companyPrepService;
        this.codingService = codingService;
        this.cryptoService = cryptoService;
        this.objectMapper = objectMapper;
    }

    @GetMapping("/companies")
    public List<Map<String, Object>> getCompanies() {
        return companyRepository.findAll().stream()
                .map(c -> Map.<String, Object>of(
                        "id", c.getId(),
                        "name", c.getName(),
                        "color", c.getDescription() != null ? c.getDescription() : "#3b6bff",
                        "location", c.getLocation() != null ? c.getLocation() : ""
                ))
                .toList();
    }

    @GetMapping("/companies/{companyName}/prep")
    public Map<String, Object> getCompanyPrep(@PathVariable String companyName) {
        return companyPrepService.getCompanyPrepMeta(companyName);
    }

    @PostMapping("/resume")
    @Transactional
    public Map<String, Object> uploadResume(@RequestParam("file") MultipartFile file) {
        User user = authUserHelper.requireCurrentUser();
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Resume file is required");
        }
        try {
            byte[] bytes = file.getBytes();
            String originalName = Objects.requireNonNullElse(file.getOriginalFilename(), "resume.pdf");
            resumeParserService.validateResumeFile(originalName, bytes);

            String fileHash = cryptoService.sha256Hex(bytes);
            String extractedText = resumeParserService.extractText(originalName, bytes);

            Path dirPath = Paths.get(uploadDir).toAbsolutePath().normalize();
            Files.createDirectories(dirPath);
            String safeName = user.getId() + "_" + System.currentTimeMillis() + "_"
                    + originalName.replaceAll("[^a-zA-Z0-9._-]", "_");
            Path target = dirPath.resolve(safeName);
            Files.write(target, bytes);

            Map<String, Object> ml = aiService.analyzeResume(originalName, extractedText);
            String parsedJson = objectMapper.writeValueAsString(ml);

            Resume resume = Resume.builder()
                    .user(user)
                    .fileName(originalName)
                    .filePath(target.toString())
                    .fileHash(fileHash)
                    .extractedText(extractedText)
                    .parsedJson(parsedJson)
                    .status(ResumeStatus.ANALYZED)
                    .build();
            resume = resumeRepository.save(resume);

            ResumeAnalysis analysis = ResumeAnalysis.builder()
                    .resume(resume)
                    .score(toDouble(ml.get("score"), 78.0))
                    .extractedSkills(String.valueOf(ml.getOrDefault("extractedSkills", "")))
                    .missingSkills(String.valueOf(ml.getOrDefault("missingSkills", "")))
                    .suggestions(String.valueOf(ml.getOrDefault("suggestions", "")))
                    .build();
            resumeAnalysisRepository.save(analysis);

            return Map.of(
                    "resumeId", resume.getId(),
                    "fileName", resume.getFileName(),
                    "fileHash", fileHash,
                    "extractedChars", extractedText.length(),
                    "analysis", ml
            );
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store and analyze resume: " + e.getMessage());
        }
    }

    @PostMapping("/interviews/start")
    @Transactional
    public Map<String, Object> startInterview(@RequestBody Map<String, Object> body) {
        User user = authUserHelper.requireCurrentUser();
        String type = strOrDefault(body.get("type"), "Technical");
        String experience = strOrDefault(body.get("experience"), "Fresher");
        String company = strOrDefault(body.get("company"), "Google");
        String jobRole = strOrDefault(body.get("jobRole"), experience.equalsIgnoreCase("Experienced") ? "Software Engineer II" : "Software Engineer (Entry Level)");
        String sessionMode = strOrDefault(body.get("sessionMode"), "LEARNING").toUpperCase(Locale.ROOT);
        if (!"ASSESSMENT".equals(sessionMode)) sessionMode = "LEARNING";
        String technologies = strOrDefault(body.get("technologies"), "");

        String diffLabel = strOrDefault(body.get("difficulty"), "Easy");
        String diffStr = diffLabel.toUpperCase(Locale.ROOT);
        DifficultyLevel diff = switch (diffStr) {
            case "EASY", "BEGINNER" -> DifficultyLevel.BEGINNER;
            case "HARD", "ADVANCED" -> DifficultyLevel.ADVANCED;
            default -> DifficultyLevel.INTERMEDIATE;
        };

        String modeStr = strOrDefault(body.get("mode"), "VOICE").toUpperCase(Locale.ROOT);
        InterviewMode mode = "TEXT".equals(modeStr) ? InterviewMode.TEXT : InterviewMode.VOICE;

        Resume resume = null;
        if (body.get("resumeId") instanceof Number num) {
            resume = resumeRepository.findById(num.longValue())
                    .filter(r -> r.getUser().getId().equals(user.getId()))
                    .orElse(null);
        }

        boolean hasResume = resume != null;
        if (hasResume) {
            type = "Resume-Based";
            List<String> parsedSkills = resumeRagService.extractSkillsList(resume);
            if (!parsedSkills.isEmpty()) {
                technologies = String.join(", ", parsedSkills.stream().limit(10).toList());
            }
        }

        // Cross-session memory propagation ONLY when no resume is uploaded!
        // When a resume is uploaded, interview questions MUST be grounded strictly in that resume.
        String previousSessionContext = null;
        String continuedFromTopic = null;
        if (!hasResume) {
            for (InterviewSession ps : interviewSessionRepository.findByUserIdOrderByStartedAtDesc(user.getId())) {
                Optional<InterviewReport> prOpt = interviewReportRepository.findBySessionId(ps.getId());
                if (prOpt.isPresent()) {
                    InterviewReport pr = prOpt.get();
                    continuedFromTopic = ps.getTopic();
                    previousSessionContext = "Previous: " + ps.getTopic() + " (" + Math.round(toDouble(pr.getOverallScore(), 0.0)) + "%)"
                            + " | Weak areas: " + Objects.requireNonNullElse(pr.getWeaknesses(), "")
                            + " | Gaps: " + Objects.requireNonNullElse(pr.getKnowledgeGapsJson(), "");
                    break;
                }
            }
        }

        Map<String, Object> knowledgeProfile = adaptiveService.createInitialKnowledgeProfile(
                technologies, hasResume ? resume.getParsedJson() : null
        );

        // Q1 always opens like a real human interviewer (time-aware greeting + self-introduction).
        // Q2+ seamlessly transitions into the uploaded resume projects (via ResumeRagService) or company skills.
        Map<String, String> opener = adaptiveService.buildWarmGreetingOpener(
                user.getName(), company, jobRole, type, hasResume, hasResume ? resume.getFileName() : null
        );

        InterviewSession session = new InterviewSession();
        session.setUser(user);
        session.setResume(resume);
        session.setCompany(company);
        session.setJobRole(jobRole);
        session.setSessionMode(sessionMode);
        session.setInterviewType(type);
        session.setExperienceLevel(experience);
        session.setTechnologies(technologies);
        session.setTopic(company + " " + type + " Interview");
        session.setDifficulty(diff);
        session.setCurrentDifficulty(diff);
        session.setKnowledgeProfileJson(adaptiveService.writeJson(knowledgeProfile));
        session.setRollingSummary("Interview started for " + company + " (" + jobRole + "). Waiting for candidate introduction.");
        session.setMode(mode);
        session.setDurationMinutes(45);
        session.setTotalQuestions(1);
        session.setStatus(SessionStatus.IN_PROGRESS);
        session.setStartedAt(LocalDateTime.now());
        session = interviewSessionRepository.save(session);

        InterviewQuestion q = new InterviewQuestion();
        q.setSession(session);
        q.setQuestionNumber(1);
        q.setQuestionText(opener.get("questionText"));
        q.setTopic(opener.getOrDefault("topic", type));
        q.setQuestionType(opener.getOrDefault("questionType", type));
        q.setQuestionSource(opener.getOrDefault("questionSource", "AI_GENERATED_COMPANY_STYLE"));
        q.setExpectedConcepts(opener.getOrDefault("expectedConcepts", ""));
        q.setHintText(opener.getOrDefault("hintText", ""));
        q.setDifficulty(diff);
        q = interviewQuestionRepository.save(q);

        Map<String, Object> res = buildSessionDto(session, List.of(toQuestionDto(q, null)), knowledgeProfile, null);
        res.put("aiOnline", aiService.isAiOnline());
        res.put("aiModel", aiService.activeModelLabel());
        res.put("companyPrep", companyPrepService.getCompanyPrepMeta(company));
        if (continuedFromTopic != null) {
            res.put("continuedFromSession", continuedFromTopic);
        }
        if (hasResume) {
            res.put("resumeFileName", resume.getFileName());
            res.put("resumeTailored", true);
        }
        return res;
    }

    @GetMapping("/interviews/{sessionId}")
    public Map<String, Object> getSession(@PathVariable Long sessionId) {
        User user = authUserHelper.requireCurrentUser();
        InterviewSession session = requireOwnedSession(sessionId, user);

        List<InterviewQuestion> qs = interviewQuestionRepository.findBySessionIdOrderByQuestionNumberAsc(sessionId);
        List<Map<String, Object>> qDtos = new ArrayList<>();
        for (InterviewQuestion q : qs) {
            List<InterviewAnswer> answers = interviewAnswerRepository.findByQuestionId(q.getId());
            Map<String, Object> latestEval = null;
            if (!answers.isEmpty()) {
                InterviewAnswer latest = answers.get(answers.size() - 1);
                latestEval = answerEvaluationRepository.findByAnswer_Id(latest.getId())
                        .map(ev -> toEvalDto(ev, latest.getTranscript()))
                        .orElse(null);
            }
            qDtos.add(toQuestionDto(q, latestEval));
        }

        Map<String, Object> profile = adaptiveService.parseKnowledgeProfile(session.getKnowledgeProfileJson());
        Map<String, Object> reportDto = interviewReportRepository.findBySessionId(sessionId)
                .map(this::toReportDto).orElse(null);

        Map<String, Object> res = buildSessionDto(session, qDtos, profile, reportDto);
        res.put("aiModel", aiService.activeModelLabel());
        res.put("companyPrep", companyPrepService.getCompanyPrepMeta(session.getCompany()));
        if (session.getResume() != null) {
            res.put("resumeFileName", session.getResume().getFileName());
            res.put("resumeTailored", true);
        }
        return res;
    }

    @PostMapping("/interviews/{sessionId}/chat")
    @Transactional
    public Map<String, Object> liveChatTurn(@PathVariable Long sessionId, @RequestBody Map<String, Object> body) {
        User user = authUserHelper.requireCurrentUser();
        InterviewSession session = requireOwnedSession(sessionId, user);

        boolean skipIntro = Boolean.TRUE.equals(body.get("skipIntro"));
        String transcript = strOrDefault(body.get("transcript"), "").trim();
        if (!skipIntro && transcript.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Answer cannot be empty");
        }
        String answerMode = strOrDefault(body.get("answerMode"), "TEXT").toUpperCase(Locale.ROOT);
        int durationSec = body.get("durationSeconds") instanceof Number d ? d.intValue() : 30;
        int maxTurns = body.get("maxTurns") instanceof Number m ? Math.max(3, Math.min(m.intValue(), 12)) : 6;

        List<InterviewQuestion> allQs = interviewQuestionRepository.findBySessionIdOrderByQuestionNumberAsc(sessionId);
        if (allQs.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Session has no active question");
        }

        InterviewQuestion currentQ;
        if (body.get("questionId") instanceof Number qNum) {
            currentQ = allQs.stream()
                    .filter(q -> q.getId().equals(qNum.longValue()))
                    .findFirst()
                    .orElse(allQs.get(allQs.size() - 1));
        } else {
            currentQ = allQs.get(allQs.size() - 1);
        }

        // Graceful Skip Intro: do NOT save a dummy scored answer; seed rolling summary & jump to Q2!
        if (skipIntro) {
            Map<String, Object> knowledgeProfile = adaptiveService.parseKnowledgeProfile(session.getKnowledgeProfileJson());
            DifficultyLevel curDiff = session.getCurrentDifficulty() != null ? session.getCurrentDifficulty() : session.getDifficulty();
            String sessionMode = strOrDefault(session.getSessionMode(), "LEARNING");
            String resumeRagContext = null;
            Map<String, String> resumeFallback = null;
            if (session.getResume() != null) {
                resumeRagContext = resumeRagService.retrieveRelevantContext(
                        session.getResume(),
                        Objects.requireNonNullElse(session.getTechnologies(), "") + " project architecture",
                        2
                );
                resumeFallback = resumeRagService.buildResumeFallbackOpener(session.getResume(), session.getInterviewType());
            }
            Map<String, Object> skipTurn = adaptiveService.buildSkipIntroResult(
                    session.getCompany(),
                    session.getJobRole(),
                    session.getInterviewType(),
                    session.getExperienceLevel(),
                    sessionMode,
                    curDiff,
                    session.getTechnologies(),
                    knowledgeProfile,
                    resumeRagContext,
                    resumeFallback
            );
            String newSummary = strOrDefault(skipTurn.get("rollingSummary"), session.getRollingSummary());
            session.setRollingSummary(newSummary);
            session.setKnowledgeProfileJson(adaptiveService.writeJson(knowledgeProfile));

            int nextNum = allQs.stream().mapToInt(InterviewQuestion::getQuestionNumber).max().orElse(0) + 1;
            InterviewQuestion nextQ = new InterviewQuestion();
            nextQ.setSession(session);
            nextQ.setQuestionNumber(nextNum);
            nextQ.setQuestionText(strOrDefault(skipTurn.get("nextQuestion"), "Walk me through a technical project you are proud of."));
            nextQ.setTopic(strOrDefault(skipTurn.get("nextTopic"), session.getInterviewType()));
            nextQ.setQuestionType(strOrDefault(skipTurn.get("nextQuestionType"), "Technical"));
            nextQ.setQuestionSource(strOrDefault(skipTurn.get("nextQuestionSource"), "AI_GENERATED_COMPANY_STYLE"));
            nextQ.setExpectedConcepts(String.valueOf(skipTurn.getOrDefault("nextExpectedConcepts", "")));
            nextQ.setDifficulty(curDiff);
            nextQ = interviewQuestionRepository.save(nextQ);

            session.setTotalQuestions(nextNum);
            interviewSessionRepository.save(session);

            Map<String, Object> skipRes = new LinkedHashMap<>();
            skipRes.put("turnNumber", 0);
            skipRes.put("maxTurns", maxTurns);
            skipRes.put("offTopic", false);
            skipRes.put("introSkipped", true);
            skipRes.put("introRetryRequired", false);
            skipRes.put("offTopicWarningCount", adaptiveService.getOffTopicWarningCount(knowledgeProfile));
            skipRes.put("rollingSummary", newSummary);
            skipRes.put("currentDifficulty", curDiff.name());
            skipRes.put("knowledgeProfile", knowledgeProfile);
            skipRes.put("evaluation", skipTurn.get("evaluation"));
            skipRes.put("aiReply", skipTurn.get("aiReply"));
            skipRes.put("explanationText", "");
            skipRes.put("nextQuestion", toQuestionDto(nextQ, null));
            skipRes.put("completed", false);
            skipRes.put("source", skipTurn.get("source"));
            return skipRes;
        }

        // Compact prior turns (last 2 only for 8GB RAM performance!)
        List<Map<String, String>> recentTurns = new ArrayList<>();
        int answeredValidBefore = 0;
        for (InterviewQuestion q : allQs) {
            if (q.getId().equals(currentQ.getId())) continue;
            List<InterviewAnswer> ansList = interviewAnswerRepository.findByQuestionId(q.getId());
            if (!ansList.isEmpty()) {
                InterviewAnswer latestAns = ansList.get(ansList.size() - 1);
                boolean wasOffTopic = answerEvaluationRepository.findByAnswer_Id(latestAns.getId())
                        .map(ev -> AdaptiveInterviewService.CLS_OFF_TOPIC.equalsIgnoreCase(ev.getResponseClassification()))
                        .orElse(false);
                if (!wasOffTopic) {
                    answeredValidBefore++;
                    recentTurns.add(Map.of(
                            "topic", Objects.requireNonNullElse(q.getTopic(), ""),
                            "question", q.getQuestionText(),
                            "answer", latestAns.getTranscript()
                    ));
                }
            }
        }

        // Save candidate's answer
        InterviewAnswer savedAns = new InterviewAnswer();
        savedAns.setQuestion(currentQ);
        savedAns.setTranscript(transcript);
        savedAns.setAnswerMode(answerMode);
        savedAns.setAnswerDurationSeconds(durationSec);
        savedAns = interviewAnswerRepository.save(savedAns);

        Map<String, Object> knowledgeProfile = adaptiveService.parseKnowledgeProfile(session.getKnowledgeProfileJson());
        DifficultyLevel curDiff = session.getCurrentDifficulty() != null ? session.getCurrentDifficulty() : session.getDifficulty();
        String sessionMode = strOrDefault(session.getSessionMode(), "LEARNING");

        String resumeRagContext = null;
        if (session.getResume() != null) {
            resumeRagContext = resumeRagService.retrieveRelevantContext(
                    session.getResume(),
                    Objects.requireNonNullElse(currentQ.getTopic(), "") + " " + transcript,
                    2
            );
        }

        Map<String, Object> turn = adaptiveService.processAdaptiveTurn(
                session.getCompany(),
                session.getJobRole(),
                session.getInterviewType(),
                sessionMode,
                curDiff,
                currentQ.getQuestionText(),
                currentQ.getTopic(),
                currentQ.getQuestionType(),
                currentQ.getExpectedConcepts(),
                transcript,
                knowledgeProfile,
                recentTurns,
                answeredValidBefore + 1,
                maxTurns,
                resumeRagContext,
                session.getRollingSummary()
        );

        @SuppressWarnings("unchecked")
        Map<String, Object> evalMap = (Map<String, Object>) turn.get("evaluation");
        boolean offTopic = Boolean.TRUE.equals(turn.get("offTopic"));
        String explanationText = String.valueOf(turn.getOrDefault("explanationText", ""));
        String aiReply = String.valueOf(turn.getOrDefault("aiReply", ""));
        String nextDiffStr = String.valueOf(turn.getOrDefault("nextDifficulty", curDiff.name()));
        DifficultyLevel nextDiff = DifficultyLevel.valueOf(nextDiffStr);

        if (!explanationText.isBlank()) {
            currentQ.setExplanationText(explanationText);
            interviewQuestionRepository.save(currentQ);
        }

        EvaluationDecision decision;
        try {
            decision = EvaluationDecision.valueOf(String.valueOf(evalMap.getOrDefault("decision", "MOVE_TOPIC")));
        } catch (Exception e) {
            decision = EvaluationDecision.MOVE_TOPIC;
        }

        AnswerEvaluation evalEntity = AnswerEvaluation.builder()
                .answer(savedAns)
                .correctnessScore(toNullableDouble(evalMap.get("correctnessScore")))
                .conceptualScore(toNullableDouble(evalMap.get("conceptualScore")))
                .relevanceScore(toNullableDouble(evalMap.get("relevanceScore")))
                .clarityScore(toNullableDouble(evalMap.get("clarityScore")))
                .weightedScore(toNullableDouble(evalMap.get("weightedScore")))
                .responseClassification(String.valueOf(evalMap.getOrDefault("responseClassification", AdaptiveInterviewService.CLS_PARTIAL)))
                .feedback(String.valueOf(evalMap.getOrDefault("feedback", "")))
                .evaluationExplanation(String.valueOf(evalMap.getOrDefault("evaluationExplanation", "")))
                .missingConcepts(String.valueOf(evalMap.getOrDefault("missingConcepts", "")))
                .detectedGaps(String.valueOf(evalMap.getOrDefault("detectedGaps", "")))
                .mistakes(String.valueOf(evalMap.getOrDefault("mistakes", "")))
                .aiReply(aiReply)
                .weightsUsedJson(adaptiveService.writeJson(evalMap.get("weightsUsed")))
                .decision(decision)
                .build();
        answerEvaluationRepository.save(evalEntity);

        // Persist updated adaptive state & replace old rolling summary in MySQL!
        boolean introRetryRequired = Boolean.TRUE.equals(turn.get("introRetryRequired"));
        String updatedRollingSummary = String.valueOf(turn.getOrDefault("rollingSummary", "")).trim();
        if (!offTopic && !introRetryRequired && !updatedRollingSummary.isEmpty()) {
            session.setRollingSummary(updatedRollingSummary);
        }
        session.setKnowledgeProfileJson(adaptiveService.writeJson(knowledgeProfile));
        session.setCurrentDifficulty(nextDiff);
        interviewSessionRepository.save(session);

        String nextQuestionText = String.valueOf(turn.getOrDefault("nextQuestion", "")).trim();
        boolean completed = !offTopic && (Boolean.TRUE.equals(turn.get("completed")) || answeredValidBefore + 1 >= maxTurns || Boolean.TRUE.equals(body.get("finish")));

        int newTurnCount = offTopic ? answeredValidBefore : answeredValidBefore + 1;
        Map<String, Object> nextQuestionDto = null;
        Map<String, Object> reportDto = null;

        if (offTopic) {
            nextQuestionDto = toQuestionDto(currentQ, null);
        } else if (completed) {
            List<InterviewQuestion> refreshed = interviewQuestionRepository.findBySessionIdOrderByQuestionNumberAsc(sessionId);
            reportDto = finalizeSessionReport(session, refreshed, user);
        } else if (!nextQuestionText.isEmpty()) {
            int nextNum = allQs.stream().mapToInt(InterviewQuestion::getQuestionNumber).max().orElse(0) + 1;
            InterviewQuestion nextQ = new InterviewQuestion();
            nextQ.setSession(session);
            nextQ.setQuestionNumber(nextNum);
            nextQ.setQuestionText(nextQuestionText);
            nextQ.setTopic(strOrDefault(turn.get("nextTopic"), session.getInterviewType()));
            nextQ.setQuestionType(strOrDefault(turn.get("nextQuestionType"), "Follow-Up"));
            nextQ.setQuestionSource(strOrDefault(turn.get("nextQuestionSource"), "AI_GENERATED_COMPANY_STYLE"));
            nextQ.setExpectedConcepts(String.valueOf(turn.getOrDefault("nextExpectedConcepts", "")));
            nextQ.setDifficulty(nextDiff);
            nextQ = interviewQuestionRepository.save(nextQ);

            session.setTotalQuestions(nextNum);
            interviewSessionRepository.save(session);
            nextQuestionDto = toQuestionDto(nextQ, null);
        }

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("turnNumber", newTurnCount);
        res.put("maxTurns", maxTurns);
        res.put("offTopic", offTopic);
        res.put("introRetryRequired", introRetryRequired);
        res.put("offTopicWarningCount", adaptiveService.getOffTopicWarningCount(knowledgeProfile));
        res.put("rollingSummary", Objects.requireNonNullElse(session.getRollingSummary(), ""));
        res.put("currentDifficulty", nextDiff.name());
        res.put("knowledgeProfile", knowledgeProfile);
        res.put("evaluation", evalMap);
        res.put("aiReply", aiReply);
        res.put("explanationText", explanationText);
        res.put("nextQuestion", nextQuestionDto);
        res.put("completed", completed);
        res.put("source", turn.get("source"));
        if (reportDto != null) res.put("report", reportDto);
        return res;
    }

    @PostMapping("/interviews/{sessionId}/complete")
    @Transactional
    public Map<String, Object> completeSession(@PathVariable Long sessionId) {
        User user = authUserHelper.requireCurrentUser();
        InterviewSession session = requireOwnedSession(sessionId, user);
        Optional<InterviewReport> existing = interviewReportRepository.findBySessionId(sessionId);
        if (existing.isPresent()) {
            return toReportDto(existing.get());
        }
        List<InterviewQuestion> allQs = interviewQuestionRepository.findBySessionIdOrderByQuestionNumberAsc(sessionId);
        return finalizeSessionReport(session, allQs, user);
    }

    @GetMapping("/interviews/{sessionId}/report")
    public Map<String, Object> getReport(@PathVariable Long sessionId) {
        User user = authUserHelper.requireCurrentUser();
        InterviewSession session = requireOwnedSession(sessionId, user);
        InterviewReport report = interviewReportRepository.findBySessionId(sessionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Report not generated yet"));
        Map<String, Object> dto = new LinkedHashMap<>(toReportDto(report));
        dto.put("session", getSession(sessionId));
        return dto;
    }

    @GetMapping("/interviews/history")
    public List<Map<String, Object>> getHistory() {
        User user = authUserHelper.requireCurrentUser();
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("MMM dd, yyyy • h:mm a", Locale.US);
        return interviewSessionRepository.findByUserIdOrderByStartedAtDesc(user.getId()).stream().map(s -> {
            Optional<InterviewReport> rep = interviewReportRepository.findBySessionId(s.getId());
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", s.getId());
            m.put("topic", s.getTopic());
            m.put("company", s.getCompany());
            m.put("jobRole", s.getJobRole());
            m.put("sessionMode", strOrDefault(s.getSessionMode(), "LEARNING"));
            m.put("interviewType", s.getInterviewType());
            m.put("difficulty", (s.getCurrentDifficulty() != null ? s.getCurrentDifficulty() : s.getDifficulty()).name());
            m.put("mode", s.getMode().name());
            m.put("status", s.getStatus().name());
            m.put("durationMinutes", s.getDurationMinutes() != null ? s.getDurationMinutes() : 45);
            m.put("date", s.getStartedAt() != null ? s.getStartedAt().format(fmt) : "Recent");
            m.put("score", rep.map(r -> r.getOverallScore() != null ? Math.round(r.getOverallScore()) : 0L).orElse(0L));
            m.put("technicalScore", rep.map(r -> r.getTechnicalScore() != null ? Math.round(r.getTechnicalScore()) : null).orElse(null));
            m.put("communicationScore", rep.map(r -> r.getCommunicationScore() != null ? Math.round(r.getCommunicationScore()) : null).orElse(null));
            m.put("problemSolvingScore", rep.map(r -> r.getProblemSolvingScore() != null ? Math.round(r.getProblemSolvingScore()) : null).orElse(null));
            m.put("companyReadinessScore", rep.map(r -> r.getCompanyReadinessScore() != null ? Math.round(r.getCompanyReadinessScore()) : null).orElse(null));
            m.put("hasReport", rep.isPresent());
            m.put("strengths", rep.map(InterviewReport::getStrengths).orElse("In progress"));
            m.put("weaknesses", rep.map(InterviewReport::getWeaknesses).orElse(""));
            m.put("recommendations", rep.map(InterviewReport::getRecommendations).orElse("Complete this interview to generate your full diagnostic report."));
            return m;
        }).toList();
    }

    /** Kept for legacy clients calling /interviews/{sessionId}/answer */
    @PostMapping("/interviews/{sessionId}/answer")
    @Transactional
    public Map<String, Object> submitAnswer(@PathVariable Long sessionId, @RequestBody Map<String, Object> body) {
        return liveChatTurn(sessionId, body);
    }

    private InterviewSession requireOwnedSession(Long sessionId, User user) {
        InterviewSession session = interviewSessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Interview session not found"));
        if (!session.getUser().getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
        }
        return session;
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> finalizeSessionReport(InterviewSession session, List<InterviewQuestion> allQs, User user) {
        List<Double> techScores = new ArrayList<>();
        List<Double> concScores = new ArrayList<>();
        List<Double> commScores = new ArrayList<>();
        List<Double> weightedScores = new ArrayList<>();
        List<Map<String, Object>> qaSummaries = new ArrayList<>();

        Set<String> strongSkills = new LinkedHashSet<>();
        Set<String> weakSkills = new LinkedHashSet<>();
        Set<String> gaps = new LinkedHashSet<>();

        int attempted = 0;
        int correctCount = 0;
        int incorrectOrUnanswered = 0;

        for (InterviewQuestion q : allQs) {
            List<InterviewAnswer> answers = interviewAnswerRepository.findByQuestionId(q.getId());
            if (answers.isEmpty()) continue;
            InterviewAnswer latest = answers.get(answers.size() - 1);
            Optional<AnswerEvaluation> evOpt = answerEvaluationRepository.findByAnswer_Id(latest.getId());
            if (evOpt.isEmpty()) continue;

            AnswerEvaluation ev = evOpt.get();
            String cls = Objects.requireNonNullElse(ev.getResponseClassification(), AdaptiveInterviewService.CLS_PARTIAL);
            if (AdaptiveInterviewService.CLS_OFF_TOPIC.equalsIgnoreCase(cls)) continue;

            attempted++;
            double wScore = ev.getWeightedScore() != null
                    ? ev.getWeightedScore()
                    : avg(ev.getCorrectnessScore(), ev.getRelevanceScore());

            if (AdaptiveInterviewService.CLS_CORRECT.equalsIgnoreCase(cls) || wScore >= 75.0) {
                correctCount++;
                strongSkills.add(Objects.requireNonNullElse(q.getTopic(), "Core Concepts"));
            } else {
                incorrectOrUnanswered++;
                weakSkills.add(Objects.requireNonNullElse(q.getTopic(), "Core Concepts"));
            }

            if (ev.getCorrectnessScore() != null) techScores.add(ev.getCorrectnessScore());
            if (ev.getConceptualScore() != null) concScores.add(ev.getConceptualScore());
            if (ev.getClarityScore() != null) commScores.add(ev.getClarityScore());
            if (ev.getWeightedScore() != null) weightedScores.add(ev.getWeightedScore());
            if (ev.getDetectedGaps() != null && !ev.getDetectedGaps().isBlank() && !"None".equalsIgnoreCase(ev.getDetectedGaps())) {
                for (String g : ev.getDetectedGaps().split(",")) {
                    String tg = g.trim();
                    if (!tg.isEmpty()) gaps.add(tg);
                }
            }

            Map<String, Object> item = new LinkedHashMap<>();
            item.put("questionNumber", q.getQuestionNumber());
            item.put("topic", q.getTopic());
            item.put("difficulty", q.getDifficulty() != null ? q.getDifficulty().name() : "");
            item.put("questionSource", q.getQuestionSource());
            item.put("questionText", q.getQuestionText());
            item.put("answer", latest.getTranscript());
            item.put("classification", cls);
            item.put("weightedScore", ev.getWeightedScore() != null ? Math.round(ev.getWeightedScore()) : null);
            item.put("feedback", ev.getFeedback());
            item.put("missingConcepts", ev.getMissingConcepts());
            qaSummaries.add(item);
        }

        double overallAvg = mean(weightedScores);
        double techAvg = mean(techScores);
        double problemAvg = concScores.isEmpty() ? techAvg : mean(concScores);
        double commAvg = commScores.isEmpty() ? overallAvg : mean(commScores);

        // Pull ACTUAL coding stats from MySQL (never invented!)
        Map<String, Object> codingStats = codingService.getStatistics(user);
        int solvedCoding = ((Number) codingStats.getOrDefault("solvedCount", 0)).intValue();
        int totalCoding = ((Number) codingStats.getOrDefault("totalProblems", 12)).intValue();
        double codingScore = totalCoding == 0 ? 0.0 : Math.min(100.0, Math.round((solvedCoding * 100.0) / Math.max(1, Math.min(totalCoding, 10))));

        Map<String, Object> profile = adaptiveService.parseKnowledgeProfile(session.getKnowledgeProfileJson());
        Set<String> knownSet = new LinkedHashSet<>((List<String>) profile.getOrDefault("knownConcepts", List.of()));
        knownSet.addAll(strongSkills);
        Set<String> recommended = new LinkedHashSet<>(gaps);
        recommended.addAll(weakSkills);
        recommended.addAll((List<String>) profile.getOrDefault("revisionTopics", List.of()));

        Map<String, Object> readiness = companyPrepService.computeCompanyReadiness(
                session.getCompany(), techAvg, commAvg, problemAvg, solvedCoding, totalCoding, knownSet, recommended
        );
        double readinessPct = toDouble(readiness.get("readinessPercentage"), overallAvg);

        Map<String, Object> aiSummary = aiService.generateInterviewReport(
                session.getTopic(), session.getDifficulty().name(), overallAvg, qaSummaries, session.getRollingSummary()
        );

        session.setStatus(SessionStatus.COMPLETED);
        session.setCompletedAt(LocalDateTime.now());
        session.setReadinessScore(readinessPct);
        session.setReadinessEvidenceJson(adaptiveService.writeJson(readiness));
        interviewSessionRepository.save(session);

        InterviewReport report = new InterviewReport();
        report.setSession(session);
        report.setOverallScore(round1(overallAvg));
        report.setTechnicalScore(round1(techAvg));
        report.setCodingScore(round1(codingScore));
        report.setProblemSolvingScore(round1(problemAvg));
        report.setCommunicationScore(round1(commAvg));
        report.setCompanyReadinessScore(round1(readinessPct));
        report.setReadinessExplanation(String.valueOf(readiness.get("explanation")));
        report.setQuestionsAttempted(attempted);
        report.setCorrectCount(correctCount);
        report.setIncorrectOrUnansweredCount(incorrectOrUnanswered);
        report.setStrengths(strongSkills.isEmpty() ? String.valueOf(aiSummary.get("strengths")) : "Strongest areas: " + String.join(", ", strongSkills) + ". " + aiSummary.get("strengths"));
        report.setWeaknesses(weakSkills.isEmpty() ? String.valueOf(aiSummary.get("weaknesses")) : "Needs work on: " + String.join(", ", weakSkills) + ". " + aiSummary.get("weaknesses"));
        report.setRecommendations(String.valueOf(aiSummary.get("recommendations")));
        report.setKnowledgeGapsJson(adaptiveService.writeJson(new ArrayList<>(gaps)));
        report.setStrongSkillsJson(adaptiveService.writeJson(new ArrayList<>(strongSkills)));
        report.setWeakSkillsJson(adaptiveService.writeJson(new ArrayList<>(weakSkills)));
        report.setRecommendedTopicsJson(adaptiveService.writeJson(new ArrayList<>(recommended)));
        report.setReportJson(adaptiveService.writeJson(qaSummaries));
        report = interviewReportRepository.save(report);

        return toReportDto(report);
    }

    private Map<String, Object> buildSessionDto(
            InterviewSession session,
            List<Map<String, Object>> questions,
            Map<String, Object> knowledgeProfile,
            Map<String, Object> reportDto
    ) {
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("sessionId", session.getId());
        res.put("topic", session.getTopic());
        res.put("company", session.getCompany());
        res.put("jobRole", session.getJobRole());
        res.put("sessionMode", strOrDefault(session.getSessionMode(), "LEARNING"));
        res.put("interviewType", session.getInterviewType());
        res.put("experienceLevel", session.getExperienceLevel());
        res.put("technologies", session.getTechnologies());
        res.put("difficulty", session.getDifficulty().name());
        res.put("currentDifficulty", (session.getCurrentDifficulty() != null ? session.getCurrentDifficulty() : session.getDifficulty()).name());
        res.put("mode", session.getMode().name());
        res.put("status", session.getStatus().name());
        res.put("durationMinutes", session.getDurationMinutes() != null ? session.getDurationMinutes() : 45);
        res.put("knowledgeProfile", knowledgeProfile);
        res.put("rollingSummary", Objects.requireNonNullElse(session.getRollingSummary(), ""));
        res.put("offTopicWarningCount", adaptiveService.getOffTopicWarningCount(knowledgeProfile));
        res.put("questions", questions);
        if (reportDto != null) res.put("report", reportDto);
        return res;
    }

    private Map<String, Object> toQuestionDto(InterviewQuestion q, Map<String, Object> latestEval) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", q.getId());
        m.put("questionNumber", q.getQuestionNumber());
        m.put("questionText", q.getQuestionText());
        m.put("topic", q.getTopic());
        m.put("questionType", q.getQuestionType());
        m.put("questionSource", Objects.requireNonNullElse(q.getQuestionSource(), "AI_GENERATED_COMPANY_STYLE"));
        m.put("difficulty", q.getDifficulty() != null ? q.getDifficulty().name() : "INTERMEDIATE");
        m.put("expectedConcepts", q.getExpectedConcepts());
        m.put("hintText", q.getHintText());
        m.put("explanationText", q.getExplanationText());
        if (latestEval != null) {
            m.put("evaluation", latestEval);
        }
        return m;
    }

    private Map<String, Object> toEvalDto(AnswerEvaluation ev, String transcript) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("transcript", transcript);
        m.put("correctnessScore", ev.getCorrectnessScore());
        m.put("conceptualScore", ev.getConceptualScore());
        m.put("relevanceScore", ev.getRelevanceScore());
        m.put("clarityScore", ev.getClarityScore());
        m.put("weightedScore", ev.getWeightedScore());
        m.put("responseClassification", Objects.requireNonNullElse(ev.getResponseClassification(), AdaptiveInterviewService.CLS_PARTIAL));
        m.put("feedback", ev.getFeedback());
        m.put("evaluationExplanation", ev.getEvaluationExplanation());
        m.put("missingConcepts", ev.getMissingConcepts());
        m.put("detectedGaps", ev.getDetectedGaps());
        m.put("mistakes", ev.getMistakes());
        m.put("aiReply", ev.getAiReply());
        m.put("decision", ev.getDecision() != null ? ev.getDecision().name() : EvaluationDecision.MOVE_TOPIC.name());
        m.put("weightsUsed", parseMap(ev.getWeightsUsedJson()));
        return m;
    }

    private Map<String, Object> toReportDto(InterviewReport r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.getId());
        m.put("overallScore", r.getOverallScore() != null ? Math.round(r.getOverallScore()) : 0L);
        m.put("technicalScore", r.getTechnicalScore() != null ? Math.round(r.getTechnicalScore()) : 0L);
        m.put("codingScore", r.getCodingScore() != null ? Math.round(r.getCodingScore()) : 0L);
        m.put("problemSolvingScore", r.getProblemSolvingScore() != null ? Math.round(r.getProblemSolvingScore()) : 0L);
        m.put("communicationScore", r.getCommunicationScore() != null ? Math.round(r.getCommunicationScore()) : 0L);
        m.put("companyReadinessScore", r.getCompanyReadinessScore() != null ? Math.round(r.getCompanyReadinessScore()) : 0L);
        m.put("readinessExplanation", Objects.requireNonNullElse(r.getReadinessExplanation(), ""));
        m.put("questionsAttempted", r.getQuestionsAttempted() != null ? r.getQuestionsAttempted() : 0);
        m.put("correctCount", r.getCorrectCount() != null ? r.getCorrectCount() : 0);
        m.put("incorrectOrUnansweredCount", r.getIncorrectOrUnansweredCount() != null ? r.getIncorrectOrUnansweredCount() : 0);
        m.put("strengths", Objects.requireNonNullElse(r.getStrengths(), ""));
        m.put("weaknesses", Objects.requireNonNullElse(r.getWeaknesses(), ""));
        m.put("recommendations", Objects.requireNonNullElse(r.getRecommendations(), ""));
        m.put("knowledgeGaps", parseList(r.getKnowledgeGapsJson()));
        m.put("strongSkills", parseList(r.getStrongSkillsJson()));
        m.put("weakSkills", parseList(r.getWeakSkillsJson()));
        m.put("recommendedTopics", parseList(r.getRecommendedTopicsJson()));
        m.put("questionBreakdown", parseMapList(r.getReportJson()));
        m.put("generatedAt", r.getGeneratedAt() != null ? r.getGeneratedAt().toString() : null);
        return m;
    }

    private double mean(List<Double> list) {
        return list.isEmpty() ? 0.0 : list.stream().mapToDouble(Double::doubleValue).average().orElse(0.0);
    }

    private double avg(Double a, Double b) {
        if (a == null && b == null) return 0.0;
        if (a == null) return b;
        if (b == null) return a;
        return (a + b) / 2.0;
    }

    private double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }

    private String strOrDefault(Object o, String def) {
        if (o == null) return def;
        String s = String.valueOf(o).trim();
        return s.isEmpty() ? def : s;
    }

    private double toDouble(Object o, double def) {
        if (o instanceof Number n) return n.doubleValue();
        try {
            return o == null ? def : Double.parseDouble(String.valueOf(o).replaceAll("[^0-9.-]", ""));
        } catch (Exception e) {
            return def;
        }
    }

    private Double toNullableDouble(Object o) {
        if (o == null) return null;
        if (o instanceof Number n) return n.doubleValue();
        try {
            return Double.parseDouble(String.valueOf(o).replaceAll("[^0-9.-]", ""));
        } catch (Exception e) {
            return null;
        }
    }

    private List<String> parseList(String json) {
        if (json == null || json.isBlank()) return List.of();
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return List.of();
        }
    }

    private Map<String, Object> parseMap(String json) {
        if (json == null || json.isBlank()) return Map.of();
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return Map.of();
        }
    }

    private List<Map<String, Object>> parseMapList(String json) {
        if (json == null || json.isBlank()) return List.of();
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return List.of();
        }
    }
}
