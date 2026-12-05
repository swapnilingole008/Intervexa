package com.example.demo.controller;

import java.time.format.DateTimeFormatter;
import java.util.*;

import org.springframework.web.bind.annotation.*;

import com.example.demo.Entity.*;
import com.example.demo.repository.*;
import com.example.demo.service.*;

@RestController
@RequestMapping("/api/performance")
public class PerformanceController {

    private final AuthUserHelper authUserHelper;
    private final CodingService codingService;
    private final InterviewSessionRepository interviewSessionRepository;
    private final InterviewReportRepository interviewReportRepository;
    private final MlMockService mlMockService;

    public PerformanceController(
            AuthUserHelper authUserHelper,
            CodingService codingService,
            InterviewSessionRepository interviewSessionRepository,
            InterviewReportRepository interviewReportRepository,
            MlMockService mlMockService
    ) {
        this.authUserHelper = authUserHelper;
        this.codingService = codingService;
        this.interviewSessionRepository = interviewSessionRepository;
        this.interviewReportRepository = interviewReportRepository;
        this.mlMockService = mlMockService;
    }

    @GetMapping
    public Map<String, Object> getPerformance() {
        User user = authUserHelper.requireCurrentUser();
        Map<String, Object> codingStats = codingService.getStatistics(user);
        int solvedCount = ((Number) codingStats.get("solvedCount")).intValue();
        int totalProblems = ((Number) codingStats.get("totalProblems")).intValue();
        String accRate = String.valueOf(codingStats.get("acceptanceRate"));

        Map<String, Object> mlData = mlMockService.getPerformanceMlAnalytics(solvedCount, totalProblems, accRate);

        List<InterviewSession> sessions = interviewSessionRepository.findByUserIdOrderByStartedAtDesc(user.getId());
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("MMM dd, yyyy", Locale.US);

        List<Map<String, Object>> recentSessions = new ArrayList<>();
        for (InterviewSession s : sessions) {
            Optional<InterviewReport> reportOpt = interviewReportRepository.findBySessionId(s.getId());
            int score = reportOpt.map(r -> r.getOverallScore() != null ? (int) Math.round(r.getOverallScore()) : 82).orElse(82);
            String feedback = reportOpt.map(InterviewReport::getRecommendations)
                    .orElse("Structured technical responses with clear time/space analysis.");
            recentSessions.add(Map.of(
                    "id", "s-" + s.getId(),
                    "title", s.getTopic(),
                    "date", s.getStartedAt() != null ? s.getStartedAt().format(fmt) : "Recent",
                    "duration", (s.getDurationMinutes() != null ? s.getDurationMinutes() : 45) + " mins",
                    "score", score,
                    "type", s.getTopic().toLowerCase().contains("system")
                            ? "System Design"
                            : (s.getTopic().toLowerCase().contains("behavior") ? "Behavioral (STAR)" : "Technical (Algorithms & DSA)"),
                    "feedback", feedback,
                    "status", score >= 82 ? "Passed" : "Needs Review"
            ));
        }

        Map<String, Object> out = new LinkedHashMap<>(mlData);
        out.put("totalMocks", sessions.size());
        out.put("recentSessions", recentSessions);
        return out;
    }
}
