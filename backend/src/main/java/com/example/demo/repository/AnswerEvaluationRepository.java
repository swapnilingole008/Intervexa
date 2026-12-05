package com.example.demo.repository;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.Entity.AnswerEvaluation;

public interface AnswerEvaluationRepository
        extends JpaRepository<AnswerEvaluation, Long> {

    Optional<AnswerEvaluation> findByAnswer_Id(Long answerId);
}