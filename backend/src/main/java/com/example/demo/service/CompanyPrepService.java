package com.example.demo.service;

import java.util.*;

import org.springframework.stereotype.Service;

/**
 * Curated company interview topic profiles & transparent readiness calculation.
 * Clearly distinguishes curated commonly-reported topics from AI-generated practice questions.
 * Readiness percentages reflect observed practice evidence — NOT hiring probability.
 */
@Service
public class CompanyPrepService {

    public record CompanyBlueprint(
            String company,
            List<String> coreTopics,
            List<String> recommendedSkills,
            List<Map<String, String>> curatedStarters
    ) {}

    private static final Map<String, CompanyBlueprint> BLUEPRINTS = buildBlueprints();

    public CompanyBlueprint getBlueprint(String company) {
        if (company == null || company.isBlank()) {
            return BLUEPRINTS.get("google");
        }
        String key = company.trim().toLowerCase(Locale.ROOT);
        return BLUEPRINTS.getOrDefault(key, new CompanyBlueprint(
                company.trim(),
                List.of("Data Structures & Algorithms", "OOP & Core CS", "Databases & SQL", "Problem Solving", "Communication"),
                List.of("Java", "DSA", "OOP", "SQL", "REST APIs"),
                List.of(
                        starter("Java & OOP", "BEGINNER", "What are the four core pillars of OOP, and how have you applied one of them in a project?", "Encapsulation, Abstraction, Inheritance, Polymorphism"),
                        starter("Arrays & Hashing", "INTERMEDIATE", "How does a HashMap work internally, and why is lookup usually O(1)?", "hashing, buckets, collision handling, O(1)")
                )
        ));
    }

    public List<String> getSupportedCompanies() {
        return List.of("Amazon", "Google", "Microsoft", "Infosys", "TCS", "Accenture", "Morgan Stanley", "JPMorgan", "Cisco", "Adobe", "Meta");
    }

    public Map<String, Object> getCompanyPrepMeta(String company) {
        CompanyBlueprint bp = getBlueprint(company);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("company", bp.company());
        out.put("coreTopics", bp.coreTopics());
        out.put("recommendedSkills", bp.recommendedSkills());
        out.put("sourceNote", "Topics reflect commonly reported interview focus areas. Dynamic questions are clearly marked as AI-generated company-style practice.");
        return out;
    }

    public Map<String, Object> computeCompanyReadiness(
            String company,
            double technicalAvg,
            double communicationAvg,
            double problemSolvingAvg,
            int codingSolvedCount,
            int totalCodingProblems,
            Set<String> knownSkills,
            Set<String> missingSkills
    ) {
        CompanyBlueprint bp = getBlueprint(company);
        double codingScore = totalCodingProblems <= 0
                ? 0.0
                : Math.min(100.0, (codingSolvedCount * 100.0) / Math.max(1, Math.min(totalCodingProblems, 10)));

        double requiredMatch = 50.0;
        if (!bp.recommendedSkills().isEmpty()) {
            Set<String> lowerKnown = new HashSet<>();
            knownSkills.forEach(s -> lowerKnown.add(s.toLowerCase(Locale.ROOT)));
            long matched = bp.recommendedSkills().stream()
                    .filter(req -> lowerKnown.stream().anyMatch(k -> k.contains(req.toLowerCase(Locale.ROOT)) || req.toLowerCase(Locale.ROOT).contains(k)))
                    .count();
            requiredMatch = Math.round((matched * 100.0) / bp.recommendedSkills().size());
        }

        // Evidence-based weighted preparation score (NOT hiring probability)
        double overall = (technicalAvg * 0.35)
                + (problemSolvingAvg * 0.25)
                + (communicationAvg * 0.15)
                + (codingScore * 0.15)
                + (requiredMatch * 0.10);
        overall = Math.max(0.0, Math.min(100.0, Math.round(overall * 10.0) / 10.0));

        String explanation = String.format(Locale.US,
                "Preparation score computed from observed evidence only: Technical (35%%: %.0f%%), Problem Solving (25%%: %.0f%%), Communication (15%%: %.0f%%), Coding Practice (15%%: %.0f%% from %d solved), and Topic/Skill Alignment (10%%: %.0f%%). This reflects interview readiness, NOT actual hiring probability.",
                technicalAvg, problemSolvingAvg, communicationAvg, codingScore, codingSolvedCount, requiredMatch);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("company", bp.company());
        out.put("readinessPercentage", overall);
        out.put("technicalMatch", Math.round(technicalAvg));
        out.put("codingScore", Math.round(codingScore));
        out.put("problemSolvingScore", Math.round(problemSolvingAvg));
        out.put("communicationScore", Math.round(communicationAvg));
        out.put("skillAlignment", Math.round(requiredMatch));
        out.put("missingSkills", new ArrayList<>(missingSkills));
        out.put("explanation", explanation);
        out.put("disclaimer", "Indicates preparation readiness based on recorded practice data, not hiring probability.");
        return out;
    }

