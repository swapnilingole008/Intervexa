package com.example.demo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.Entity.WeeklyMilestone;

public interface WeeklyMilestoneRepository extends JpaRepository<WeeklyMilestone, Long> {
    List<WeeklyMilestone> findByUser_IdOrderBySortOrderAsc(Long userId);
}
