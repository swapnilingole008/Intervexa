package com.example.demo.Entity;

import java.time.LocalDateTime;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.ToString;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "interview_reports")
@Getter
@Setter
@ToString
@NoArgsConstructor
public class InterviewReport {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "session_id", nullable = false, unique = true)
    private InterviewSession session;

    private Double overallScore;

    private Double technicalScore;

    private Double codingScore;

    private Double problemSolvingScore;

    private Double communicationScore;

    private Double companyReadinessScore;

    @Column(columnDefinition = "TEXT")
    private String readinessExplanation;

    private Integer questionsAttempted;

    private Integer correctCount;

    private Integer incorrectOrUnansweredCount;

    @Column(columnDefinition = "TEXT")
    private String strengths;

    @Column(columnDefinition = "TEXT")
    private String weaknesses;

    @Column(columnDefinition = "TEXT")
    private String recommendations;

    @Column(columnDefinition = "TEXT")
    private String knowledgeGapsJson;

    @Column(columnDefinition = "TEXT")
    private String strongSkillsJson;

    @Column(columnDefinition = "TEXT")
    private String weakSkillsJson;

    @Column(columnDefinition = "TEXT")
    private String recommendedTopicsJson;

    @Column(columnDefinition = "LONGTEXT")
    private String reportJson;

    private LocalDateTime generatedAt;

    @PrePersist
    public void onCreate() {
        generatedAt = LocalDateTime.now();
    }
}