    private static Map<String, String> starter(String topic, String difficulty, String questionText, String concepts) {
        return Map.of(
                "topic", topic,
                "difficulty", difficulty,
                "questionText", questionText,
                "expectedConcepts", concepts,
                "questionSource", "COMMONLY_REPORTED_TOPIC"
        );
    }

    private static Map<String, CompanyBlueprint> buildBlueprints() {
        Map<String, CompanyBlueprint> m = new LinkedHashMap<>();
        m.put("amazon", new CompanyBlueprint(
                "Amazon",
                List.of("Leadership Principles (STAR)", "Arrays, Trees & Graphs", "Object-Oriented Design", "Scalable Backend Basics"),
                List.of("Java", "DSA", "OOP", "System Design", "STAR Behavioral", "SQL"),
                List.of(
                        starter("Java & OOP", "BEGINNER", "Explain the difference between an ArrayList and a LinkedList, and when you would choose each.", "contiguous array, doubly linked list, O(1) random access, insertion cost"),
                        starter("Leadership Principles", "INTERMEDIATE", "Tell me about a time you solved a tough technical problem with limited information. Use the STAR format.", "Situation, Task, Action, Result, ownership"),
                        starter("System Design Basics", "INTERMEDIATE", "How does a simple key-value cache speed up repeated database reads in a web service?", "cache hit/miss, latency reduction, TTL, HashMap analogy")
                )
        ));
        m.put("google", new CompanyBlueprint(
                "Google",
                List.of("Data Structures & Complexity", "Algorithms & Edge Cases", "Clean Problem Decomposition", "Scalability Basics"),
                List.of("DSA", "Big-O", "Arrays", "Hashing", "Graphs", "System Design"),
                List.of(
                        starter("Arrays & Hashing", "BEGINNER", "Suppose you need to check quickly if a number already appeared in a list. What data structure would you use and why?", "HashSet, HashMap, O(1) average lookup, space-time trade-off"),
                        starter("Algorithms & Complexity", "INTERMEDIATE", "Walk me through how you analyze the time and space complexity of a loop-based solution.", "Big-O, worst case, auxiliary memory"),
                        starter("Caching & Scale", "ADVANCED", "How would you design a scalable caching layer for a high-traffic web application?", "read-through/write-through, eviction policy, TTL, sharding, consistency")
                )
        ));
        m.put("microsoft", new CompanyBlueprint(
                "Microsoft",
                List.of("Core CS Fundamentals", "Data Structures", "API & Clean Architecture", "Collaboration & Growth Mindset"),
                List.of("Java", "C++", "DSA", "OOP", "SQL", "REST APIs"),
                List.of(
                        starter("OOP Fundamentals", "BEGINNER", "What is the difference between an abstract class and an interface in Java?", "multiple inheritance, default methods, state vs contract"),
                        starter("Linked Lists & Trees", "INTERMEDIATE", "How would you detect a cycle in a singly linked list using minimal extra memory?", "fast and slow pointers, Floyd's algorithm, O(1) space")
                )
        ));
        m.put("infosys", new CompanyBlueprint(
                "Infosys",
                List.of("Core Java / Python Basics", "OOP Concepts", "SQL & DBMS", "Communication & Project Walkthrough"),
                List.of("Java", "OOP", "SQL", "DBMS", "HTML/CSS", "Communication"),
                List.of(
                        starter("Core Java", "BEGINNER", "What is the difference between JDK, JRE, and JVM?", "compiler, runtime libraries, bytecode execution"),
                        starter("SQL Basics", "BEGINNER", "What is the difference between WHERE and HAVING clauses in SQL?", "row filtering, GROUP BY aggregate filtering")
                )
        ));
        m.put("tcs", new CompanyBlueprint(
                "TCS",
                List.of("Programming Fundamentals", "OOP Principles", "DBMS & Normalization", "HR & Situational Questions"),
                List.of("Java", "C/C++", "OOP", "SQL", "DBMS", "Communication"),
                List.of(
                        starter("OOP Principles", "BEGINNER", "What is polymorphism? Explain compile-time vs runtime polymorphism with a simple example.", "method overloading, method overriding, dynamic dispatch"),
                        starter("DBMS Fundamentals", "BEGINNER", "What is a primary key vs a foreign key in a relational database?", "uniqueness, NOT NULL, referential integrity")
                )
        ));
        m.put("accenture", new CompanyBlueprint(
                "Accenture",
                List.of("Core Programming & Logic", "SQL & Web Basics", "Cloud Fundamentals", "Teamwork & Client Communication"),
                List.of("Java", "Python", "SQL", "REST APIs", "Cloud Basics", "Communication"),
                List.of(
                        starter("Programming Basics", "BEGINNER", "Explain the difference between a stack and a queue with a real-life example for each.", "LIFO, FIFO, undo stack, ticket queue"),
                        starter("Web & APIs", "BEGINNER", "What is a REST API and what do GET, POST, PUT, and DELETE represent?", "HTTP methods, stateless, CRUD operations")
                )
        ));
        m.put("morgan stanley", new CompanyBlueprint(
                "Morgan Stanley",
                List.of("Java Core & Collections", "Concurrency Basics", "SQL Transactions & ACID", "Reliability & Edge Cases"),
                List.of("Java", "Collections", "Concurrency", "SQL", "ACID", "DSA"),
                List.of(
                        starter("Java Collections", "BEGINNER", "How does HashMap handle two keys that produce the same hash code?", "hash collision, linked list / balanced tree bucket, equals and hashCode"),
                        starter("Databases & ACID", "INTERMEDIATE", "What do the ACID properties mean in database transactions, and why do they matter in banking?", "Atomicity, Consistency, Isolation, Durability")
                )
        ));
        m.put("jpmorgan", new CompanyBlueprint(
                "JPMorgan",
                List.of("Core Java & Spring Boot", "SQL & Data Integrity", "Exception Handling & Testing", "Team Ownership"),
                List.of("Java", "Spring Boot", "OOP", "SQL", "REST APIs", "Testing"),
                List.of(
                        starter("Core Java", "BEGINNER", "What is the difference between checked and unchecked exceptions in Java?", "compile-time check, RuntimeException, try-catch"),
                        starter("Backend APIs", "INTERMEDIATE", "How do you keep a payment or order API safe if a client retries the same request twice?", "idempotency key, unique constraint, transaction")
                )
        ));
        m.put("cisco", new CompanyBlueprint(
                "Cisco",
                List.of("Computer Networks Basics", "Operating Systems", "Data Structures", "C/Java/Python Fundamentals"),
                List.of("Networking", "TCP/IP", "OS", "DSA", "Java", "Python"),
                List.of(
                        starter("Networking Basics", "BEGINNER", "What is the difference between TCP and UDP, and give one real-world use case for each?", "reliable ordered vs connectionless fast, HTTP vs video streaming"),
                        starter("OS Basics", "BEGINNER", "What is the difference between a process and a thread?", "separate memory space, shared memory, lightweight context switch")
                )
        ));
        m.put("adobe", new CompanyBlueprint(
                "Adobe",
                List.of("Data Structures & Strings", "OS & Memory Fundamentals", "Frontend/Full-Stack Basics", "Product Thinking"),
                List.of("DSA", "Strings", "OOP", "JavaScript", "React", "System Design"),
                List.of(
                        starter("Strings & Hashing", "BEGINNER", "How would you check if two strings are anagrams of each other cleanly?", "character frequency array, HashMap, sorting trade-off"),
                        starter("Problem Solving", "INTERMEDIATE", "How would you design an Undo/Redo feature in a text or image editor?", "two stacks, state/command pattern")
                )
        ));
        m.put("meta", new CompanyBlueprint(
                "Meta",
                List.of("Algorithms & Graphs", "Coding Speed & Clarity", "Product System Architecture", "Behavioral Collaboration"),
                List.of("DSA", "Graphs", "React", "SQL", "System Design", "Communication"),
                List.of(
                        starter("Arrays & Two Pointers", "BEGINNER", "How does the two-pointer technique help solve sorted-array problems faster than nested loops?", "O(N) vs O(N^2), converging pointers"),
                        starter("System Design Basics", "INTERMEDIATE", "How would a social media app fetch a user's news feed quickly when they open the app?", "precomputation, caching, pagination")
                )
        ));
        return m;
    }
}
