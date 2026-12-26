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
    private final com.example.demo.security.CryptoService cryptoService;

    public ProfileService(
            UserRepository userRepository,
            UserProfileRepository userProfileRepository,
            InterviewSessionRepository interviewSessionRepository,
            InterviewReportRepository interviewReportRepository,
            CodingService codingService,
            com.example.demo.security.CryptoService cryptoService
    ) {
        this.userRepository = userRepository;
        this.userProfileRepository = userProfileRepository;
        this.interviewSessionRepository = interviewSessionRepository;
        this.interviewReportRepository = interviewReportRepository;
        this.codingService = codingService;
        this.cryptoService = cryptoService;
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
        if (body.containsKey("avatarUrl")) {
            String av = str(body.get("avatarUrl"));
            // Allow empty string (remove photo) or safe image data URL / https URL under ~2.8MB
            if (av.isEmpty() || ((av.startsWith("data:image/") || av.startsWith("https://")) && av.length() <= 3_000_000)) {
                up.setAvatarUrl(av.isEmpty() ? null : av);
            }
        }

        if (body.get("skills") instanceof List<?> skillsList) {
            up.setSkills(String.join(", ", skillsList.stream().map(String::valueOf).toList()));
        } else if (body.get("skills") instanceof String skillsStr) {
            up.setSkills(skillsStr);
        }

        userProfileRepository.save(up);
        return toProfileMap(user, up);
    }

    public boolean verifyCurrentPassword(User user, String currentPassword) {
        if (currentPassword == null || currentPassword.isEmpty()) return false;
        return cryptoService.verifyPassword(currentPassword, user.getPasswordHash());
    }

    @Transactional
    public void changePassword(User user, String currentPassword, String newPassword) {
        if (!verifyCurrentPassword(user, currentPassword)) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST, "Current password is incorrect.");
        }
        if (newPassword == null || !newPassword.matches("^(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{6,}$")) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST,
                    "Password must be at least 6 characters and include at least 1 uppercase letter, 1 number, and 1 special symbol (e.g., Abc@123).");
        }
        if (cryptoService.verifyPassword(newPassword, user.getPasswordHash())) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST, "New password must be different from your current password.");
        }
        user.setPasswordHash(cryptoService.hashPassword(newPassword));
        userRepository.save(user);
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
        m.put("avatarUrl", up.getAvatarUrl() != null ? up.getAvatarUrl() : "");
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
        List<Double> techScores = new ArrayList<>();
        List<Double> probScores = new ArrayList<>();
        List<Double> commScores = new ArrayList<>();
        for (InterviewSession s : sessions) {
            interviewReportRepository.findBySessionId(s.getId())
                    .ifPresent(r -> {
                        if (r.getOverallScore() != null) scores.add(r.getOverallScore());
                        if (r.getTechnicalScore() != null) techScores.add(r.getTechnicalScore());
                        if (r.getProblemSolvingScore() != null) probScores.add(r.getProblemSolvingScore());
                        if (r.getCommunicationScore() != null) commScores.add(r.getCommunicationScore());
                    });
        }
        int total = sessions.size();
        int avg = scores.isEmpty() ? 0 : (int) Math.round(scores.stream().mapToDouble(Double::doubleValue).average().orElse(0));
        int best = scores.isEmpty() ? 0 : (int) Math.round(scores.stream().mapToDouble(Double::doubleValue).max().orElse(0));
        int techAvg = techScores.isEmpty() ? avg : (int) Math.round(techScores.stream().mapToDouble(Double::doubleValue).average().orElse(avg));
        int probAvg = probScores.isEmpty() ? avg : (int) Math.round(probScores.stream().mapToDouble(Double::doubleValue).average().orElse(avg));
        int commAvg = commScores.isEmpty() ? avg : (int) Math.round(commScores.stream().mapToDouble(Double::doubleValue).average().orElse(avg));
        int delta = scores.size() >= 2 ? (int) Math.round(scores.get(0) - scores.get(scores.size() - 1)) : 0;

        List<Map<String, Object>> history = new ArrayList<>();
        int idx = 1;
        List<Double> rev = new ArrayList<>(scores);
        Collections.reverse(rev);
        for (Double sc : rev) {
            history.add(Map.of("session", "Mock " + idx++, "score", Math.round(sc)));
        }

        return Map.of(
                "totalInterviews", total,
                "averageScore", avg,
                "bestScore", best,
                "interviewReadiness", avg,
                "delta", delta,
                "breakdown", List.of(
                        Map.of("label", "Technical Mastery", "score", techAvg, "color", "#8b5cf6"),
                        Map.of("label", "Problem-Solving Depth", "score", probAvg, "color", "#0ea5e9"),
                        Map.of("label", "Communication Clarity", "score", commAvg, "color", "#10b981"),
                        Map.of("label", "Overall Session Avg", "score", avg, "color", "#f59e0b")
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
