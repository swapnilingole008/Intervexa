package com.example.demo.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.example.demo.Entity.*;
import com.example.demo.Entity.enums.DifficultyLevel;
import com.example.demo.Entity.enums.InterviewMode;
import com.example.demo.Entity.enums.SessionStatus;
import com.example.demo.repository.*;
import com.example.demo.security.CryptoService;

import tools.jackson.databind.ObjectMapper;

/**
 * Seeds initial reference data (Companies, Coding Problems, Contests, Learning Tracks,
 * and a Demo Account) into MySQL if the database is empty.
 */
@Component
public class DataSeeder implements CommandLineRunner {

    private final CompanyRepository companyRepository;
    private final JobDescriptionRepository jobDescriptionRepository;
    private final CodingProblemRepository codingProblemRepository;
    private final CodingContestRepository codingContestRepository;
    private final LearningTrackRepository learningTrackRepository;
    private final UserRepository userRepository;
    private final UserProfileRepository userProfileRepository;
    private final CodingSubmissionRepository codingSubmissionRepository;
    private final InterviewSessionRepository interviewSessionRepository;
    private final InterviewReportRepository interviewReportRepository;
    private final TrackEnrollmentRepository trackEnrollmentRepository;
    private final WeeklyMilestoneRepository weeklyMilestoneRepository;
    private final UserNotificationRepository notificationRepository;
    private final CryptoService cryptoService;
    private final ObjectMapper objectMapper;

    public DataSeeder(
            CompanyRepository companyRepository,
            JobDescriptionRepository jobDescriptionRepository,
            CodingProblemRepository codingProblemRepository,
            CodingContestRepository codingContestRepository,
            LearningTrackRepository learningTrackRepository,
            UserRepository userRepository,
            UserProfileRepository userProfileRepository,
            CodingSubmissionRepository codingSubmissionRepository,
            InterviewSessionRepository interviewSessionRepository,
            InterviewReportRepository interviewReportRepository,
            TrackEnrollmentRepository trackEnrollmentRepository,
            WeeklyMilestoneRepository weeklyMilestoneRepository,
            UserNotificationRepository notificationRepository,
            CryptoService cryptoService,
            ObjectMapper objectMapper
    ) {
        this.companyRepository = companyRepository;
        this.jobDescriptionRepository = jobDescriptionRepository;
        this.codingProblemRepository = codingProblemRepository;
        this.codingContestRepository = codingContestRepository;
        this.learningTrackRepository = learningTrackRepository;
        this.userRepository = userRepository;
        this.userProfileRepository = userProfileRepository;
        this.codingSubmissionRepository = codingSubmissionRepository;
        this.interviewSessionRepository = interviewSessionRepository;
        this.interviewReportRepository = interviewReportRepository;
        this.trackEnrollmentRepository = trackEnrollmentRepository;
        this.weeklyMilestoneRepository = weeklyMilestoneRepository;
        this.notificationRepository = notificationRepository;
        this.cryptoService = cryptoService;
        this.objectMapper = objectMapper;
    }

    @Override
    @Transactional
    public void run(String... args) throws Exception {
        seedCompanies();
        seedProblems();
        backfillProblemJudgeMeta();
        seedContests();
        seedTracks();
        seedDemoUser();
        seedAniketUser();
    }

    private void seedCompanies() {
        List<Company> desired = List.of(
                Company.builder().name("Google").website("https://careers.google.com").location("Mountain View, CA").description("#4285F4").build(),
                Company.builder().name("Microsoft").website("https://careers.microsoft.com").location("Redmond, WA").description("#00A4EF").build(),
                Company.builder().name("Amazon").website("https://amazon.jobs").location("Seattle, WA").description("#FF9900").build(),
                Company.builder().name("Meta").website("https://metacareers.com").location("Menlo Park, CA").description("#0866FF").build(),
                Company.builder().name("Infosys").website("https://infosys.com/careers").location("Bengaluru, IN").description("#007CC3").build(),
                Company.builder().name("TCS").website("https://tcs.com/careers").location("Mumbai, IN").description("#EE3124").build(),
                Company.builder().name("Accenture").website("https://accenture.com/careers").location("Dublin, IE").description("#A100FF").build(),
                Company.builder().name("Morgan Stanley").website("https://morganstanley.com/careers").location("New York, NY").description("#002B49").build(),
                Company.builder().name("JPMorgan").website("https://careers.jpmorgan.com").location("New York, NY").description("#0F4C81").build(),
                Company.builder().name("Cisco").website("https://jobs.cisco.com").location("San Jose, CA").description("#049FD9").build(),
                Company.builder().name("Adobe").website("https://careers.adobe.com").location("San Jose, CA").description("#FF0000").build()
        );
        Set<String> existingNames = new HashSet<>();
        companyRepository.findAll().forEach(c -> existingNames.add(c.getName().toLowerCase(Locale.ROOT)));
        for (Company c : desired) {
            if (existingNames.contains(c.getName().toLowerCase(Locale.ROOT))) continue;
            Company saved = companyRepository.save(c);
            jobDescriptionRepository.save(JobDescription.builder()
                    .company(saved)
                    .title("Software Development Engineer")
                    .description("Design, build, test, and scale reliable software systems and algorithms.")
                    .requiredSkills("Java, DSA, OOP, SQL, System Design, Communication")
                    .experienceYears(2)
                    .build());
        }
    }

