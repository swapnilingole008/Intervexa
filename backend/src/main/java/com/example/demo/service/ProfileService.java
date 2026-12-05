package com.example.demo.service;

import java.time.format.DateTimeFormatter;
import java.util.*;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.demo.Entity.*;
import com.example.demo.repository.*;

@Service
public class ProfileService {

    private final UserRepository userRepository;
    private final UserProfileRepository userProfileRepository;
    private final InterviewSessionRepository interviewSessionRepository;
    private final InterviewReportRepository interviewReportRepository;
    private final CodingService codingService;

    public ProfileService(
            UserRepository userRepository,
            UserProfileRepository userProfileRepository,
            InterviewSessionRepository interviewSessionRepository,
            InterviewReportRepository interviewReportRepository,
            CodingService codingService
    ) {
        this.userRepository = userRepository;
        this.userProfileRepository = userProfileRepository;
        this.interviewSessionRepository = interviewSessionRepository;
        this.interviewReportRepository = interviewReportRepository;
        this.codingService = codingService;
    }

    public Map<String, Object> getFullProfile(User user, int year) {
        UserProfile up = userProfileRepository.findByUser_Id(user.getId())
                .orElseGet(() -> createDefaultProfile(user));

        Map<String, Object> profileMap = toProfileMap(user, up);
        int completion = calculateCompletion(profileMap);
        Map<String, Object> codingStats = codingService.getStatistics(user);
        int totalProblems = ((Number) codingStats.get("totalProblems")).intValue();
        int solvedCount = ((Number) codingStats.get("solvedCount")).intValue();

        Map<String, Object> enrichedStats = new LinkedHashMap<>(codingStats);
        enrichedStats.put("totalAvailable", totalProblems);
        enrichedStats.put("overallPercentage", totalProblems == 0 ? 0 : Math.round((solvedCount * 100f) / totalProblems));

        Map<String, Object> heatmap = codingService.getContributionHeatmap(user, year);
        List<Map<String, Object>> topicSkills = codingService.getTopicProgress(user).stream().limit(10).toList();
        Map<String, Object> interviewPerf = buildInterviewPerformance(user);
        List<Map<String, Object>> achievements = buildAchievements(solvedCount, codingStats, interviewPerf);
        List<Map<String, Object>> recentActivities = buildRecentActivity(user);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("profile", profileMap);
        result.put("completion", completion);
        result.put("codingStats", enrichedStats);
        result.put("heatmap", heatmap);
        result.put("topicSkills", topicSkills);
        result.put("interviewPerformance", interviewPerf);
        result.put("achievements", achievements);
        result.put("recentActivities", recentActivities);
        return result;
    }

    @Transactional
    public Map<String, Object> updateProfile(User user, Map<String, Object> body) {
        if (body.get("name") instanceof String n && !n.isBlank()) {
            user.setName(n.trim());
            userRepository.save(user);
        }

        UserProfile up = userProfileRepository.findByUser_Id(user.getId())
                .orElseGet(() -> createDefaultProfile(user));

        if (body.containsKey("headline")) up.setHeadline(str(body.get("headline")));
        if (body.containsKey("bio")) up.setBio(str(body.get("bio")));
        if (body.containsKey("location")) up.setLocation(str(body.get("location")));
        if (body.containsKey("linkedin")) up.setLinkedin(str(body.get("linkedin")));
        if (body.containsKey("github")) up.setGithub(str(body.get("github")));
        if (body.containsKey("portfolio")) up.setPortfolio(str(body.get("portfolio")));
        if (body.containsKey("phone")) up.setPhone(str(body.get("phone")));
        if (body.containsKey("education")) up.setEducation(str(body.get("education")));
        if (body.containsKey("branch")) up.setBranch(str(body.get("branch")));
        if (body.containsKey("experience")) up.setExperience(str(body.get("experience")));

        if (body.get("skills") instanceof List<?> skillsList) {
            up.setSkills(String.join(", ", skillsList.stream().map(String::valueOf).toList()));
        } else if (body.get("skills") instanceof String skillsStr) {
            up.setSkills(skillsStr);
        }

        userProfileRepository.save(up);
        return toProfileMap(user, up);
    }

