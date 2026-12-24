package com.example.demo.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.example.demo.Entity.*;
import com.example.demo.repository.*;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

@Service
public class CodingService {

    public static final List<String> TOPICS = List.of(
            "Arrays", "Strings", "Hashing", "Binary Search", "Sorting",
            "Linked Lists", "Stacks", "Queues", "Trees", "Binary Search Trees",
            "Graphs", "Dynamic Programming", "Greedy Algorithms", "Backtracking",
            "Heaps", "Tries", "Bit Manipulation", "Sliding Window", "Two Pointers", "Recursion"
    );

    public static final List<String> COMPANIES = List.of(
            "Google", "Amazon", "Microsoft", "Meta", "Apple", "Adobe",
            "Uber", "Oracle", "Flipkart", "TCS", "Infosys", "Accenture"
    );

    private final CodingProblemRepository problemRepository;
    private final CodingSubmissionRepository submissionRepository;
    private final CodingBookmarkRepository bookmarkRepository;
    private final UserProblemCodeRepository userProblemCodeRepository;
    private final CodingContestRepository contestRepository;
    private final ContestRegistrationRepository contestRegistrationRepository;
    private final CodeExecutionService codeExecutionService;
    private final ObjectMapper objectMapper;

    public CodingService(
            CodingProblemRepository problemRepository,
            CodingSubmissionRepository submissionRepository,
            CodingBookmarkRepository bookmarkRepository,
            UserProblemCodeRepository userProblemCodeRepository,
            CodingContestRepository contestRepository,
            ContestRegistrationRepository contestRegistrationRepository,
            CodeExecutionService codeExecutionService,
            ObjectMapper objectMapper
    ) {
        this.problemRepository = problemRepository;
        this.submissionRepository = submissionRepository;
        this.bookmarkRepository = bookmarkRepository;
        this.userProblemCodeRepository = userProblemCodeRepository;
        this.contestRepository = contestRepository;
        this.contestRegistrationRepository = contestRegistrationRepository;
        this.codeExecutionService = codeExecutionService;
        this.objectMapper = objectMapper;
    }

    public Map<String, Object> getMeta() {
        List<Map<String, String>> companyMeta = List.of(
                Map.of("name", "Google", "color", "#4285F4"),
                Map.of("name", "Amazon", "color", "#FF9900"),
                Map.of("name", "Microsoft", "color", "#00A4EF"),
                Map.of("name", "Meta", "color", "#0866FF"),
                Map.of("name", "Apple", "color", "#A2AAAD"),
                Map.of("name", "Adobe", "color", "#FF0000"),
                Map.of("name", "Uber", "color", "#000000"),
                Map.of("name", "Oracle", "color", "#F80000"),
                Map.of("name", "Flipkart", "color", "#2874F0"),
                Map.of("name", "TCS", "color", "#EE3124"),
                Map.of("name", "Infosys", "color", "#007CC3"),
                Map.of("name", "Accenture", "color", "#A100FF")
        );
        return Map.of(
                "topics", TOPICS,
                "companies", COMPANIES,
                "companyMeta", companyMeta
        );
    }

