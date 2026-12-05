package com.example.demo.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.Entity.UserProblemCode;

public interface UserProblemCodeRepository extends JpaRepository<UserProblemCode, Long> {
    Optional<UserProblemCode> findByUser_IdAndProblem_IdAndLanguage(Long userId, Long problemId, String language);
}
