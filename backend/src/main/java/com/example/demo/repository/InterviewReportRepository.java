package com.example.demo.repository;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.Entity.InterviewReport;

public interface InterviewReportRepository
        extends JpaRepository<InterviewReport, Long> {

    Optional<InterviewReport> findBySessionId(Long sessionId);
}