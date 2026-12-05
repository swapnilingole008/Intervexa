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

    private Double relevanceScore;

    @Column(columnDefinition = "TEXT")
    private String feedback;

    @Column(columnDefinition = "TEXT")
    private String missingConcepts;

    @Column(columnDefinition = "TEXT")
    private String mistakes;

    @Enumerated(EnumType.STRING)
    private EvaluationDecision decision;
}