package com.example.demo.controller;

import java.time.format.DateTimeFormatter;
import java.util.*;

import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import com.example.demo.Entity.*;
import com.example.demo.repository.*;
import com.example.demo.service.*;

@RestController
@RequestMapping("/api")
public class DashboardController {

    private final AuthUserHelper authUserHelper;
    private final CodingService codingService;
    private final InterviewSessionRepository interviewSessionRepository;
    private final InterviewReportRepository interviewReportRepository;
    private final UserNotificationRepository notificationRepository;
    private final MlMockService mlMockService;
    private final AiService aiService;

    public DashboardController(
            AuthUserHelper authUserHelper,
            CodingService codingService,
            InterviewSessionRepository interviewSessionRepository,
            InterviewReportRepository interviewReportRepository,
            UserNotificationRepository notificationRepository,
            MlMockService mlMockService,
            AiService aiService
    ) {
        this.authUserHelper = authUserHelper;
        this.codingService = codingService;
        this.interviewSessionRepository = interviewSessionRepository;
        this.interviewReportRepository = interviewReportRepository;
        this.notificationRepository = notificationRepository;
        this.mlMockService = mlMockService;
        this.aiService = aiService;
    }

    @GetMapping("/dashboard")
    public Map<String, Object> getDashboard() {
        User user = authUserHelper.requireCurrentUser();
        Map<String, Object> codingStats = codingService.getStatistics(user);
        int solvedCount = ((Number) codingStats.get("solvedCount")).intValue();
        int totalSubmissions = ((Number) codingStats.get("totalSubmissions")).intValue();

        List<InterviewSession> sessions = interviewSessionRepository.findByUserIdOrderByStartedAtDesc(user.getId());
        List<Double> scores = new ArrayList<>();
        List<Map<String, Object>> recentActivities = new ArrayList<>();
        DateTimeFormatter dtf = DateTimeFormatter.ofPattern("MMM dd, yyyy • h:mm a", Locale.US);

        for (InterviewSession s : sessions) {
            Double sc = interviewReportRepository.findBySessionId(s.getId())
                    .map(InterviewReport::getOverallScore)
                    .orElse(84.0);
            scores.add(sc);
            if (recentActivities.size() < 4) {
                int scoreInt = (int) Math.round(sc);
                recentActivities.add(Map.of(
                        "id", s.getId(),
                        "title", s.getTopic(),
                        "company", s.getTopic().contains("Meta") ? "Meta" : (s.getTopic().contains("Amazon") ? "Amazon" : "Google"),
                        "role", s.getDifficulty().name() + " • " + s.getMode().name(),
                        "date", s.getStartedAt() != null ? s.getStartedAt().format(dtf) : "Recent",
                        "duration", (s.getDurationMinutes() != null ? s.getDurationMinutes() : 45) + " mins",
                        "score", scoreInt,
                        "status", scoreInt >= 80 ? "Completed" : "Needs Review",
                        "statusColor", scoreInt >= 80 ? "emerald" : "amber",
                        "icon", s.getTopic().toLowerCase().contains("system") ? "Network" : "Video"
                ));
            }
        }

        int avgScore = scores.isEmpty() ? 82 : (int) Math.round(scores.stream().mapToDouble(Double::doubleValue).average().orElse(82));
        int readiness = Math.min(98, Math.max(68, avgScore + 5));

        List<Map<String, Object>> statsCards = List.of(
                Map.of("label", "Total Interviews", "value", String.valueOf(sessions.size()), "change", "+3 this month", "icon", "Video", "tone", "violet", "data", List.of(2, 3, 2, 4, 3, 6, 5, 8, 7, Math.max(sessions.size(), 4))),
                Map.of("label", "Average Score", "value", avgScore + "%", "change", "+5.4% improvement", "icon", "Star", "tone", "amber", "data", List.of(65, 68, 72, 74, 76, 79, 81, 83, avgScore)),
                Map.of("label", "Coding Solved", "value", String.valueOf(solvedCount), "change", totalSubmissions + " total runs", "icon", "Code2", "tone", "blue", "data", List.of(1, 2, 3, 4, 4, 5, 6, Math.max(solvedCount, 2))),
                Map.of("label", "Active Streak", "value", codingStats.get("currentStreak") + " Days", "change", "Longest: " + codingStats.get("longestStreak") + "d", "icon", "Clock", "tone", "teal", "data", List.of(2, 4, 3, 5, 4, 6, 5, 7, 8, 9))
        );

        Map<String, Object> performanceData = Map.of(
                "3", List.of(List.of("Sep", 74), List.of("Oct", 81), List.of("Nov", readiness)),
                "6", List.of(List.of("Jun", 58), List.of("Jul", 64), List.of("Aug", 71), List.of("Sep", 76), List.of("Oct", 82), List.of("Nov", readiness)),
                "12", List.of(List.of("Dec", 42), List.of("Feb", 48), List.of("Apr", 54), List.of("Jun", 58), List.of("Aug", 71), List.of("Oct", 82), List.of("Nov", readiness))
        );

        List<Map<String, Object>> skills = List.of(
                Map.of("label", "Technical Accuracy", "value", 90, "color", "#8b5cf6"),
                Map.of("label", "Communication Clarity", "value", 85, "color", "#22e58a"),
                Map.of("label", "Problem Solving Depth", "value", 82, "color", "#38bdf8"),
                Map.of("label", "Coding Efficiency", "value", 88, "color", "#f59e0b")
        );

        List<Map<String, Object>> notifications = notificationRepository.findByUser_IdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(n -> Map.<String, Object>of(
                        "id", n.getId(),
                        "text", n.getMessage(),
                        "time", n.getTimeLabel() != null ? n.getTimeLabel() : "Recent",
                        "read", n.isRead()
                ))
                .toList();

        Map<String, Object> recommended = Map.of(
                "badge", "DSA Focus",
                "difficulty", "Medium",
                "title", "Arrays & Hashing Masterclass",
                "description", "Curated algorithmic problems asked by Google & Meta.",
                "problemId", 1
        );

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("readinessScore", readiness);
        out.put("readinessDelta", 5);
        out.put("stats", statsCards);
        out.put("performanceData", performanceData);
        out.put("skills", skills);
        out.put("recentActivities", recentActivities);
        out.put("recommendedPractice", recommended);
        out.put("notifications", notifications);
        out.put("assistantSuggestions", mlMockService.getDashboardAssistantSuggestions());
        return out;
    }

    @PostMapping("/notifications/read-all")
    @Transactional
    public Map<String, Object> markAllNotificationsRead() {
        User user = authUserHelper.requireCurrentUser();
        List<UserNotification> list = notificationRepository.findByUser_IdOrderByCreatedAtDesc(user.getId());
        for (UserNotification n : list) {
            n.setRead(true);
        }
        notificationRepository.saveAll(list);
        return Map.of("updated", true);
    }

    @PostMapping("/assistant")
    public Map<String, Object> askAssistant(@RequestBody Map<String, String> body) {
        User user = authUserHelper.requireCurrentUser();
        return aiService.answerDashboardAssistant(body.get("message"), user.getName());
    }
}
