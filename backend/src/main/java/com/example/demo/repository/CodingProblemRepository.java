package com.example.demo.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.Entity.CodingProblem;

public interface CodingProblemRepository extends JpaRepository<CodingProblem, Long> {
}
