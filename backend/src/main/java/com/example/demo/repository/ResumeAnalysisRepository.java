package com.example.demo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.Entity.ResumeAnalysis;

public interface ResumeAnalysisRepository
        extends JpaRepository<ResumeAnalysis, Long> {

    List<ResumeAnalysis> findByResume_Id(Long resumeId);

    List<ResumeAnalysis> findByResume_IdOrderByAnalyzedAtDesc(
            Long resumeId
    );
}