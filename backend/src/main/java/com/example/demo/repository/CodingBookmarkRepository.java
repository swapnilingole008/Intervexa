package com.example.demo.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.Entity.CodingBookmark;

public interface CodingBookmarkRepository extends JpaRepository<CodingBookmark, Long> {
    List<CodingBookmark> findByUser_Id(Long userId);
    Optional<CodingBookmark> findByUser_IdAndProblem_Id(Long userId, Long problemId);
}
