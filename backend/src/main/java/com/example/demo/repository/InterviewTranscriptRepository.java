package com.example.demo.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import com.example.demo.Entity.InterviewTranscript;

public interface InterviewTranscriptRepository
        extends JpaRepository<InterviewTranscript, Long> {

    List<InterviewTranscript> findByInterview_Id(Long interviewId);

    List<InterviewTranscript> findByInterview_IdOrderByCreatedAtAsc(
            Long interviewId
    );
}