    private void seedContests() {
        if (codingContestRepository.count() > 0) return;
        codingContestRepository.saveAll(List.of(
                CodingContest.builder()
                        .slug("weekly-412")
                        .title("Weekly Contest 412")
                        .contestDate("Sunday, Dec 13, 2026")
                        .timeWindow("8:00 AM - 9:30 AM IST")
                        .duration("90 Mins")
                        .problemCount(4)
                        .status("Upcoming")
                        .registeredCount(4892)
                        .bannerColor("from-purple-900/60 to-indigo-950/80")
                        .build(),
                CodingContest.builder()
                        .slug("biweekly-138")
                        .title("Biweekly Contest 138")
                        .contestDate("Saturday, Dec 19, 2026")
                        .timeWindow("8:00 PM - 9:30 PM IST")
                        .duration("90 Mins")
                        .problemCount(4)
                        .status("Upcoming")
                        .registeredCount(6120)
                        .bannerColor("from-indigo-900/60 to-blue-950/80")
                        .build(),
                CodingContest.builder()
                        .slug("weekly-411")
                        .title("Weekly Contest 411")
                        .contestDate("Nov 15, 2026")
                        .timeWindow("Completed")
                        .duration("90 Mins")
                        .problemCount(4)
                        .status("Completed")
                        .registeredCount(18450)
                        .userRank(421)
                        .totalParticipants(18450)
                        .userScore(12)
                        .finishTime("00:48:12")
                        .bannerColor("from-slate-900/80 to-purple-950/40")
                        .build()
        ));
    }

    private void seedTracks() {
        if (learningTrackRepository.count() > 0) return;
        learningTrackRepository.saveAll(List.of(
                LearningTrack.builder()
                        .slug("blind75")
                        .title("Blind 75 & FAANG Algorithmic Patterns")
                        .category("Algorithms & DSA")
                        .level("Intermediate")
                        .duration("35 Hours")
                        .modulesCount(8)
                        .problemsCount(75)
                        .rating(4.9)
                        .students(14200)
                        .companiesJson(toJson(List.of("Google", "Amazon", "Meta", "Microsoft")))
                        .color("#8b5cf6")
                        .description("The definitive collection of core algorithmic patterns. Master Two Pointers, Sliding Window, Trees, and Dynamic Programming.")
                        .highlightsJson(toJson(List.of("Two Pointers & Sliding Window", "Tree BFS & DFS Patterns", "DP State Transitions")))
                        .build(),
                LearningTrack.builder()
                        .slug("system-design")
                        .title("Distributed System Design for SDE II & III")
                        .category("System Design")
                        .level("Advanced")
                        .duration("24 Hours")
                        .modulesCount(6)
                        .problemsCount(18)
                        .rating(4.95)
                        .students(8900)
                        .companiesJson(toJson(List.of("Meta", "Uber", "Amazon", "Netflix")))
                        .color("#6366f1")
                        .description("Architect high-throughput, fault-tolerant backends. Caching layers, database sharding, CAP trade-offs, and microservices.")
                        .highlightsJson(toJson(List.of("Distributed Caching (Redis)", "Database Sharding & Replication", "Rate Limiters & Message Queues")))
                        .build(),
                LearningTrack.builder()
                        .slug("java-spring")
                        .title("Enterprise Java & Spring Boot Full-Stack")
                        .category("Language & Frameworks")
                        .level("Intermediate")
                        .duration("28 Hours")
                        .modulesCount(7)
                        .problemsCount(22)
                        .rating(4.8)
                        .students(11500)
                        .companiesJson(toJson(List.of("Microsoft", "Oracle", "Flipkart", "Adobe")))
                        .color("#10b981")
                        .description("Deep dive into modern Spring Boot, JPA/Hibernate performance, multithreading, Virtual Threads, and REST architecture.")
                        .highlightsJson(toJson(List.of("Spring Boot REST APIs", "JPA Optimization & Indexing", "Concurrency & Virtual Threads")))
                        .build(),
                LearningTrack.builder()
                        .slug("dp-mastery")
                        .title("Dynamic Programming & Recursion Sprint")
                        .category("Algorithms & DSA")
                        .level("Advanced")
                        .duration("20 Hours")
                        .modulesCount(5)
                        .problemsCount(30)
                        .rating(4.88)
                        .students(7800)
                        .companiesJson(toJson(List.of("Google", "Meta", "Flipkart")))
                        .color("#f59e0b")
                        .badge("AI Recommended")
                        .description("Demystify the hardest interview topic. 1D/2D memoization tables, Knapsack patterns, LCS, and interval dynamic programming.")
                        .highlightsJson(toJson(List.of("1D Fibonacci & Subarray Memo", "2D Grid Path Optimization", "Unbounded & 0/1 Knapsack Patterns")))
                        .build(),
                LearningTrack.builder()
                        .slug("amazon-leadership")
                        .title("Amazon Leadership Principles & STAR Storytelling")
                        .category("Behavioral & Leadership")
                        .level("All Levels")
                        .duration("12 Hours")
                        .modulesCount(4)
                        .problemsCount(24)
                        .rating(4.9)
                        .students(9300)
                        .companiesJson(toJson(List.of("Amazon")))
                        .color("#ff9900")
                        .description("Construct compelling behavioral stories using STAR method. Master Customer Obsession, Bias for Action, and Disagree & Commit.")
                        .highlightsJson(toJson(List.of("16 Leadership Principles Rubric", "STAR Framework Templates", "Conflict & Failure Handling")))
                        .build(),
                LearningTrack.builder()
                        .slug("frontend-architecture")
                        .title("Frontend System Design & Performance")
                        .category("Language & Frameworks")
                        .level("Intermediate")
                        .duration("18 Hours")
                        .modulesCount(5)
                        .problemsCount(16)
                        .rating(4.75)
                        .students(6400)
                        .companiesJson(toJson(List.of("Meta", "Apple", "Uber")))
                        .color("#0ea5e9")
                        .description("Scale enterprise web apps. DOM virtualization, Web Vitals optimization, state synchronization, and micro-frontends.")
                        .highlightsJson(toJson(List.of("React Rendering Lifecycle", "Virtual DOM & List Virtualization", "Offline-First Caching")))
                        .build()
        ));
    }

