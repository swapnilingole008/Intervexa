package com.example.demo.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.Entity.CodingContest;

public interface CodingContestRepository extends JpaRepository<CodingContest, Long> {
    Optional<CodingContest> findBySlug(String slug);
}
