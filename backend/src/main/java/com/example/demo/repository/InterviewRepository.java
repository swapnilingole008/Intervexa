package com.example.demo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.Entity.Interview;

public interface InterviewRepository extends JpaRepository<Interview, Long> {
    List<Interview> findByUser_IdOrderByStartedAtDesc(Long userId);
}