    private void seedProblems() {
        if (codingProblemRepository.count() > 0) return;

        List<CodingProblem> problems = List.of(
                buildProblem(1L, "Two Sum", "Easy", "52.4%",
                        List.of("Arrays", "Hashing"),
                        List.of("Google", "Amazon", "Meta", "Microsoft", "Apple", "Adobe"),
                        54200, false,
                        "Given an array of integers `nums` and an integer `target`, return indices of the two numbers such that they add up to `target`.\n\nYou may assume that each input would have **exactly one solution**, and you may not use the same element twice.",
                        "`nums`: array of integers, `target`: integer",
                        "array of two integers representing indices",
                        List.of("2 <= nums.length <= 10^4", "-10^9 <= nums[i] <= 10^9", "Only one valid answer exists."),
                        List.of(
                                Map.of("input", "nums = [2,7,11,15], target = 9", "output", "[0,1]", "explanation", "Because nums[0] + nums[1] == 9, we return [0, 1]."),
                                Map.of("input", "nums = [3,2,4], target = 6", "output", "[1,2]", "explanation", "nums[1] + nums[2] == 6, we return [1, 2].")
                        ),
                        List.of(
                                Map.of("input", "[2, 7, 11, 15]\n9", "expected", "[0, 1]"),
                                Map.of("input", "[3, 2, 4]\n6", "expected", "[1, 2]")
                        ),
                        "Store previously seen values and their indices in a hash map for O(N) time lookup.",
                        List.of(
                                Map.of("name", "Brute Force", "time", "O(N^2)", "space", "O(1)", "description", "Check all pairs with nested loops."),
                                Map.of("name", "One-Pass Hash Map", "time", "O(N)", "space", "O(N)", "description", "Lookup complement target - nums[i] in hash map.")
                        ),
                        starter("int[] twoSum(int[] nums, int target)", "def twoSum(self, nums: list[int], target: int) -> list[int]:", "vector<int> twoSum(vector<int>& nums, int target)", "var twoSum = function(nums, target)")
                ),
                buildProblem(2L, "Valid Anagram", "Easy", "64.1%",
                        List.of("Strings", "Hashing", "Sorting"),
                        List.of("Amazon", "Google", "Microsoft", "Uber"),
                        18900, false,
                        "Given two strings `s` and `t`, return `true` if `t` is an anagram of `s`, and `false` otherwise.",
                        "`s`: string, `t`: string",
                        "boolean (`true` or `false`)",
                        List.of("1 <= s.length, t.length <= 5 * 10^4", "s and t consist of lowercase English letters."),
                        List.of(
                                Map.of("input", "s = \"anagram\", t = \"nagaram\"", "output", "true", "explanation", "Both strings have identical character counts."),
                                Map.of("input", "s = \"rat\", t = \"car\"", "output", "false", "explanation", "Characters cannot be rearranged to match.")
                        ),
                        List.of(
                                Map.of("input", "\"anagram\"\n\"nagaram\"", "expected", "true"),
                                Map.of("input", "\"rat\"\n\"car\"", "expected", "false")
                        ),
                        "Count character frequencies using a 26-element array or hash map.",
                        List.of(Map.of("name", "Frequency Array", "time", "O(N)", "space", "O(1)", "description", "Increment counts for s, decrement for t.")),
                        starter("boolean isAnagram(String s, String t)", "def isAnagram(self, s: str, t: str) -> bool:", "bool isAnagram(string s, string t)", "var isAnagram = function(s, t)")
                ),
                buildProblem(3L, "Longest Substring Without Repeating Characters", "Medium", "34.8%",
                        List.of("Strings", "Sliding Window", "Hashing"),
                        List.of("Google", "Amazon", "Meta", "Microsoft", "Apple", "Adobe", "Uber", "Flipkart"),
                        38200, true,
                        "Given a string `s`, find the length of the **longest substring** without duplicate characters.",
                        "`s`: string",
                        "integer length of longest non-repeating substring",
                        List.of("0 <= s.length <= 5 * 10^4", "s consists of English letters, digits, symbols and spaces."),
                        List.of(
                                Map.of("input", "s = \"abcabcbb\"", "output", "3", "explanation", "The answer is \"abc\", with the length of 3."),
                                Map.of("input", "s = \"pwwkew\"", "output", "3", "explanation", "The answer is \"wke\", with the length of 3.")
                        ),
                        List.of(
                                Map.of("input", "\"abcabcbb\"", "expected", "3"),
                                Map.of("input", "\"bbbbb\"", "expected", "1"),
                                Map.of("input", "\"pwwkew\"", "expected", "3")
                        ),
                        "Maintain a dynamic sliding window [left, right] and store last seen indices.",
                        List.of(Map.of("name", "Sliding Window + Hash Map", "time", "O(N)", "space", "O(min(N, M))", "description", "Jump left pointer past last seen occurrence.")),
                        starter("int lengthOfLongestSubstring(String s)", "def lengthOfLongestSubstring(self, s: str) -> int:", "int lengthOfLongestSubstring(string s)", "var lengthOfLongestSubstring = function(s)")
                ),
                buildProblem(4L, "Valid Parentheses", "Easy", "40.9%",
                        List.of("Stacks", "Strings"),
                        List.of("Meta", "Amazon", "Google", "Microsoft", "Oracle", "TCS"),
                        24500, false,
                        "Given a string `s` containing just the characters `'('`, `')'`, `'{'`, `'}'`, `'['` and `']'`, determine if the input string is valid.",
                        "`s`: string containing bracket characters",
                        "boolean (`true` or `false`)",
                        List.of("1 <= s.length <= 10^4", "s consists of parentheses only ()[]{}"),
                        List.of(
                                Map.of("input", "s = \"()[]{}\"", "output", "true", "explanation", "All brackets match in order."),
                                Map.of("input", "s = \"(]\"", "output", "false", "explanation", "Mismatched closing bracket.")
                        ),
                        List.of(
                                Map.of("input", "\"()\"", "expected", "true"),
                                Map.of("input", "\"(]\"", "expected", "false")
                        ),
                        "Push opening brackets onto a LIFO stack and match closing brackets.",
                        List.of(Map.of("name", "Stack", "time", "O(N)", "space", "O(N)", "description", "Verify stack is empty at end.")),
                        starter("boolean isValid(String s)", "def isValid(self, s: str) -> bool:", "bool isValid(string s)", "var isValid = function(s)")
                ),
                buildProblem(5L, "Maximum Subarray (Kadane's Algorithm)", "Medium", "50.6%",
                        List.of("Arrays", "Dynamic Programming"),
                        List.of("Amazon", "Google", "Microsoft", "Apple", "Infosys"),
                        34100, false,
                        "Given an integer array `nums`, find the subarray with the largest sum, and return its sum.",
                        "`nums`: array of integers",
                        "integer maximum subarray sum",
                        List.of("1 <= nums.length <= 10^5", "-10^4 <= nums[i] <= 10^4"),
                        List.of(
                                Map.of("input", "nums = [-2,1,-3,4,-1,2,1,-5,4]", "output", "6", "explanation", "Subarray [4,-1,2,1] has sum 6.")
                        ),
                        List.of(
                                Map.of("input", "[-2, 1, -3, 4, -1, 2, 1, -5, 4]", "expected", "6"),
                                Map.of("input", "[5, 4, -1, 7, 8]", "expected", "23")
                        ),
                        "Kadane's Algorithm resets negative running sums at each index.",
                        List.of(Map.of("name", "Kadane's Algorithm", "time", "O(N)", "space", "O(1)", "description", "curSum = max(nums[i], curSum + nums[i])")),
                        starter("int maxSubArray(int[] nums)", "def maxSubArray(self, nums: list[int]) -> int:", "int maxSubArray(vector<int>& nums)", "var maxSubArray = function(nums)")
                ),
                buildProblem(6L, "Reverse Linked List", "Easy", "75.2%",
                        List.of("Linked Lists", "Recursion"),
                        List.of("Amazon", "Google", "Meta", "Microsoft", "Apple", "Accenture"),
                        21200, false,
                        "Given the `head` of a singly linked list, reverse the list, and return the reversed list.",
                        "`head`: ListNode of linked list",
                        "ListNode representing head of reversed linked list",
                        List.of("The number of nodes in the list is [0, 5000].", "-5000 <= Node.val <= 5000"),
                        List.of(
                                Map.of("input", "head = [1,2,3,4,5]", "output", "[5,4,3,2,1]", "explanation", "Reverse pointers sequentially.")
                        ),
                        List.of(
                                Map.of("input", "[1, 2, 3, 4, 5]", "expected", "[5, 4, 3, 2, 1]"),
                                Map.of("input", "[1, 2]", "expected", "[2, 1]")
                        ),
                        "Use three pointers (prev, curr, next) to reverse links in-place.",
                        List.of(Map.of("name", "Iterative 3-Pointers", "time", "O(N)", "space", "O(1)", "description", "Flip next pointers sequentially.")),
                        starter("ListNode reverseList(ListNode head)", "def reverseList(self, head):", "ListNode* reverseList(ListNode* head)", "var reverseList = function(head)")
                ),
                buildProblem(7L, "Search in Rotated Sorted Array", "Medium", "40.3%",
                        List.of("Binary Search", "Arrays"),
                        List.of("Meta", "Amazon", "Google", "Microsoft", "Uber", "Flipkart"),
                        25800, false,
                        "Given a rotated ascending array `nums` with distinct values and an integer `target`, return the index of `target` in `O(log n)` time, or `-1`.",
                        "`nums`: array of integers, `target`: integer",
                        "integer index or -1",
                        List.of("1 <= nums.length <= 5000", "All values of nums are unique."),
                        List.of(
                                Map.of("input", "nums = [4,5,6,7,0,1,2], target = 0", "output", "4", "explanation", "Target 0 is at index 4.")
                        ),
                        List.of(
                                Map.of("input", "[4, 5, 6, 7, 0, 1, 2]\n0", "expected", "4"),
                                Map.of("input", "[4, 5, 6, 7, 0, 1, 2]\n3", "expected", "-1")
                        ),
                        "At least one half around mid is always sorted; check which half contains target.",
                        List.of(Map.of("name", "Modified Binary Search", "time", "O(log N)", "space", "O(1)", "description", "Narrow search range by checking sorted half.")),
                        starter("int search(int[] nums, int target)", "def search(self, nums: list[int], target: int) -> int:", "int search(vector<int>& nums, int target)", "var search = function(nums, target)")
                ),
                buildProblem(8L, "Best Time to Buy and Sell Stock", "Easy", "54.5%",
                        List.of("Arrays", "Two Pointers", "Dynamic Programming"),
                        List.of("Amazon", "Microsoft", "Google", "Apple", "Meta", "TCS", "Infosys"),
                        31000, false,
                        "You are given an array `prices`. Maximize profit by choosing a single day to buy and a future day to sell.",
                        "`prices`: array of integers",
                        "integer maximum achievable profit",
                        List.of("1 <= prices.length <= 10^5", "0 <= prices[i] <= 10^4"),
                        List.of(
                                Map.of("input", "prices = [7,1,5,3,6,4]", "output", "5", "explanation", "Buy at 1, sell at 6 -> profit 5.")
                        ),
                        List.of(
                                Map.of("input", "[7, 1, 5, 3, 6, 4]", "expected", "5"),
                                Map.of("input", "[7, 6, 4, 3, 1]", "expected", "0")
                        ),
                        "Track running minimum buying price and best profit so far.",
                        List.of(Map.of("name", "One Pass Greedy", "time", "O(N)", "space", "O(1)", "description", "minPrice = min(minPrice, price); maxProfit = max(maxProfit, price - minPrice)")),
                        starter("int maxProfit(int[] prices)", "def maxProfit(self, prices: list[int]) -> int:", "int maxProfit(vector<int>& prices)", "var maxProfit = function(prices)")
                ),
                buildProblem(9L, "Coin Change", "Medium", "43.2%",
                        List.of("Dynamic Programming", "Queues"),
                        List.of("Amazon", "Google", "Meta", "Microsoft", "Uber"),
                        19800, false,
                        "Return the fewest number of coins needed to make up `amount`, or `-1` if impossible.",
                        "`coins`: array of integers, `amount`: integer",
                        "minimum number of coins or -1",
                        List.of("1 <= coins.length <= 12", "0 <= amount <= 10^4"),
                        List.of(
                                Map.of("input", "coins = [1,2,5], amount = 11", "output", "3", "explanation", "11 = 5 + 5 + 1")
                        ),
                        List.of(
                                Map.of("input", "[1, 2, 5]\n11", "expected", "3"),
                                Map.of("input", "[2]\n3", "expected", "-1")
                        ),
                        "Bottom-up DP table where dp[i] = min(dp[i - c] + 1).",
                        List.of(Map.of("name", "Bottom-Up DP", "time", "O(amount * coins.length)", "space", "O(amount)", "description", "Fill dp[0..amount] with min coin transitions.")),
                        starter("int coinChange(int[] coins, int amount)", "def coinChange(self, coins: list[int], amount: int) -> int:", "int coinChange(vector<int>& coins, int amount)", "var coinChange = function(coins, amount)")
                ),
                buildProblem(10L, "Number of Islands", "Medium", "58.4%",
                        List.of("Graphs", "Backtracking"),
                        List.of("Amazon", "Google", "Meta", "Microsoft", "Apple", "Oracle"),
                        22400, false,
                        "Given an `m x n` 2D binary grid of `'1'`s (land) and `'0'`s (water), return the number of islands.",
                        "`grid`: 2D char array",
                        "integer count of islands",
                        List.of("1 <= m, n <= 300", "grid[i][j] is '0' or '1'."),
                        List.of(
                                Map.of("input", "grid = [[\"1\",\"1\",\"0\"],[\"1\",\"1\",\"0\"],[\"0\",\"0\",\"1\"]]", "output", "2", "explanation", "Two connected components.")
                        ),
                        List.of(
                                Map.of("input", "[[\"1\",\"1\",\"1\",\"1\",\"0\"],[\"1\",\"1\",\"0\",\"1\",\"0\"],[\"1\",\"1\",\"0\",\"0\",\"0\"],[\"0\",\"0\",\"0\",\"0\",\"0\"]]", "expected", "1")
                        ),
                        "Flood-fill visited land cells with DFS/BFS when encountering '1'.",
                        List.of(Map.of("name", "Grid DFS", "time", "O(M * N)", "space", "O(M * N)", "description", "Sink island recursively.")),
                        starter("int numIslands(char[][] grid)", "def numIslands(self, grid: list[list[str]]) -> int:", "int numIslands(vector<vector<char>>& grid)", "var numIslands = function(grid)")
                ),
                buildProblem(11L, "Trapping Rain Water", "Hard", "61.2%",
                        List.of("Arrays", "Two Pointers", "Stacks", "Dynamic Programming"),
                        List.of("Google", "Meta", "Amazon", "Apple", "Microsoft"),
                        31200, false,
                        "Given `n` non-negative integers representing an elevation map where the width of each bar is `1`, compute how much water it can trap after raining.",
                        "`height`: array of integers",
                        "integer total units of trapped rain water",
                        List.of("n == height.length", "1 <= n <= 2 * 10^4"),
                        List.of(
                                Map.of("input", "height = [0,1,0,2,1,0,1,3,2,1,2,1]", "output", "6", "explanation", "6 units of rain water trapped.")
                        ),
                        List.of(
                                Map.of("input", "[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]", "expected", "6"),
                                Map.of("input", "[4, 2, 0, 3, 2, 5]", "expected", "9")
                        ),
                        "Track leftMax and rightMax with converging two pointers.",
                        List.of(Map.of("name", "Two Pointers", "time", "O(N)", "space", "O(1)", "description", "Advance pointer with smaller max boundary.")),
                        starter("int trap(int[] height)", "def trap(self, height: list[int]) -> int:", "int trap(vector<int>& height)", "var trap = function(height)")
                ),
                buildProblem(12L, "Climbing Stairs", "Easy", "53.1%",
                        List.of("Dynamic Programming", "Recursion"),
                        List.of("Amazon", "Google", "Adobe", "Apple", "TCS", "Accenture"),
                        21900, false,
                        "You are climbing a staircase. It takes `n` steps to reach the top. Each time you can climb `1` or `2` steps. In how many distinct ways can you climb to the top?",
                        "`n`: integer",
                        "integer distinct number of ways",
                        List.of("1 <= n <= 45"),
                        List.of(
                                Map.of("input", "n = 2", "output", "2", "explanation", "1+1 or 2"),
                                Map.of("input", "n = 3", "output", "3", "explanation", "1+1+1, 1+2, or 2+1")
                        ),
                        List.of(
                                Map.of("input", "2", "expected", "2"),
                                Map.of("input", "3", "expected", "3"),
                                Map.of("input", "5", "expected", "8")
                        ),
                        "Fibonacci state transition: ways(n) = ways(n-1) + ways(n-2).",
                        List.of(Map.of("name", "Rolling Fibonacci", "time", "O(N)", "space", "O(1)", "description", "Keep previous two counts.")),
                        starter("int climbStairs(int n)", "def climbStairs(self, n: int) -> int:", "int climbStairs(int n)", "var climbStairs = function(n)")
                )
        );
        codingProblemRepository.saveAll(problems);
    }

