package com.example.demo.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.Entity.TrackEnrollment;

public interface TrackEnrollmentRepository extends JpaRepository<TrackEnrollment, Long> {
    List<TrackEnrollment> findByUser_Id(Long userId);
    Optional<TrackEnrollment> findByUser_IdAndTrack_Id(Long userId, Long trackId);
}
