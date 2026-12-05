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
import com.example.demo.service.AuthUserHelper;
import com.example.demo.service.MlMockService;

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
    private final MlMockService mlMockService;
    private final CryptoService cryptoService;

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
            MlMockService mlMockService,
            CryptoService cryptoService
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
        this.mlMockService = mlMockService;
        this.cryptoService = cryptoService;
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

    @PostMapping("/resume")
    @Transactional
    public Map<String, Object> uploadResume(@RequestParam("file") MultipartFile file) {
        User user = authUserHelper.requireCurrentUser();
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Resume file is required");
        }
        try {
            byte[] bytes = file.getBytes();
            String fileHash = cryptoService.sha256Hex(bytes);

            Path dirPath = Paths.get(uploadDir).toAbsolutePath().normalize();
            Files.createDirectories(dirPath);
            String safeName = user.getId() + "_" + System.currentTimeMillis() + "_"
                    + Objects.requireNonNullElse(file.getOriginalFilename(), "resume.pdf").replaceAll("[^a-zA-Z0-9._-]", "_");
            Path target = dirPath.resolve(safeName);
            Files.write(target, bytes);

            Resume resume = Resume.builder()
                    .user(user)
                    .fileName(file.getOriginalFilename())
                    .filePath(target.toString()) // Encrypted automatically via SensitiveStringConverter
                    .fileHash(fileHash)
                    .status(ResumeStatus.ANALYZED)
                    .build();
            resume = resumeRepository.save(resume);

            Map<String, Object> ml = mlMockService.analyzeResumeStatic(file.getOriginalFilename());
            ResumeAnalysis analysis = ResumeAnalysis.builder()
                    .resume(resume)
                    .score((Double) ml.get("score"))
                    .extractedSkills((String) ml.get("extractedSkills"))
                    .missingSkills((String) ml.get("missingSkills"))
                    .suggestions((String) ml.get("suggestions"))
                    .build();
            resumeAnalysisRepository.save(analysis);

            return Map.of(
                    "resumeId", resume.getId(),
                    "fileName", resume.getFileName(),
                    "fileHash", fileHash,
                    "analysis", ml
            );
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store resume");
        }
    }

    @PostMapping("/interviews/start")
    @Transactional
    public Map<String, Object> startInterview(@RequestBody Map<String, String> body) {
        User user = authUserHelper.requireCurrentUser();
        String type = body.getOrDefault("type", "Technical");
        String company = body.getOrDefault("company", "Google");
        String diffStr = body.getOrDefault("difficulty", "Medium").toUpperCase();
        DifficultyLevel diff = switch (diffStr) {
            case "EASY", "BEGINNER" -> DifficultyLevel.BEGINNER;
            case "HARD", "ADVANCED" -> DifficultyLevel.ADVANCED;
            default -> DifficultyLevel.INTERMEDIATE;
        };

        List<Map<String, String>> qs = mlMockService.generateInterviewQuestionsStatic(type, diffStr, company);

        InterviewSession session = new InterviewSession();
        session.setUser(user);
        session.setTopic(company + " " + type + " Interview");
        session.setDifficulty(diff);
        session.setMode(InterviewMode.TEXT);
        session.setDurationMinutes(45);
        session.setTotalQuestions(qs.size());
        session.setStatus(SessionStatus.IN_PROGRESS);
        session.setStartedAt(LocalDateTime.now());
        session = interviewSessionRepository.save(session);

        List<Map<String, Object>> savedQs = new ArrayList<>();
        for (int i = 0; i < qs.size(); i++) {
            Map<String, String> qData = qs.get(i);
            InterviewQuestion q = new InterviewQuestion();
            q.setSession(session);
            q.setQuestionNumber(i + 1);
            q.setQuestionText(qData.get("questionText"));
            q.setTopic(qData.get("topic"));
            q.setQuestionType(qData.get("questionType"));
            q.setDifficulty(diff);
            q = interviewQuestionRepository.save(q);
            savedQs.add(Map.of(
                    "id", q.getId(),
                    "questionNumber", q.getQuestionNumber(),
                    "questionText", q.getQuestionText(),
                    "topic", q.getTopic(),
                    "questionType", q.getQuestionType()
            ));
        }

        return Map.of(
                "sessionId", session.getId(),
                "topic", session.getTopic(),
                "difficulty", session.getDifficulty().name(),
                "questions", savedQs
        );
    }

    @PostMapping("/interviews/{sessionId}/answer")
    @Transactional
    public Map<String, Object> submitAnswer(@PathVariable Long sessionId, @RequestBody Map<String, Object> body) {
        User user = authUserHelper.requireCurrentUser();
        InterviewSession session = interviewSessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Interview session not found"));
        if (!session.getUser().getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
        }

        Long questionId = ((Number) body.get("questionId")).longValue();
        String transcript = String.valueOf(body.getOrDefault("transcript", ""));
        InterviewQuestion question = interviewQuestionRepository.findById(questionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Question not found"));

        InterviewAnswer ans = new InterviewAnswer();
        ans.setQuestion(question);
        ans.setTranscript(transcript);
        ans.setAnswerMode("TEXT");
        ans.setAnswerDurationSeconds(90);
        ans = interviewAnswerRepository.save(ans);

        Map<String, Object> mlEval = mlMockService.evaluateAnswerStatic(transcript);
        AnswerEvaluation eval = AnswerEvaluation.builder()
                .answer(ans)
                .correctnessScore((Double) mlEval.get("correctnessScore"))
                .relevanceScore((Double) mlEval.get("relevanceScore"))
                .feedback((String) mlEval.get("feedback"))
                .missingConcepts((String) mlEval.get("missingConcepts"))
                .mistakes((String) mlEval.get("mistakes"))
                .decision(EvaluationDecision.MOVE_TOPIC)
                .build();
        answerEvaluationRepository.save(eval);

        // If last question, finalize session and generate InterviewReport
        List<InterviewQuestion> allQs = interviewQuestionRepository.findBySessionIdOrderByQuestionNumberAsc(sessionId);
        boolean isLast = !allQs.isEmpty() && allQs.get(allQs.size() - 1).getId().equals(questionId);
        Map<String, Object> reportMap = null;
        if (isLast && interviewReportRepository.findBySessionId(sessionId).isEmpty()) {
            session.setStatus(SessionStatus.COMPLETED);
            session.setCompletedAt(LocalDateTime.now());
            interviewSessionRepository.save(session);

            double score = (((Double) mlEval.get("correctnessScore")) + ((Double) mlEval.get("relevanceScore"))) / 2.0;
            InterviewReport report = new InterviewReport();
            report.setSession(session);
            report.setOverallScore(score);
            report.setQuestionsAttempted(allQs.size());
            report.setStrengths("Clear technical communication and structured trade-off discussion");
            report.setWeaknesses("Elaborate on quantitative throughput metrics");
            report.setRecommendations((String) mlEval.get("feedback"));
            interviewReportRepository.save(report);

            reportMap = Map.of(
                    "overallScore", Math.round(score),
                    "strengths", report.getStrengths(),
                    "weaknesses", report.getWeaknesses(),
                    "recommendations", report.getRecommendations()
            );
        }

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("evaluation", mlEval);
        res.put("completed", isLast);
        if (reportMap != null) res.put("report", reportMap);
        return res;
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
            m.put("difficulty", s.getDifficulty().name());
            m.put("mode", s.getMode().name());
            m.put("status", s.getStatus().name());
            m.put("durationMinutes", s.getDurationMinutes() != null ? s.getDurationMinutes() : 45);
            m.put("date", s.getStartedAt() != null ? s.getStartedAt().format(fmt) : "Recent");
            m.put("score", rep.map(r -> r.getOverallScore() != null ? Math.round(r.getOverallScore()) : 82L).orElse(82L));
            m.put("strengths", rep.map(InterviewReport::getStrengths).orElse("Consistent technical clarity"));
            m.put("recommendations", rep.map(InterviewReport::getRecommendations).orElse("Keep practicing timed mocks."));
            return m;
        }).toList();
    }
}
