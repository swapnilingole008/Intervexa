package com.example.demo.Entity;
import java.time.LocalDateTime;

import com.example.demo.Entity.enums.DifficultyLevel;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.ToString;
import lombok.NoArgsConstructor;

@Entity
@Table(
    name = "interview_questions",
    uniqueConstraints = {
        @UniqueConstraint(
            columnNames = {"session_id", "question_number"}
        )
    }
)
@Getter
@Setter
@ToString
@NoArgsConstructor
public class InterviewQuestion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "session_id", nullable = false)
    private InterviewSession session;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String questionText;

    @Column(length = 100)
    private String topic;

    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    private DifficultyLevel difficulty;

    @Column(nullable = false)
    private Integer questionNumber;

    @Column(length = 50)
    private String questionType;

    @Column(length = 50)
    private String questionSource; // CURATED_TOPIC, AI_GENERATED_COMPANY_STYLE, ADAPTIVE_FOLLOW_UP

    @Column(columnDefinition = "TEXT")
    private String expectedConcepts;

    @Column(columnDefinition = "TEXT")
    private String hintText;

    @Column(columnDefinition = "LONGTEXT")
    private String explanationText;

    private LocalDateTime createdAt;

    @PrePersist
    public void onCreate() {
        createdAt = LocalDateTime.now();
    }
}