package com.example.demo.Entity;

import java.time.LocalDateTime;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(
    name = "user_problem_codes",
    uniqueConstraints = @UniqueConstraint(columnNames = { "user_id", "problem_id", "language" })
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserProblemCode {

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

    @Column(columnDefinition = "LONGTEXT")
    private String code;

    private LocalDateTime updatedAt;

    @PrePersist
    @PreUpdate
    public void onTouch() {
        updatedAt = LocalDateTime.now();
    }
}
