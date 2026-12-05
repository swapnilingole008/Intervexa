package com.example.demo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.Entity.CodingSubmission;

public interface CodingSubmissionRepository extends JpaRepository<CodingSubmission, Long> {
    List<CodingSubmission> findByUser_IdOrderBySubmittedAtDesc(Long userId);
    List<CodingSubmission> findByUser_IdAndProblem_IdOrderBySubmittedAtDesc(Long userId, Long problemId);
}
