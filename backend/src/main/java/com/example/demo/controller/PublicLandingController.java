package com.example.demo.controller;

import java.util.*;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.demo.repository.*;

@RestController
@RequestMapping("/api/public")
public class PublicLandingController {

    private final CodingProblemRepository codingProblemRepository;
    private final CompanyRepository companyRepository;
    private final LearningTrackRepository learningTrackRepository;
    private final UserRepository userRepository;

    public PublicLandingController(
            CodingProblemRepository codingProblemRepository,
            CompanyRepository companyRepository,
            LearningTrackRepository learningTrackRepository,
            UserRepository userRepository
    ) {
        this.codingProblemRepository = codingProblemRepository;
        this.companyRepository = companyRepository;
        this.learningTrackRepository = learningTrackRepository;
        this.userRepository = userRepository;
    }

    @GetMapping("/landing")
    public Map<String, Object> getLandingData() {
        long problems = codingProblemRepository.count();
        long companies = companyRepository.count();
        long tracks = learningTrackRepository.count();
        long users = userRepository.count();

        return Map.of(
                "metrics", List.of(
                        Map.of("label", "Curated DSA Problems", "value", problems + "+"),
                        Map.of("label", "Target Tech Companies", "value", companies + "+"),
                        Map.of("label", "Structured Tracks", "value", String.valueOf(tracks)),
                        Map.of("label", "Active Candidates", "value", Math.max(users, 1) + "+")
                ),
                "companies", companyRepository.findAll().stream().map(c -> Map.of(
                        "name", c.getName(),
                        "color", c.getDescription() != null ? c.getDescription() : "#7c3aed"
                )).toList()
        );
    }
}