    public Map<String, Object> getProblems(
            User user,
            String search,
            String difficulty,
            String topic,
            String company,
            String status,
            boolean bookmarksOnly,
            String sortBy,
            String sortOrder,
            int page,
            int pageSize
    ) {
        List<CodingProblem> all = problemRepository.findAll();
        List<CodingSubmission> userSubs = submissionRepository.findByUser_IdOrderBySubmittedAtDesc(user.getId());
        Set<Long> solvedIds = userSubs.stream()
                .filter(s -> "Accepted".equalsIgnoreCase(s.getStatus()))
                .map(s -> s.getProblem().getId())
                .collect(Collectors.toSet());
        Set<Long> bookmarkedIds = bookmarkRepository.findByUser_Id(user.getId()).stream()
                .map(b -> b.getProblem().getId())
                .collect(Collectors.toSet());

        List<Map<String, Object>> mapped = new ArrayList<>();
        for (CodingProblem p : all) {
            List<String> topics = readJsonList(p.getTopicsJson());
            List<String> companies = readJsonList(p.getCompaniesJson());
            boolean isSolved = solvedIds.contains(p.getId());
            boolean isBookmarked = bookmarkedIds.contains(p.getId());

            if (search != null && !search.isBlank()) {
                String q = search.trim().toLowerCase();
                boolean matchesTitle = p.getTitle().toLowerCase().contains(q);
                boolean matchesId = String.valueOf(p.getId()).equals(q);
                boolean matchesTopic = topics.stream().anyMatch(t -> t.toLowerCase().contains(q));
                if (!matchesTitle && !matchesId && !matchesTopic) continue;
            }
            if (difficulty != null && !"All".equalsIgnoreCase(difficulty)
                    && !p.getDifficulty().equalsIgnoreCase(difficulty)) continue;
            if (topic != null && !"All".equalsIgnoreCase(topic) && !topics.contains(topic)) continue;
            if (company != null && !"All".equalsIgnoreCase(company) && !companies.contains(company)) continue;
            if ("Solved".equalsIgnoreCase(status) && !isSolved) continue;
            if ("Unsolved".equalsIgnoreCase(status) && isSolved) continue;
            if (bookmarksOnly && !isBookmarked) continue;

            Map<String, Object> dto = toProblemSummaryMap(p, topics, companies, isSolved, isBookmarked);
            mapped.add(dto);
        }

        // Sorting
        Comparator<Map<String, Object>> cmp = (a, b) -> {
            if ("difficulty".equalsIgnoreCase(sortBy)) {
                Map<String, Integer> rank = Map.of("Easy", 1, "Medium", 2, "Hard", 3);
                int rA = rank.getOrDefault(String.valueOf(a.get("difficulty")), 2);
                int rB = rank.getOrDefault(String.valueOf(b.get("difficulty")), 2);
                return Integer.compare(rA, rB);
            }
            if ("acceptance".equalsIgnoreCase(sortBy)) {
                double accA = parseAcceptance(String.valueOf(a.get("acceptance")));
                double accB = parseAcceptance(String.valueOf(b.get("acceptance")));
                return Double.compare(accA, accB);
            }
            long idA = ((Number) a.get("id")).longValue();
            long idB = ((Number) b.get("id")).longValue();
            return Long.compare(idA, idB);
        };
        if ("desc".equalsIgnoreCase(sortOrder)) {
            cmp = cmp.reversed();
        }
        mapped.sort(cmp);

        int safePage = Math.max(1, page);
        int safeSize = Math.max(1, pageSize);
        int total = mapped.size();
        int fromIdx = Math.min((safePage - 1) * safeSize, total);
        int toIdx = Math.min(fromIdx + safeSize, total);
        int totalPages = Math.max(1, (int) Math.ceil((double) total / safeSize));

        return Map.of(
                "problems", mapped.subList(fromIdx, toIdx),
                "total", total,
                "page", safePage,
                "totalPages", totalPages
        );
    }

