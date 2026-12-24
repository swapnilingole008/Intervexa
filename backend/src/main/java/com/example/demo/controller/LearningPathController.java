package com.example.demo.controller;

import java.util.*;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import com.example.demo.Entity.*;
import com.example.demo.repository.*;
import com.example.demo.service.AuthUserHelper;
import com.example.demo.service.CodingService;

@RestController
@RequestMapping("/api/learning-path")
public class LearningPathController {

    private final AuthUserHelper authUserHelper;
    private final LearningTrackRepository trackRepository;
    private final TrackEnrollmentRepository enrollmentRepository;
    private final WeeklyMilestoneRepository milestoneRepository;
    private final CodingSubmissionRepository submissionRepository;
    private final CodingService codingService;

    public LearningPathController(
            AuthUserHelper authUserHelper,
            LearningTrackRepository trackRepository,
            TrackEnrollmentRepository enrollmentRepository,
            WeeklyMilestoneRepository milestoneRepository,
            CodingSubmissionRepository submissionRepository,
            CodingService codingService
    ) {
        this.authUserHelper = authUserHelper;
        this.trackRepository = trackRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.milestoneRepository = milestoneRepository;
        this.submissionRepository = submissionRepository;
        this.codingService = codingService;
    }

    @GetMapping
    public Map<String, Object> getLearningPath() {
        User user = authUserHelper.requireCurrentUser();

        Set<Long> solvedIds = submissionRepository.findByUser_IdOrderBySubmittedAtDesc(user.getId()).stream()
                .filter(s -> "Accepted".equalsIgnoreCase(s.getStatus()))
                .map(s -> s.getProblem().getId())
                .collect(Collectors.toSet());

        Map<Long, TrackEnrollment> enrollmentsByTrack = enrollmentRepository.findByUser_Id(user.getId()).stream()
                .collect(Collectors.toMap(e -> e.getTrack().getId(), e -> e));

        List<Map<String, Object>> tracks = trackRepository.findAll().stream().map(t -> {
            TrackEnrollment enr = enrollmentsByTrack.get(t.getId());
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", t.getSlug());
            m.put("title", t.getTitle());
            m.put("category", t.getCategory());
            m.put("level", t.getLevel());
            m.put("duration", t.getDuration());
            m.put("modulesCount", t.getModulesCount());
            m.put("problemsCount", t.getProblemsCount());
            m.put("enrolled", enr != null);
            m.put("progress", enr != null ? enr.getProgress() : 0);
            m.put("rating", t.getRating());
            m.put("students", t.getStudents());
            m.put("companies", codingService.readJsonList(t.getCompaniesJson()));
            m.put("color", t.getColor());
            m.put("badge", t.getBadge());
            m.put("description", t.getDescription());
            m.put("highlights", codingService.readJsonList(t.getHighlightsJson()));
            return m;
        }).toList();

        List<Map<String, Object>> curriculum = buildCurriculumWithUserProgress(solvedIds);

        List<Map<String, Object>> weeklyPlan = milestoneRepository.findByUser_IdOrderBySortOrderAsc(user.getId())
                .stream()
                .map(w -> Map.<String, Object>of(
                        "id", w.getId(),
                        "day", w.getDayLabel(),
                        "task", w.getTaskTitle(),
                        "category", w.getCategory(),
                        "completed", w.isCompleted()
                ))
                .toList();

        Map<String, Object> stats = codingService.getStatistics(user);
        List<Long> curriculumIds = List.of(1L, 2L, 3L, 4L, 6L, 7L, 11L, 10L, 12L, 9L);
        int totalCurriculumProbs = curriculumIds.size();
        int cleared = (int) curriculumIds.stream()
                .filter(solvedIds::contains).count();
        int completionPct = totalCurriculumProbs == 0 ? 0 : Math.min(100, (int) Math.round((cleared * 100.0) / totalCurriculumProbs));

        return Map.of(
                "streak", stats.get("currentStreak"),
                "completionPct", completionPct,
                "clearedProblems", cleared,
                "totalProblems", totalCurriculumProbs,
                "hoursInvested", String.format(Locale.US, "%.1fh", 4.5 + (cleared * 2.5)),
                "tracks", tracks,
                "curriculum", curriculum,
                "weeklyPlan", weeklyPlan
        );
    }

