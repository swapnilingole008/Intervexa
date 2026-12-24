package com.example.demo.Entity;

import com.example.demo.Entity.enums.EvaluationDecision;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "answer_evaluations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
public class AnswerEvaluation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "answer_id", nullable = false, unique = true)
    private InterviewAnswer answer;

    private Double correctnessScore;

    private Double conceptualScore;

    private Double relevanceScore;

    private Double clarityScore;

    private Double weightedScore;

    @Column(length = 40)
    private String responseClassification;

    @Column(columnDefinition = "TEXT")
    private String feedback;

    @Column(columnDefinition = "TEXT")
    private String evaluationExplanation;

    @Column(columnDefinition = "TEXT")
    private String missingConcepts;

    @Column(columnDefinition = "TEXT")
    private String detectedGaps;

    @Column(columnDefinition = "TEXT")
    private String mistakes;

    @Column(columnDefinition = "TEXT")
    private String aiReply;

    @Column(columnDefinition = "TEXT")
    private String weightsUsedJson;

    @Enumerated(EnumType.STRING)
    private EvaluationDecision decision;
}