    public Map<String, Object> getProblemDetail(User user, Long problemId) {
        CodingProblem p = problemRepository.findById(problemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Problem not found"));

        List<CodingSubmission> subs = submissionRepository
                .findByUser_IdAndProblem_IdOrderBySubmittedAtDesc(user.getId(), problemId);
        boolean isSolved = subs.stream().anyMatch(s -> "Accepted".equalsIgnoreCase(s.getStatus()));
        boolean isBookmarked = bookmarkRepository.findByUser_IdAndProblem_Id(user.getId(), problemId).isPresent();

        Map<String, String> starterCode = readStarterCodeMap(p.getStarterCodeJson());
        Map<String, String> savedCode = new LinkedHashMap<>(starterCode);
        for (String lang : List.of("java", "python", "cpp", "javascript")) {
            userProblemCodeRepository.findByUser_IdAndProblem_IdAndLanguage(user.getId(), problemId, lang)
                    .ifPresent(upc -> savedCode.put(lang, upc.getCode()));
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", p.getId());
        result.put("title", p.getTitle());
        result.put("difficulty", p.getDifficulty());
        result.put("acceptance", p.getAcceptance());
        result.put("topics", readJsonList(p.getTopicsJson()));
        result.put("companies", readJsonList(p.getCompaniesJson()));
        result.put("likes", p.getLikes());
        result.put("isDaily", p.isDaily());
        result.put("solved", isSolved);
        result.put("bookmarked", isBookmarked);
        result.put("description", p.getDescription());
        result.put("inputFormat", p.getInputFormat());
        result.put("outputFormat", p.getOutputFormat());
        result.put("constraints", readJsonList(p.getConstraintsJson()));
        result.put("examples", readJsonMapList(p.getExamplesJson()));
        result.put("testCases", readJsonMapList(p.getTestCasesJson()));
        result.put("editorial", readJsonObject(p.getEditorialJson()));
        result.put("starterCode", starterCode);
        result.put("savedCode", savedCode);
        result.put("submissions", subs.stream().map(this::toSubmissionMap).toList());
        return result;
    }

    @Transactional
    public Map<String, Object> toggleBookmark(User user, Long problemId) {
        CodingProblem problem = problemRepository.findById(problemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Problem not found"));
        Optional<CodingBookmark> existing = bookmarkRepository.findByUser_IdAndProblem_Id(user.getId(), problemId);
        boolean bookmarked;
        if (existing.isPresent()) {
            bookmarkRepository.delete(existing.get());
            bookmarked = false;
        } else {
            bookmarkRepository.save(CodingBookmark.builder().user(user).problem(problem).build());
            bookmarked = true;
        }
        return Map.of("problemId", problemId, "bookmarked", bookmarked);
    }

    @Transactional
    public Map<String, Object> saveUserCode(User user, Long problemId, String language, String code) {
        CodingProblem problem = problemRepository.findById(problemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Problem not found"));
        UserProblemCode entry = userProblemCodeRepository
                .findByUser_IdAndProblem_IdAndLanguage(user.getId(), problemId, language)
                .orElse(UserProblemCode.builder().user(user).problem(problem).language(language).build());
        entry.setCode(code);
        userProblemCodeRepository.save(entry);
        return Map.of("saved", true, "problemId", problemId, "language", language);
    }

    public Map<String, Object> runCode(User user, Long problemId, String language, String code, String customInput) {
        CodingProblem p = problemRepository.findById(problemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Problem not found"));
        saveUserCode(user, problemId, language, code);

        // Always include all visible test cases; if a custom input is provided, append it as the final case (e.g. Case 4)
        List<Map<String, String>> cases = new ArrayList<>(readJsonMapList(p.getTestCasesJson()));
        if (customInput != null && !customInput.isBlank()) {
            Map<String, String> custom = new LinkedHashMap<>();
            custom.put("input", customInput.trim());
            custom.put("expected", "");
            cases.add(custom);
        }
        return codeExecutionService.execute(p, language, code, cases, false);
    }

    @Transactional
    public Map<String, Object> submitCode(User user, Long problemId, String language, String code) {
        CodingProblem p = problemRepository.findById(problemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Problem not found"));
        saveUserCode(user, problemId, language, code);

        List<Map<String, String>> allCases = new ArrayList<>();
        for (Map<String, String> tc : readJsonMapList(p.getTestCasesJson())) {
            Map<String, String> copy = new LinkedHashMap<>(tc);
            copy.put("hidden", "false");
            allCases.add(copy);
        }
        for (Map<String, String> htc : readJsonMapList(p.getHiddenTestCasesJson())) {
            Map<String, String> copy = new LinkedHashMap<>(htc);
            copy.put("hidden", "true");
            allCases.add(copy);
        }

        Map<String, Object> exec = codeExecutionService.execute(p, language, code, allCases, true);
        String status = String.valueOf(exec.getOrDefault("status", "Runtime Error"));
        int passed = ((Number) exec.getOrDefault("passedTestCases", 0)).intValue();
        int total = ((Number) exec.getOrDefault("totalTestCases", allCases.size())).intValue();
        boolean accepted = "Accepted".equalsIgnoreCase(status);

        CodingSubmission sub = CodingSubmission.builder()
                .user(user)
                .problem(p)
                .language(language)
                .status(status)
                .runtime(String.valueOf(exec.getOrDefault("runtime", "-")))
                .memory(String.valueOf(exec.getOrDefault("memory", "-")))
                .code(code)
                .totalTestCases(total)
                .passedTestCases(passed)
                .beatsRuntime(accepted ? "84.2%" : null)
                .beatsMemory(accepted ? "78.6%" : null)
                .submittedAt(LocalDateTime.now())
                .build();

        CodingSubmission saved = submissionRepository.save(sub);
        Map<String, Object> dto = new LinkedHashMap<>(toSubmissionMap(saved));
        dto.put("modelIntegrated", true);
        dto.put("results", exec.getOrDefault("results", List.of()));
        if (exec.containsKey("error")) {
            dto.put("error", exec.get("error"));
        }
        return dto;
    }

    public List<Map<String, Object>> getSubmissions(User user) {
        return submissionRepository.findByUser_IdOrderBySubmittedAtDesc(user.getId())
                .stream()
                .map(this::toSubmissionMap)
                .toList();
    }

    public Map<String, Object> getDailyChallenge(User user) {
        List<CodingProblem> all = problemRepository.findAll();
        if (all.isEmpty()) {
            return Map.of();
        }
        CodingProblem daily = all.stream().filter(CodingProblem::isDaily).findFirst().orElse(all.get(0));
        LocalDate today = LocalDate.now();
        boolean isCompleted = submissionRepository.findByUser_IdAndProblem_IdOrderBySubmittedAtDesc(user.getId(), daily.getId())
                .stream()
                .anyMatch(s -> "Accepted".equalsIgnoreCase(s.getStatus())
                        && s.getSubmittedAt().toLocalDate().equals(today));

        Map<String, Object> stats = getStatistics(user);
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("problem", toProblemSummaryMap(daily, readJsonList(daily.getTopicsJson()), readJsonList(daily.getCompaniesJson()), isCompleted, false));
        res.put("date", today.format(DateTimeFormatter.ofPattern("MMM dd, yyyy", Locale.US)));
        res.put("isCompleted", isCompleted);
        res.put("streak", stats.get("currentStreak"));
        return res;
    }

    public List<Map<String, Object>> getRecommendations(User user) {
        List<CodingProblem> all = problemRepository.findAll();
        Set<Long> solvedIds = submissionRepository.findByUser_IdOrderBySubmittedAtDesc(user.getId()).stream()
                .filter(s -> "Accepted".equalsIgnoreCase(s.getStatus()))
                .map(s -> s.getProblem().getId())
                .collect(Collectors.toSet());

        List<CodingProblem> candidates = all.stream()
                .filter(p -> !solvedIds.contains(p.getId()))
                .limit(4)
                .toList();
        if (candidates.isEmpty()) {
            candidates = all.stream().limit(4).toList();
        }

        List<String> reasons = List.of(
                "High FAANG frequency",
                "Strengthen Dynamic Programming",
                "Master Two Pointers",
                "Based on recent performance"
        );
        List<Map<String, Object>> out = new ArrayList<>();
        for (int i = 0; i < candidates.size(); i++) {
            CodingProblem p = candidates.get(i);
            Map<String, Object> m = toProblemSummaryMap(
                    p, readJsonList(p.getTopicsJson()), readJsonList(p.getCompaniesJson()),
                    solvedIds.contains(p.getId()), false
            );
            m.put("reason", reasons.get(i % reasons.size()));
            m.put("relevance", 95 - i * 4);
            out.add(m);
        }
        return out;
    }

    public Map<String, Object> getStatistics(User user) {
        List<CodingProblem> allProblems = problemRepository.findAll();
        List<CodingSubmission> subs = submissionRepository.findByUser_IdOrderBySubmittedAtDesc(user.getId());
        List<CodingSubmission> accepted = subs.stream()
                .filter(s -> "Accepted".equalsIgnoreCase(s.getStatus()))
                .toList();
        Set<Long> solvedIds = accepted.stream()
                .map(s -> s.getProblem().getId())
                .collect(Collectors.toSet());

        int easyTotal = (int) allProblems.stream().filter(p -> "Easy".equalsIgnoreCase(p.getDifficulty())).count();
        int mediumTotal = (int) allProblems.stream().filter(p -> "Medium".equalsIgnoreCase(p.getDifficulty())).count();
        int hardTotal = (int) allProblems.stream().filter(p -> "Hard".equalsIgnoreCase(p.getDifficulty())).count();

        int easySolved = 0, mediumSolved = 0, hardSolved = 0;
        for (CodingProblem p : allProblems) {
            if (solvedIds.contains(p.getId())) {
                if ("Easy".equalsIgnoreCase(p.getDifficulty())) easySolved++;
                else if ("Medium".equalsIgnoreCase(p.getDifficulty())) mediumSolved++;
                else if ("Hard".equalsIgnoreCase(p.getDifficulty())) hardSolved++;
            }
        }

        double accPct = subs.isEmpty() ? 0.0 : ((double) accepted.size() / subs.size()) * 100.0;
        String acceptanceRate = String.format(Locale.US, "%.1f%%", accPct);

        // Compute streaks from actual unique accepted dates
        List<LocalDate> activeDates = accepted.stream()
                .map(s -> s.getSubmittedAt().toLocalDate())
                .distinct()
                .sorted()
                .toList();

        int longestStreak = 0;
        int run = 0;
        LocalDate prev = null;
        for (LocalDate d : activeDates) {
            if (prev == null || prev.plusDays(1).equals(d)) {
                run++;
            } else {
                run = 1;
            }
            longestStreak = Math.max(longestStreak, run);
            prev = d;
        }

        int currentStreak = 0;
        if (!activeDates.isEmpty()) {
            Set<LocalDate> dateSet = new HashSet<>(activeDates);
            LocalDate cursor = dateSet.contains(LocalDate.now()) ? LocalDate.now() : LocalDate.now().minusDays(1);
            if (!dateSet.contains(cursor)) {
                cursor = activeDates.get(activeDates.size() - 1);
            }
            while (dateSet.contains(cursor)) {
                currentStreak++;
                cursor = cursor.minusDays(1);
            }
        }

        return Map.of(
                "totalProblems", allProblems.size(),
                "solvedCount", solvedIds.size(),
                "easy", Map.of("solved", easySolved, "total", easyTotal, "percentage", easyTotal == 0 ? 0 : Math.round((easySolved * 100f) / easyTotal)),
                "medium", Map.of("solved", mediumSolved, "total", mediumTotal, "percentage", mediumTotal == 0 ? 0 : Math.round((mediumSolved * 100f) / mediumTotal)),
                "hard", Map.of("solved", hardSolved, "total", hardTotal, "percentage", hardTotal == 0 ? 0 : Math.round((hardSolved * 100f) / hardTotal)),
                "totalSubmissions", subs.size(),
                "acceptedSubmissions", accepted.size(),
                "acceptanceRate", acceptanceRate,
                "currentStreak", currentStreak,
                "longestStreak", longestStreak
        );
    }

    public List<Map<String, Object>> getTopicProgress(User user) {
        List<CodingProblem> allProblems = problemRepository.findAll();
        Set<Long> solvedIds = submissionRepository.findByUser_IdOrderBySubmittedAtDesc(user.getId()).stream()
                .filter(s -> "Accepted".equalsIgnoreCase(s.getStatus()))
                .map(s -> s.getProblem().getId())
                .collect(Collectors.toSet());

        List<Map<String, Object>> list = new ArrayList<>();
        for (String topic : TOPICS) {
            List<CodingProblem> matching = allProblems.stream()
                    .filter(p -> readJsonList(p.getTopicsJson()).contains(topic))
                    .toList();
            int total = matching.size();
            int solved = (int) matching.stream().filter(p -> solvedIds.contains(p.getId())).count();
            int pct = total == 0 ? 0 : (int) Math.round((solved * 100.0) / total);
            String level = pct >= 80 ? "Master" : pct >= 50 ? "Proficient" : pct >= 25 ? "Intermediate" : "Beginner";

            list.add(Map.of(
                    "topic", topic,
                    "total", total,
                    "solved", solved,
                    "percentage", pct,
                    "level", level
            ));
        }
        return list;
    }

    public List<Map<String, Object>> getContests(User user) {
        Set<Long> regContestIds = contestRegistrationRepository.findByUser_Id(user.getId()).stream()
                .map(r -> r.getContest().getId())
                .collect(Collectors.toSet());

        return contestRepository.findAll().stream().map(c -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", c.getSlug());
            m.put("dbId", c.getId());
            m.put("title", c.getTitle());
            m.put("date", c.getContestDate());
            m.put("time", c.getTimeWindow());
            m.put("duration", c.getDuration());
            m.put("problemCount", c.getProblemCount());
            m.put("status", c.getStatus());
            m.put("registered", regContestIds.contains(c.getId()) || "Completed".equalsIgnoreCase(c.getStatus()));
            m.put("registeredCount", c.getRegisteredCount() + (regContestIds.contains(c.getId()) ? 1 : 0));
            m.put("bannerColor", c.getBannerColor());
            m.put("userRank", c.getUserRank());
            m.put("totalParticipants", c.getTotalParticipants());
            m.put("userScore", c.getUserScore());
            m.put("finishTime", c.getFinishTime());
            return m;
        }).toList();
    }

    @Transactional
    public Map<String, Object> registerForContest(User user, String slug) {
        CodingContest contest = contestRepository.findBySlug(slug)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Contest not found"));
        if (contestRegistrationRepository.findByUser_IdAndContest_Id(user.getId(), contest.getId()).isEmpty()) {
            contestRegistrationRepository.save(ContestRegistration.builder().user(user).contest(contest).build());
        }
        return Map.of("registered", true, "contestId", slug);
    }

    public List<Map<String, Object>> getContestLeaderboard(User currentUser) {
        String currentHandle = currentUser.getName().toLowerCase().replace(" ", "_");
        return List.of(
                Map.of("rank", 1, "user", "tourist_gen", "country", "PL", "score", 18, "finishTime", "00:21:42"),
                Map.of("rank", 2, "user", "neal_wu", "country", "US", "score", 18, "finishTime", "00:24:15"),
                Map.of("rank", 3, "user", currentHandle, "country", "IN", "score", 12, "finishTime", "00:48:12", "isCurrentUser", true),
                Map.of("rank", 4, "user", "alex_weng", "country", "SG", "score", 12, "finishTime", "00:52:04"),
                Map.of("rank", 5, "user", "dev_arjun", "country", "IN", "score", 12, "finishTime", "00:58:33"),
                Map.of("rank", 6, "user", "chen_master", "country", "CN", "score", 7, "finishTime", "00:35:10")
        );
    }

    public Map<String, Object> getContributionHeatmap(User user, int year) {
        List<CodingSubmission> subs = submissionRepository.findByUser_IdOrderBySubmittedAtDesc(user.getId());
        Map<String, int[]> dailyCounts = new HashMap<>(); // [total, accepted]
        Map<String, Set<Long>> dailyProblems = new HashMap<>();

        for (CodingSubmission sub : subs) {
            if (sub.getSubmittedAt() != null && sub.getSubmittedAt().getYear() == year) {
                String dateKey = sub.getSubmittedAt().toLocalDate().toString();
                dailyCounts.computeIfAbsent(dateKey, k -> new int[2])[0]++;
                if ("Accepted".equalsIgnoreCase(sub.getStatus())) {
                    dailyCounts.get(dateKey)[1]++;
                    dailyProblems.computeIfAbsent(dateKey, k -> new HashSet<>()).add(sub.getProblem().getId());
                }
            }
        }

        LocalDate start = LocalDate.of(year, 1, 1);
        LocalDate end = LocalDate.of(year, 12, 31);
        int dayOfWeek = start.getDayOfWeek().getValue(); // 1=Mon..7=Sun
        LocalDate cur = start.minusDays(dayOfWeek - 1);

        List<List<Map<String, Object>>> weeks = new ArrayList<>();
        List<Map<String, Object>> currentWeek = new ArrayList<>();
        int totalContributions = 0;
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("EEE, MMM d, yyyy", Locale.US);

        while (!cur.isAfter(end) || !currentWeek.isEmpty()) {
            String key = cur.toString();
            boolean inYear = cur.getYear() == year;
            int[] counts = dailyCounts.getOrDefault(key, new int[]{0, 0});
            int acceptedCount = inYear ? counts[1] : 0;
            totalContributions += acceptedCount;

            int intensity = 0;
            if (acceptedCount >= 7) intensity = 4;
            else if (acceptedCount >= 4) intensity = 3;
            else if (acceptedCount >= 2) intensity = 2;
            else if (acceptedCount >= 1) intensity = 1;

            Map<String, Object> cell = new LinkedHashMap<>();
            cell.put("date", key);
            cell.put("formattedDate", cur.format(fmt));
            cell.put("count", acceptedCount);
            cell.put("totalSubmissions", inYear ? counts[0] : 0);
            cell.put("problemsSolved", inYear ? dailyProblems.getOrDefault(key, Set.of()).size() : 0);
            cell.put("intensity", intensity);
            cell.put("inYear", inYear);
            currentWeek.add(cell);

            if (currentWeek.size() == 7) {
                weeks.add(currentWeek);
                currentWeek = new ArrayList<>();
            }
            cur = cur.plusDays(1);
            if (cur.isAfter(end) && currentWeek.isEmpty()) break;
        }

        return Map.of(
                "year", year,
                "totalContributions", totalContributions,
                "weeks", weeks
        );
    }

    private Map<String, Object> toProblemSummaryMap(
            CodingProblem p, List<String> topics, List<String> companies, boolean solved, boolean bookmarked
    ) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", p.getId());
        m.put("title", p.getTitle());
        m.put("difficulty", p.getDifficulty());
        m.put("acceptance", p.getAcceptance());
        m.put("topics", topics);
        m.put("companies", companies);
        m.put("likes", p.getLikes());
        m.put("isDaily", p.isDaily());
        m.put("solved", solved);
        m.put("bookmarked", bookmarked);
        return m;
    }

    private Map<String, Object> toSubmissionMap(CodingSubmission s) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", s.getId());
        m.put("problemId", s.getProblem().getId());
        m.put("problemTitle", s.getProblem().getTitle());
        m.put("difficulty", s.getProblem().getDifficulty());
        m.put("language", s.getLanguage());
        m.put("status", s.getStatus());
        m.put("runtime", s.getRuntime());
        m.put("memory", s.getMemory());
        m.put("timestamp", s.getSubmittedAt().toString());
        m.put("dateKey", s.getSubmittedAt().toLocalDate().toString());
        m.put("code", s.getCode());
        m.put("totalTestCases", s.getTotalTestCases());
        m.put("passedTestCases", s.getPassedTestCases());
        m.put("beatsRuntime", s.getBeatsRuntime());
        m.put("beatsMemory", s.getBeatsMemory());
        return m;
    }

    private double parseAcceptance(String s) {
        try {
            return Double.parseDouble(s.replace("%", "").trim());
        } catch (Exception e) {
            return 0.0;
        }
    }

    public List<String> readJsonList(String json) {
        if (json == null || json.isBlank()) return List.of();
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return List.of();
        }
    }

    public List<Map<String, String>> readJsonMapList(String json) {
        if (json == null || json.isBlank()) return List.of();
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return List.of();
        }
    }

    public Map<String, Object> readJsonObject(String json) {
        if (json == null || json.isBlank()) return Map.of();
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return Map.of();
        }
    }

    public Map<String, String> readStarterCodeMap(String json) {
        if (json == null || json.isBlank()) return Map.of();
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return Map.of();
        }
    }
}