    public UserProfile createDefaultProfile(User user) {
        String handle = user.getName().toLowerCase().replaceAll("[^a-z0-9]+", "_");
        String memberSince = user.getCreatedAt() != null
                ? user.getCreatedAt().format(DateTimeFormatter.ofPattern("MMMM yyyy", Locale.US))
                : "December 2026";
        UserProfile up = UserProfile.builder()
                .user(user)
                .username(handle)
                .headline("Full Stack Engineer & Distributed Systems Enthusiast")
                .bio("Preparing for software engineering interviews on Intervexa AI across DSA, System Design, and Behavioral rounds.")
                .location("India")
                .branch(user.getBranch() != null ? user.getBranch() : "Computer Science")
                .education(user.getCollege() != null ? user.getCollege() : "Engineering University")
                .skills("Java, Spring Boot, React.js, MySQL, Data Structures & Algorithms")
                .memberSince(memberSince)
                .build();
        return userProfileRepository.save(up);
    }

    private Map<String, Object> toProfileMap(User user, UserProfile up) {
        List<String> skillsList = up.getSkills() == null || up.getSkills().isBlank()
                ? List.of("Java", "Spring Boot", "React.js", "MySQL")
                : Arrays.stream(up.getSkills().split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", user.getId());
        m.put("name", user.getName());
        m.put("username", up.getUsername() != null ? up.getUsername() : user.getName().toLowerCase().replace(" ", "_"));
        m.put("email", user.getEmail());
        m.put("branch", up.getBranch() != null ? up.getBranch() : user.getBranch());
        m.put("college", user.getCollege());
        m.put("phone", up.getPhone() != null ? up.getPhone() : "");
        m.put("headline", up.getHeadline() != null ? up.getHeadline() : "Software Engineering Candidate");
        m.put("bio", up.getBio() != null ? up.getBio() : "");
        m.put("location", up.getLocation() != null ? up.getLocation() : "Not specified");
        m.put("linkedin", up.getLinkedin() != null ? up.getLinkedin() : "");
        m.put("github", up.getGithub() != null ? up.getGithub() : "");
        m.put("portfolio", up.getPortfolio() != null ? up.getPortfolio() : "");
        m.put("memberSince", up.getMemberSince() != null ? up.getMemberSince() : "2026");
        m.put("skills", skillsList);
        return m;
    }

    private int calculateCompletion(Map<String, Object> p) {
        List<String> keys = List.of("name", "headline", "bio", "email", "location", "linkedin", "github", "portfolio");
        long filled = keys.stream()
                .filter(k -> p.get(k) != null && !String.valueOf(p.get(k)).isBlank())
                .count();
        return (int) Math.round((filled * 100.0) / keys.size());
    }

    private Map<String, Object> buildInterviewPerformance(User user) {
        List<InterviewSession> sessions = interviewSessionRepository.findByUserIdOrderByStartedAtDesc(user.getId());
        List<Double> scores = new ArrayList<>();
        for (InterviewSession s : sessions) {
            interviewReportRepository.findBySessionId(s.getId())
                    .ifPresent(r -> {
                        if (r.getOverallScore() != null) scores.add(r.getOverallScore());
                    });
        }
        int total = sessions.size();
        int avg = scores.isEmpty() ? 84 : (int) Math.round(scores.stream().mapToDouble(Double::doubleValue).average().orElse(84));
        int best = scores.isEmpty() ? 94 : (int) Math.round(scores.stream().mapToDouble(Double::doubleValue).max().orElse(94));

        List<Map<String, Object>> history = new ArrayList<>();
        if (scores.isEmpty()) {
            history.add(Map.of("session", "Baseline", "score", 72));
            history.add(Map.of("session", "Current", "score", 87));
        } else {
            int idx = 1;
            List<Double> rev = new ArrayList<>(scores);
            Collections.reverse(rev);
            for (Double sc : rev) {
                history.add(Map.of("session", "Mock " + idx++, "score", Math.round(sc)));
            }
        }

        return Map.of(
                "totalInterviews", total,
                "averageScore", avg,
                "bestScore", best,
                "interviewReadiness", Math.min(98, Math.max(65, avg + 3)),
                "delta", 5,
                "breakdown", List.of(
                        Map.of("label", "Technical Mastery", "score", 88, "color", "#8b5cf6"),
                        Map.of("label", "System Design", "score", 78, "color", "#6366f1"),
                        Map.of("label", "Problem-Solving Depth", "score", 86, "color", "#0ea5e9"),
                        Map.of("label", "Communication Clarity", "score", 82, "color", "#10b981"),
                        Map.of("label", "Confidence & Poise", "score", 80, "color", "#f59e0b")
                ),
                "history", history
        );
    }

    private List<Map<String, Object>> buildAchievements(int solvedCount, Map<String, Object> codingStats, Map<String, Object> perf) {
        int longestStreak = ((Number) codingStats.get("longestStreak")).intValue();
        int interviews = ((Number) perf.get("totalInterviews")).intValue();
        int readiness = ((Number) perf.get("interviewReadiness")).intValue();

        return List.of(
                badge("first-blood", "First Blood", "Solved your first coding challenge", "Zap", "Bronze", "Milestone", "1 problem solved", solvedCount >= 1),
                badge("penta-solver", "Penta Solver", "Successfully solved 5 algorithmic challenges", "Award", "Silver", "Milestone", "5 problems solved", solvedCount >= 5),
                badge("deca-solver", "Deca Solver", "Mastered 10+ coding challenges", "Crown", "Gold", "Milestone", "10 problems solved", solvedCount >= 10),
                badge("weekly-warrior", "Weekly Warrior", "Maintained a 7-day coding streak", "Flame", "Silver", "Streak", "7-day streak", longestStreak >= 7),
                badge("mock-champion", "Mock Champion", "Completed AI technical mock interviews", "Video", "Gold", "Interview", "3+ mock interviews", interviews >= 3),
                badge("faang-ready", "FAANG Ready", "Reached Interview Readiness >= 85%", "Star", "Diamond", "Interview", "Readiness >= 85%", readiness >= 85)
        );
    }

    private Map<String, Object> badge(String id, String title, String desc, String icon, String tier, String cat, String criteria, boolean unlocked) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", id);
        m.put("title", title);
        m.put("desc", desc);
        m.put("icon", icon);
        m.put("tier", tier);
        m.put("category", cat);
        m.put("criteria", criteria);
        m.put("unlocked", unlocked);
        m.put("unlockedAt", unlocked ? "Unlocked" : null);
        return m;
    }

