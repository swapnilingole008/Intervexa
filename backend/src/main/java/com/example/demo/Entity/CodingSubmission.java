package com.example.demo.Entity;

import java.time.LocalDateTime;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "coding_submissions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CodingSubmission {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "problem_id", nullable = false)
    private CodingProblem problem;

    @Column(nullable = false, length = 30)
    private String language;

    @Column(nullable = false, length = 40)
    private String status; // Accepted, Wrong Answer, Compilation Error, etc.

    @Column(length = 30)
    private String runtime;

    @Column(length = 30)
    private String memory;

    @Column(columnDefinition = "LONGTEXT")
    private String code;

    private Integer totalTestCases;

    private Integer passedTestCases;

    @Column(length = 20)
    private String beatsRuntime;

    @Column(length = 20)
    private String beatsMemory;

    @Column(nullable = false)
    private LocalDateTime submittedAt;

    @PrePersist
    public void onCreate() {
        if (submittedAt == null) {
            submittedAt = LocalDateTime.now();
        }
    }
}
