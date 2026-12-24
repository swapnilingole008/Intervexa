-- =====================================================================
-- Intervexa AI — v2 Adaptive Interview Migration (MySQL 8.0 compatible)
-- Run ONCE manually only if Hibernate ddl-auto=update is disabled.
-- On default startup, Hibernate automatically creates any missing columns.
-- =====================================================================
USE intervexa;

ALTER TABLE interview_sessions
  ADD COLUMN job_role VARCHAR(120) NULL,
  ADD COLUMN session_mode VARCHAR(30) NULL DEFAULT 'LEARNING',
  ADD COLUMN technologies VARCHAR(500) NULL,
  ADD COLUMN current_difficulty VARCHAR(30) NULL,
  ADD COLUMN knowledge_profile_json LONGTEXT NULL,
  ADD COLUMN readiness_score DOUBLE NULL,
  ADD COLUMN readiness_evidence_json TEXT NULL;

ALTER TABLE interview_questions
  ADD COLUMN question_source VARCHAR(50) NULL,
  ADD COLUMN expected_concepts TEXT NULL,
  ADD COLUMN hint_text TEXT NULL,
  ADD COLUMN explanation_text LONGTEXT NULL;

ALTER TABLE answer_evaluations
  ADD COLUMN conceptual_score DOUBLE NULL,
  ADD COLUMN clarity_score DOUBLE NULL,
  ADD COLUMN weighted_score DOUBLE NULL,
  ADD COLUMN response_classification VARCHAR(40) NULL,
  ADD COLUMN evaluation_explanation TEXT NULL,
  ADD COLUMN detected_gaps TEXT NULL,
  ADD COLUMN ai_reply TEXT NULL,
  ADD COLUMN weights_used_json TEXT NULL;

ALTER TABLE interview_reports
  ADD COLUMN technical_score DOUBLE NULL,
  ADD COLUMN coding_score DOUBLE NULL,
  ADD COLUMN problem_solving_score DOUBLE NULL,
  ADD COLUMN communication_score DOUBLE NULL,
  ADD COLUMN company_readiness_score DOUBLE NULL,
  ADD COLUMN readiness_explanation TEXT NULL,
  ADD COLUMN correct_count INT NULL,
  ADD COLUMN incorrect_or_unanswered_count INT NULL,
  ADD COLUMN knowledge_gaps_json TEXT NULL,
  ADD COLUMN strong_skills_json TEXT NULL,
  ADD COLUMN weak_skills_json TEXT NULL,
  ADD COLUMN recommended_topics_json TEXT NULL;