    @PostMapping("/tracks/{slug}/enroll")
    @Transactional
    public Map<String, Object> enrollTrack(@PathVariable String slug) {
        User user = authUserHelper.requireCurrentUser();
        LearningTrack track = trackRepository.findBySlug(slug)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Track not found"));
        if (enrollmentRepository.findByUser_IdAndTrack_Id(user.getId(), track.getId()).isEmpty()) {
            enrollmentRepository.save(TrackEnrollment.builder().user(user).track(track).progress(0).build());
        }
        return Map.of("enrolled", true, "slug", slug, "title", track.getTitle());
    }

    @PatchMapping("/milestones/{id}/toggle")
    @Transactional
    public Map<String, Object> toggleMilestone(@PathVariable Long id) {
        User user = authUserHelper.requireCurrentUser();
        WeeklyMilestone m = milestoneRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Milestone not found"));
        if (!m.getUser().getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not authorized");
        }
        m.setCompleted(!m.isCompleted());
        milestoneRepository.save(m);
        return Map.of("id", m.getId(), "completed", m.isCompleted());
    }

    private List<Map<String, Object>> buildCurriculumWithUserProgress(Set<Long> solvedIds) {
        Map<String, Object> mod1 = module("m-1-1", "Arrays & Hashing Masterclass",
                "Frequency maps, prefix sums, and space-time complexity trade-offs.", "45 mins",
                "Arrays & Hashing Patterns", "Search: O(1) avg | Space: O(N)",
                "Use hash maps to trade space for O(1) lookups when checking complements.",
                "Map<Integer, Integer> map = new HashMap<>();\nfor (int i = 0; i < nums.length; i++) {\n  if (map.containsKey(target - nums[i])) return new int[]{map.get(target - nums[i]), i};\n  map.put(nums[i], i);\n}",
                List.of(probRef(1L, "Two Sum", "Easy", solvedIds), probRef(2L, "Valid Anagram", "Easy", solvedIds)), false);

        Map<String, Object> mod2 = module("m-1-2", "Sliding Window & Substring Patterns",
                "Dynamically expanding and contracting contiguous windows for optimal O(N) scans.", "60 mins",
                "Sliding Window Technique", "Time: O(N) | Space: O(K)",
                "Expand right until invariant breaks, then advance left until valid again.",
                "int left = 0, maxLen = 0;\nSet<Character> seen = new HashSet<>();\nfor (int right = 0; right < s.length(); right++) {\n  while (seen.contains(s.charAt(right))) seen.remove(s.charAt(left++));\n  seen.add(s.charAt(right));\n  maxLen = Math.max(maxLen, right - left + 1);\n}",
                List.of(probRef(3L, "Longest Substring Without Repeating Characters", "Medium", solvedIds)), false);

        Map<String, Object> mod3 = module("m-2-1", "Monotonic Stacks & Valid Parentheses",
                "LIFO structure for bracket balancing and next greater element problems.", "40 mins",
                "Stack Balancing Pattern", "Time: O(N) | Space: O(N)",
                "Push expected closing brackets onto stack when matching opening brackets.",
                "Deque<Character> stack = new ArrayDeque<>();\nfor (char c : s.toCharArray()) {\n  if (c == '(') stack.push(')');\n  else if (stack.isEmpty() || stack.pop() != c) return false;\n}\nreturn stack.isEmpty();",
                List.of(probRef(4L, "Valid Parentheses", "Easy", solvedIds)), false);

        Map<String, Object> mod4 = module("m-2-2", "Linked List Pointer Manipulation",
                "In-place pointer reversal and fast/slow runner pointers.", "50 mins",
                "Linked List Reversal", "Time: O(N) | Space: O(1)",
                "Keep prev, curr, and next pointers and reverse links iteratively.",
                "ListNode prev = null, curr = head;\nwhile (curr != null) {\n  ListNode next = curr.next;\n  curr.next = prev; prev = curr; curr = next;\n}\nreturn prev;",
                List.of(probRef(6L, "Reverse Linked List", "Easy", solvedIds)), false);

        Map<String, Object> mod5 = module("m-2-3", "Binary Search & Monotonic Predicates",
                "Divide-and-conquer on rotated sorted ranges.", "55 mins",
                "Binary Search Template", "Time: O(log N) | Space: O(1)",
                "Compute mid = low + (high - low) / 2 to avoid integer overflow.",
                "while (low <= high) {\n  int mid = low + (high - low) / 2;\n  if (nums[mid] == target) return mid;\n  if (nums[mid] < target) low = mid + 1; else high = mid - 1;\n}",
                List.of(probRef(7L, "Search in Rotated Sorted Array", "Medium", solvedIds)), false);

        Map<String, Object> mod6 = module("m-2-4", "Trapping Rain Water & Two Pointers Hard",
                "Boundary tracking with left and right heights for elevation profiles.", "75 mins",
                "Two Pointers Trapping Pattern", "Time: O(N) | Space: O(1)",
                "Water trapped depends on min(maxLeft, maxRight) - height[i]. Advance smaller pointer.",
                "while (left < right) {\n  if (height[left] < height[right]) { leftMax = Math.max(leftMax, height[left]); ans += leftMax - height[left++]; }\n  else { rightMax = Math.max(rightMax, height[right]); ans += rightMax - height[right--]; }\n}",
                List.of(probRef(11L, "Trapping Rain Water", "Hard", solvedIds)), false);

        Map<String, Object> mod7 = module("m-3-1", "Matrix Graph BFS/DFS & Islands",
                "Multi-directional grid exploration and connected components.", "60 mins",
                "Grid DFS Pattern", "Time: O(M * N) | Space: O(M * N)",
                "Mark visited cells in-place to save visited set memory.",
                "void dfs(char[][] grid, int r, int c) {\n  if (r < 0 || c < 0 || r >= grid.length || c >= grid[0].length || grid[r][c] != '1') return;\n  grid[r][c] = '0';\n  dfs(grid, r+1, c); dfs(grid, r-1, c); dfs(grid, r, c+1); dfs(grid, r, c-1);\n}",
                List.of(probRef(10L, "Number of Islands", "Medium", solvedIds)), false);

        Map<String, Object> mod8 = module("m-3-2", "1D Dynamic Programming & Subproblems",
                "Identifying optimal substructure and overlapping subproblems with memoization.", "70 mins",
                "Dynamic Programming Memoization", "Time: O(N) | Space: O(1)",
                "Reduce DP table space to rolling variables when transitions only depend on i-1 and i-2.",
                "int prev1 = 1, prev2 = 1;\nfor (int i = 2; i <= n; i++) { int curr = prev1 + prev2; prev2 = prev1; prev1 = curr; }\nreturn prev1;",
                List.of(probRef(12L, "Climbing Stairs", "Easy", solvedIds), probRef(9L, "Coin Change", "Medium", solvedIds)), false);

        return List.of(
                stage(1, "Stage 1: Linear Data Structures & Two Pointers", List.of(mod1, mod2), false),
                stage(2, "Stage 2: Stacks, Linked Lists & Binary Search", List.of(mod3, mod4, mod5, mod6), false),
                stage(3, "Stage 3: Graph Traversal & Dynamic Programming", List.of(mod7, mod8), false),
                stage(4, "Stage 4: Live Mock Simulations & Onsite Readiness", List.of(
                        module("m-4-1", "FAANG 45-Minute Algorithmic Mock",
                                "Timed interview with AI Evaluator grading Big-O and communication.", "45 mins",
                                null, null, null, null, List.of(), true)
                ), true)
        );
    }

