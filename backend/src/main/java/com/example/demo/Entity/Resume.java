package com.example.demo.Entity;

import java.time.LocalDateTime;

import com.example.demo.Entity.enums.ResumeStatus;
import com.example.demo.security.SensitiveStringConverter;
import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "resumes")
@Getter
@Setter
@ToString(exclude = { "user", "filePath" })
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Resume {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    private String fileName;

    @JsonIgnore
    @Convert(converter = SensitiveStringConverter.class)
    @Column(length = 1024)
    private String filePath;

    @Column(length = 64)
    private String fileHash;

    @Column(columnDefinition = "LONGTEXT")
    private String extractedText;

    @Column(columnDefinition = "LONGTEXT")
    private String parsedJson;

    @Enumerated(EnumType.STRING)
    private ResumeStatus status;

    private LocalDateTime uploadedAt;

    @PrePersist
    public void onCreate() {
        uploadedAt = LocalDateTime.now();

        if (status == null) {
            status = ResumeStatus.UPLOADED;
        }
    }
}