    private void seedDemoUser() {
        String demoEmail = "swapnil@intervexa.ai";
        if (userRepository.existsByEmail(demoEmail)) return;

        User demo = new User();
        demo.setName("Swapnil Ingole");
        demo.setEmail(demoEmail);
        demo.setPasswordHash(cryptoService.hashPassword("Demo@1234"));
        demo.setBranch("Computer Science");
        demo.setCollege("COEP Technological University");
        demo.setEmailVerified(true);
        demo = userRepository.save(demo);

        userProfileRepository.save(UserProfile.builder()
                .user(demo)
                .username("swapnil_ingole")
                .phone("+91-9876543210")
                .education("B.Tech Computer Science")
                .branch("Computer Science")
                .headline("Full Stack Engineer & Distributed Systems Enthusiast")
                .bio("Passionate software engineer building resilient distributed systems and scalable web applications. Preparing for senior backend roles.")
                .location("Pune, Maharashtra, India")
                .linkedin("https://linkedin.com/in/swapnil-ingole")
                .github("https://github.com/swapnil-ingole")
                .portfolio("https://swapnil-ingole.dev")
                .memberSince("August 2024")
                .skills("Java, Spring Boot, React.js, Distributed Systems, MySQL, Data Structures & Algorithms, Docker, AWS")
                .build());

        // Seed deterministic coding submissions across 2026
        List<CodingProblem> probs = codingProblemRepository.findAll();
        if (!probs.isEmpty()) {
            long[] solvedIds = {1L, 2L, 3L, 4L, 5L, 8L, 12L};
            String[] langs = {"java", "python", "cpp", "javascript"};
            LocalDate today = LocalDate.now();
            List<CodingSubmission> subs = new ArrayList<>();
            for (int dayOffset = 0; dayOffset < 180; dayOffset += 3) {
                LocalDate d = today.minusDays(dayOffset);
                int count = (dayOffset % 2 == 0) ? 2 : 1;
                for (int k = 0; k < count; k++) {
                    long pid = solvedIds[(dayOffset + k) % solvedIds.length];
                    CodingProblem p = probs.stream().filter(x -> x.getId().equals(pid)).findFirst().orElse(probs.get(0));
                    String lang = langs[(dayOffset + k) % langs.length];
                    boolean acc = (dayOffset + k) % 5 != 4;
                    subs.add(CodingSubmission.builder()
                            .user(demo)
                            .problem(p)
                            .language(lang)
                            .status(acc ? "Accepted" : "Wrong Answer")
                            .runtime(acc ? (22 + ((dayOffset + k) % 30)) + " ms" : "N/A")
                            .memory(acc ? "41.2 MB" : "N/A")
                            .code("// Accepted " + lang + " solution for " + p.getTitle())
                            .totalTestCases(5)
                            .passedTestCases(acc ? 5 : 3)
                            .beatsRuntime(acc ? "86.4%" : null)
                            .beatsMemory(acc ? "79.2%" : null)
                            .submittedAt(d.atTime(15, 30))
                            .build());
                }
            }
            codingSubmissionRepository.saveAll(subs);
        }

        // Seed past interview sessions & reports
        seedSession(demo, "Google SDE II Algorithms", DifficultyLevel.ADVANCED, InterviewMode.VOICE, 45, 88.0,
                "Algorithmic Big-O clarity and hash map optimization",
                "Edge-case dry run speed",
                "Practice 2D DP memoization transitions.", LocalDateTime.now().minusDays(3));
        seedSession(demo, "Meta Distributed Systems Round", DifficultyLevel.ADVANCED, InterviewMode.VOICE, 60, 79.0,
                "Database partitioning and schema normalization",
                "Proactive Redis caching strategies",
                "Mention distributed cache eviction policies earlier.", LocalDateTime.now().minusDays(7));
        seedSession(demo, "Amazon Behavioral & Leadership", DifficultyLevel.INTERMEDIATE, InterviewMode.TEXT, 35, 86.0,
                "Quantified STAR results for Customer Obsession",
                "Conciseness on follow-up probes",
                "Keep situation setup under 45 seconds.", LocalDateTime.now().minusDays(12));

        // Seed Track Enrollments
        final User demoUser = demo;
        learningTrackRepository.findBySlug("blind75").ifPresent(t ->
                trackEnrollmentRepository.save(TrackEnrollment.builder().user(demoUser).track(t).progress(68).build()));
        learningTrackRepository.findBySlug("system-design").ifPresent(t ->
                trackEnrollmentRepository.save(TrackEnrollment.builder().user(demoUser).track(t).progress(30).build()));

        // Seed Weekly Milestones
        weeklyMilestoneRepository.saveAll(List.of(
                WeeklyMilestone.builder().user(demo).dayLabel("Mon").taskTitle("Two Pointers & Trapping Rain Water").category("DSA").completed(true).sortOrder(1).build(),
                WeeklyMilestone.builder().user(demo).dayLabel("Tue").taskTitle("Review Monotonic Stack Cheatsheet").category("Review").completed(true).sortOrder(2).build(),
                WeeklyMilestone.builder().user(demo).dayLabel("Wed").taskTitle("Solve Number of Islands (Grid BFS/DFS)").category("DSA").completed(false).sortOrder(3).build(),
                WeeklyMilestone.builder().user(demo).dayLabel("Thu").taskTitle("Coin Change: Bottom-Up Tabulation").category("DP").completed(false).sortOrder(4).build(),
                WeeklyMilestone.builder().user(demo).dayLabel("Fri").taskTitle("System Design: Redis Caching Strategies").category("Architecture").completed(false).sortOrder(5).build(),
                WeeklyMilestone.builder().user(demo).dayLabel("Sat").taskTitle("Timed Google SDE II Mock Simulation").category("AI Mock").completed(false).sortOrder(6).build()
        ));

        // Seed Notifications
        notificationRepository.saveAll(List.of(
                UserNotification.builder().user(demo).message("Your Google SDE II Technical Interview report is ready").timeLabel("2h ago").isRead(false).build(),
                UserNotification.builder().user(demo).message("New learning path: Dynamic Programming Sprint recommended").timeLabel("Yesterday").isRead(false).build(),
                UserNotification.builder().user(demo).message("Weekly performance analytics summary available").timeLabel("2 days ago").isRead(true).build()
        ));
    }