    private Map<String, Object> stage(int num, String title, List<Map<String, Object>> mods, boolean locked) {
        int totalMods = mods.size();
        long completedMods = mods.stream().filter(m -> Boolean.TRUE.equals(m.get("completed"))).count();
        int pct = locked ? 0 : (int) Math.round((completedMods * 100.0) / Math.max(1, totalMods));
        String status = locked ? "locked" : (pct == 100 ? "completed" : (pct > 0 ? "in-progress" : "up-next"));

        Map<String, Object> s = new LinkedHashMap<>();
        s.put("stageNumber", num);
        s.put("stageTitle", title);
        s.put("status", status);
        s.put("progress", pct);
        s.put("modules", mods);
        return s;
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> module(
            String id, String title, String desc, String dur,
            String csTitle, String csBigO, String csTakeaway, String csCode,
            List<Map<String, Object>> problems, boolean locked
    ) {
        long solvedCount = problems.stream().filter(p -> Boolean.TRUE.equals(p.get("solved"))).count();
        boolean completed = !locked && !problems.isEmpty() && solvedCount == problems.size();
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", id);
        m.put("title", title);
        m.put("description", desc);
        m.put("duration", dur);
        m.put("solvedCount", solvedCount);
        m.put("totalProblems", problems.size());
        m.put("completed", completed);
        m.put("active", !locked && !completed);
        m.put("locked", locked);
        m.put("problems", problems);
        if (csTitle != null) {
            m.put("cheatsheet", Map.of("title", csTitle, "bigO", csBigO, "takeaway", csTakeaway, "codeSnippet", csCode));
        }
        return m;
    }

    private Map<String, Object> probRef(Long id, String title, String diff, Set<Long> solvedIds) {
        return Map.of("id", id, "title", title, "difficulty", diff, "solved", solvedIds.contains(id));
    }
}
