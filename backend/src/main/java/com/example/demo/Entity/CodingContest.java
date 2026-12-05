package com.example.demo.Entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "coding_contests")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CodingContest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 80)
    private String slug;

    @Column(nullable = false)
    private String title;

    private String contestDate;

    private String timeWindow;

    private String duration;

    private Integer problemCount;

    @Column(length = 30)
    private String status; // Upcoming, Active, Completed

    private Integer registeredCount;

    private String bannerColor;

    private Integer userRank;

    private Integer totalParticipants;

    private Integer userScore;

    private String finishTime;
}