    private List<Map<String, Object>> buildRecentActivity(User user) {
        List<Map<String, Object>> items = new ArrayList<>();
        List<Map<String, Object>> subs = codingService.getSubmissions(user);
        for (Map<String, Object> sub : subs.stream().limit(3).toList()) {
            items.add(Map.of(
                    "id", "sub-" + sub.get("id"),
                    "type", "coding",
                    "title", "Submitted #" + sub.get("problemId") + " " + sub.get("problemTitle"),
                    "meta", sub.get("language") + " • " + sub.get("status") + " • " + sub.get("runtime"),
                    "time", String.valueOf(sub.get("dateKey")),
                    "icon", "Code2",
                    "badge", String.valueOf(sub.get("status")),
                    "badgeColor", "Accepted".equals(sub.get("status")) ? "emerald" : "amber"
            ));
        }
        List<InterviewSession> sessions = interviewSessionRepository.findByUserIdOrderByStartedAtDesc(user.getId());
        for (InterviewSession s : sessions.stream().limit(3).toList()) {
            Double sc = interviewReportRepository.findBySessionId(s.getId()).map(InterviewReport::getOverallScore).orElse(84.0);
            items.add(Map.of(
                    "id", "int-" + s.getId(),
                    "type", "interview",
                    "title", s.getTopic() + " (" + s.getDifficulty() + ")",
                    "meta", "Mode: " + s.getMode() + " • " + (s.getDurationMinutes() != null ? s.getDurationMinutes() + " mins" : "45 mins"),
                    "time", s.getStartedAt() != null ? s.getStartedAt().toLocalDate().toString() : "Recent",
                    "icon", "Video",
                    "badge", Math.round(sc) + "% Score",
                    "badgeColor", "purple"
            ));
        }
        return items;
    }

    private String str(Object o) {
        return o == null ? "" : String.valueOf(o);
    }
}