    private void seedAniketUser() {
        String email = "anikebhujad06@gmail.com";
        if (userRepository.existsByEmail(email)) return;

        User user = new User();
        user.setName("Aniket Bhujad");
        user.setEmail(email);
        user.setPasswordHash(cryptoService.hashPassword("Test@123"));
        user.setBranch("Computer Science");
        user.setCollege("MIT Academy of Engineering");
        user.setEmailVerified(true);
        user = userRepository.save(user);

        userProfileRepository.save(UserProfile.builder()
                .user(user)
                .username("anikebhujad06")
                .education("B.Tech Computer Science")
                .branch("Computer Science")
                .headline("Software Engineering Candidate")
                .bio("Preparing for technical, system design, and behavioral interviews on Intervexa AI.")
                .location("Pune, Maharashtra, India")
                .memberSince("December 2026")
                .skills("Java, Spring Boot, React.js, MySQL, Data Structures & Algorithms")
                .build());

        final User savedUser = user;
        learningTrackRepository.findBySlug("blind75").ifPresent(t ->
                trackEnrollmentRepository.save(TrackEnrollment.builder().user(savedUser).track(t).progress(0).build()));

        weeklyMilestoneRepository.saveAll(List.of(
                WeeklyMilestone.builder().user(user).dayLabel("Mon").taskTitle("Solve Two Sum & Hashing Patterns").category("DSA").completed(false).sortOrder(1).build(),
                WeeklyMilestone.builder().user(user).dayLabel("Tue").taskTitle("Review Sliding Window Cheatsheet").category("Review").completed(false).sortOrder(2).build(),
                WeeklyMilestone.builder().user(user).dayLabel("Wed").taskTitle("Take a Live AI Technical Mock").category("AI Mock").completed(false).sortOrder(3).build()
        ));

        notificationRepository.save(UserNotification.builder()
                .user(user)
                .message("Welcome to Intervexa AI! Your account is verified and ready for live mock interviews.")
                .timeLabel("Just now")
                .isRead(false)
                .build());
    }

