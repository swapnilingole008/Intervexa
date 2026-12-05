package com.example.demo.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.Entity.ContestRegistration;

public interface ContestRegistrationRepository extends JpaRepository<ContestRegistration, Long> {
    List<ContestRegistration> findByUser_Id(Long userId);
    Optional<ContestRegistration> findByUser_IdAndContest_Id(Long userId, Long contestId);
}
