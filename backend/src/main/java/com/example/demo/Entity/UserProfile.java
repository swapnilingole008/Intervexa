package com.example.demo.Entity;

import com.example.demo.security.SensitiveStringConverter;
import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "user_profiles")
@Getter
@Setter
@ToString(exclude = { "user", "phone" })
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Convert(converter = SensitiveStringConverter.class)
    @Column(length = 512)
    private String phone;

    private String education;

    private String branch;

    @Column(length = 80)
    private String username;

    @Column(length = 200)
    private String headline;

    @Column(length = 150)
    private String location;

    @Column(length = 255)
    private String linkedin;

    @Column(length = 255)
    private String github;

    @Column(length = 255)
    private String portfolio;

    @Column(length = 80)
    private String memberSince;

    @Column(columnDefinition = "TEXT")
    private String skills;

    @Column(columnDefinition = "TEXT")
    private String experience;

    @Column(columnDefinition = "TEXT")
    private String bio;

    @Column(columnDefinition = "LONGTEXT")
    private String avatarUrl;
}