    private void seedSession(User user, String topic, DifficultyLevel diff, InterviewMode mode,
                             int mins, double score, String str, String weak, String rec, LocalDateTime at) {
        InterviewSession s = new InterviewSession();
        s.setUser(user);
        s.setTopic(topic);
        s.setDifficulty(diff);
        s.setMode(mode);
        s.setDurationMinutes(mins);
        s.setTotalQuestions(5);
        s.setStatus(SessionStatus.COMPLETED);
        s.setStartedAt(at);
        s.setCompletedAt(at.plusMinutes(mins));
        s = interviewSessionRepository.save(s);

        InterviewReport r = new InterviewReport();
        r.setSession(s);
        r.setOverallScore(score);
        r.setQuestionsAttempted(5);
        r.setStrengths(str);
        r.setWeaknesses(weak);
        r.setRecommendations(rec);
        interviewReportRepository.save(r);
    }

    private CodingProblem buildProblem(
            Long id, String title, String difficulty, String acceptance,
            List<String> topics, List<String> companies, int likes, boolean isDaily,
            String desc, String inFmt, String outFmt, List<String> constraints,
            List<Map<String, String>> examples, List<Map<String, String>> testCases,
            String intuition, List<Map<String, String>> approaches, Map<String, String> starterCode
    ) {
        return CodingProblem.builder()
                .id(id)
                .title(title)
                .difficulty(difficulty)
                .acceptance(acceptance)
                .topicsJson(toJson(topics))
                .companiesJson(toJson(companies))
                .likes(likes)
                .isDaily(isDaily)
                .description(desc)
                .inputFormat(inFmt)
                .outputFormat(outFmt)
                .constraintsJson(toJson(constraints))
                .examplesJson(toJson(examples))
                .testCasesJson(toJson(testCases))
                .editorialJson(toJson(Map.of("intuition", intuition, "approaches", approaches)))
                .starterCodeJson(toJson(starterCode))
                .build();
    }

