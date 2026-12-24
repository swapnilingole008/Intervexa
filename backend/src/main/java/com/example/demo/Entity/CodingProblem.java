package com.example.demo.Entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "coding_problems")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CodingProblem {

    @Id
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false, length = 20)
    private String difficulty; // Easy, Medium, Hard

    @Column(nullable = false, length = 20)
    private String acceptance;

    @Column(columnDefinition = "TEXT")
    private String topicsJson;

    @Column(columnDefinition = "TEXT")
    private String companiesJson;

    private Integer likes;

    private boolean isDaily;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(columnDefinition = "TEXT")
    private String inputFormat;

    @Column(columnDefinition = "TEXT")
    private String outputFormat;

    @Column(columnDefinition = "TEXT")
    private String constraintsJson;

    @Column(columnDefinition = "LONGTEXT")
    private String examplesJson;

    @Column(columnDefinition = "LONGTEXT")
    private String testCasesJson;

    @Column(columnDefinition = "LONGTEXT")
    private String hiddenTestCasesJson;

    @Column(columnDefinition = "TEXT")
    private String judgeMetaJson;

    @Column(columnDefinition = "LONGTEXT")
    private String editorialJson;

    @Column(columnDefinition = "LONGTEXT")
    private String starterCodeJson;
}
