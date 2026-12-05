package com.example.demo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.Entity.Resume;

public interface ResumeRepository extends JpaRepository<Resume, Long> {

    List<Resume> findByUser_Id(Long userId);

    List<Resume> findByUser_IdOrderByUploadedAtDesc(Long userId);
}