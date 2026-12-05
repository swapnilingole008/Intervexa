package com.example.demo.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.Entity.LearningTrack;

public interface LearningTrackRepository extends JpaRepository<LearningTrack, Long> {
    Optional<LearningTrack> findBySlug(String slug);
}
