package com.example.demo.Entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "learning_tracks")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LearningTrack {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 80)
    private String slug;

    @Column(nullable = false)
    private String title;

    private String category;

    private String level;

    private String duration;

    private Integer modulesCount;

    private Integer problemsCount;

    private Double rating;

    private Integer students;

    @Column(columnDefinition = "TEXT")
    private String companiesJson;

    private String color;

    private String badge;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(columnDefinition = "TEXT")
    private String highlightsJson;
}
