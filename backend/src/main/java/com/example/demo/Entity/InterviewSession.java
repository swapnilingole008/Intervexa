package com.example.demo.Entity;

import java.time.LocalDateTime;

import com.example.demo.Entity.enums.*;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.ToString;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "interview_sessions")
@Getter
@Setter
@ToString
@NoArgsConstructor
public class InterviewSession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "resume_id")
    private Resume resume;

    @Column(length = 100)
    private String company;

    @Column(length = 120)
    private String jobRole;

    @Column(length = 30)
    private String sessionMode; // LEARNING, ASSESSMENT

    @Column(length = 50)
    private String interviewType;

    @Column(length = 40)
    private String experienceLevel;

    @Column(length = 500)
    private String technologies;

    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    private DifficultyLevel currentDifficulty;

    @Column(columnDefinition = "LONGTEXT")
    private String knowledgeProfileJson;

    @Column(columnDefinition = "TEXT")
    private String rollingSummary;

    private Double readinessScore;

    @Column(columnDefinition = "TEXT")
    private String readinessEvidenceJson;

    @Column(nullable = false, length = 100)
    private String topic;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private DifficultyLevel difficulty;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private InterviewMode mode;

    private Integer durationMinutes;

    private Integer totalQuestions;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private SessionStatus status;

    private LocalDateTime startedAt;

    private LocalDateTime completedAt;

    @PrePersist
    public void onCreate() {
        if (status == null) {
            status = SessionStatus.NOT_STARTED;
        }
    }
}