    private Map<String, String> starter(String javaSig, String pySig, String cppSig, String jsSig) {
        Map<String, String> m = new LinkedHashMap<>();
        m.put("java", "class Solution {\n    public " + javaSig + " {\n        // Write your solution here\n        \n    }\n}");
        m.put("python", "class Solution:\n    " + pySig + "\n        # Write your solution here\n        pass\n");
        m.put("cpp", "#include <vector>\n#include <string>\nusing namespace std;\n\nclass Solution {\npublic:\n    " + cppSig + " {\n        // Write your solution here\n        \n    }\n};");
        m.put("javascript", jsSig + " {\n    // Write your solution here\n    \n};");
        return m;
    }

    private String toJson(Object obj) {
        try {
            return objectMapper.writeValueAsString(obj);
        } catch (Exception e) {
            return "[]";
        }
    }

    private void backfillProblemJudgeMeta() {
        Map<Long, Map<String, Object>> metas = Map.ofEntries(
                Map.entry(1L, Map.of("method", "twoSum", "params", List.of("int[]", "int"), "returnType", "int[]")),
                Map.entry(2L, Map.of("method", "isAnagram", "params", List.of("String", "String"), "returnType", "boolean")),
                Map.entry(3L, Map.of("method", "lengthOfLongestSubstring", "params", List.of("String"), "returnType", "int")),
                Map.entry(4L, Map.of("method", "isValid", "params", List.of("String"), "returnType", "boolean")),
                Map.entry(5L, Map.of("method", "maxSubArray", "params", List.of("int[]"), "returnType", "int")),
                Map.entry(6L, Map.of("method", "reverseList", "params", List.of("ListNode"), "returnType", "ListNode")),
                Map.entry(7L, Map.of("method", "search", "params", List.of("int[]", "int"), "returnType", "int")),
                Map.entry(8L, Map.of("method", "maxProfit", "params", List.of("int[]"), "returnType", "int")),
                Map.entry(9L, Map.of("method", "coinChange", "params", List.of("int[]", "int"), "returnType", "int")),
                Map.entry(10L, Map.of("method", "numIslands", "params", List.of("char[][]"), "returnType", "int")),
                Map.entry(11L, Map.of("method", "trap", "params", List.of("int[]"), "returnType", "int")),
                Map.entry(12L, Map.of("method", "climbStairs", "params", List.of("int"), "returnType", "int"))
        );

        Map<Long, List<Map<String, String>>> hiddenCases = Map.ofEntries(
                Map.entry(1L, List.of(
                        Map.of("input", "[3, 3]\n6", "expected", "[0, 1]"),
                        Map.of("input", "[-1, -2, -3, -4, -5]\n-8", "expected", "[2, 4]")
                )),
                Map.entry(2L, List.of(
                        Map.of("input", "\"aacc\"\n\"ccac\"", "expected", "false"),
                        Map.of("input", "\"listen\"\n\"silent\"", "expected", "true")
                )),
                Map.entry(3L, List.of(
                        Map.of("input", "\"\"\n", "expected", "0"),
                        Map.of("input", "\"dvdf\"", "expected", "3")
                )),
                Map.entry(4L, List.of(
                        Map.of("input", "\"{[]}\"", "expected", "true"),
                        Map.of("input", "\"([)]\"", "expected", "false")
                )),
                Map.entry(5L, List.of(
                        Map.of("input", "[1]", "expected", "1"),
                        Map.of("input", "[-3, -2, -5]", "expected", "-2")
                )),
                Map.entry(6L, List.of(
                        Map.of("input", "[]", "expected", "[]"),
                        Map.of("input", "[42]", "expected", "[42]")
                )),
                Map.entry(7L, List.of(
                        Map.of("input", "[1]\n0", "expected", "-1"),
                        Map.of("input", "[6, 7, 1, 2, 3, 4, 5]\n6", "expected", "0")
                )),
                Map.entry(8L, List.of(
                        Map.of("input", "[2, 4, 1]", "expected", "2"),
                        Map.of("input", "[1, 2, 3, 4, 5]", "expected", "4")
                )),
                Map.entry(9L, List.of(
                        Map.of("input", "[1]\n0", "expected", "0"),
                        Map.of("input", "[1, 3, 4]\n6", "expected", "2")
                )),
                Map.entry(10L, List.of(
                        Map.of("input", "[[\"1\",\"1\",\"0\",\"0\",\"0\"],[\"1\",\"1\",\"0\",\"0\",\"0\"],[\"0\",\"0\",\"1\",\"0\",\"0\"],[\"0\",\"0\",\"0\",\"1\",\"1\"]]", "expected", "3")
                )),
                Map.entry(11L, List.of(
                        Map.of("input", "[2, 0, 2]", "expected", "2"),
                        Map.of("input", "[1, 2, 3]", "expected", "0")
                )),
                Map.entry(12L, List.of(
                        Map.of("input", "1", "expected", "1"),
                        Map.of("input", "10", "expected", "89")
                ))
        );

        for (CodingProblem p : codingProblemRepository.findAll()) {
            boolean dirty = false;
            if ((p.getJudgeMetaJson() == null || p.getJudgeMetaJson().isBlank()) && metas.containsKey(p.getId())) {
                p.setJudgeMetaJson(toJson(metas.get(p.getId())));
                dirty = true;
            }
            if ((p.getHiddenTestCasesJson() == null || p.getHiddenTestCasesJson().isBlank()) && hiddenCases.containsKey(p.getId())) {
                p.setHiddenTestCasesJson(toJson(hiddenCases.get(p.getId())));
                dirty = true;
            }
            if (dirty) {
                codingProblemRepository.save(p);
            }
        }
    }
}
