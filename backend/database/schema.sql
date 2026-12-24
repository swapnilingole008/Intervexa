-- =====================================================================
-- Intervexa AI — MySQL 8 Database Schema (Reference / Manual Migration)
-- NOTE: Spring Boot also creates/updates these tables automatically via
--       spring.jpa.hibernate.ddl-auto=update and seeds data via DataSeeder.
-- =====================================================================

CREATE DATABASE IF NOT EXISTS intervexa
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE intervexa;

-- 1. Core Auth & Users
CREATE TABLE IF NOT EXISTS users (
  id BIGINT NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  branch VARCHAR(100),
  college VARCHAR(100),
  email_verified BIT(1) NOT NULL DEFAULT b'1',
  created_at DATETIME(6) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_users_email (email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_profiles (
  id BIGINT NOT NULL AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  phone VARCHAR(512),
  education VARCHAR(255),
  branch VARCHAR(255),
  username VARCHAR(80),
  headline VARCHAR(200),
  location VARCHAR(150),
  linkedin VARCHAR(255),
  github VARCHAR(255),
  portfolio VARCHAR(255),
  member_since VARCHAR(80),
  skills TEXT,
  experience TEXT,
  bio TEXT,
  PRIMARY KEY (id),
  UNIQUE KEY uk_user_profiles_user (user_id),
  CONSTRAINT fk_user_profiles_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS auth_sessions (
  id BIGINT NOT NULL AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  token_hash VARCHAR(64) NOT NULL,
  expires_at DATETIME(6) NOT NULL,
  revoked BIT(1) NOT NULL DEFAULT b'0',
  created_at DATETIME(6) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_auth_sessions_token_hash (token_hash),
  CONSTRAINT fk_auth_sessions_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS email_otps (
  id BIGINT NOT NULL AUTO_INCREMENT,
  email VARCHAR(150) NOT NULL,
  otp_hash VARCHAR(64) NOT NULL,
  purpose VARCHAR(30) NOT NULL,
  expires_at DATETIME(6) NOT NULL,
  attempts INT NOT NULL DEFAULT 0,
  used BIT(1) NOT NULL DEFAULT b'0',
  created_at DATETIME(6) NOT NULL,
  PRIMARY KEY (id),
  KEY idx_email_otps_lookup (email, purpose, used, created_at)
) ENGINE=InnoDB;

-- 2. Companies & Job Descriptions
CREATE TABLE IF NOT EXISTS companies (
  id BIGINT NOT NULL AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  website VARCHAR(255),
  location VARCHAR(255),
  description TEXT,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS job_descriptions (
  id BIGINT NOT NULL AUTO_INCREMENT,
  company_id BIGINT,
  title VARCHAR(255),
  description TEXT,
  required_skills TEXT,
  experience_years INT,
  PRIMARY KEY (id),
  CONSTRAINT fk_job_descriptions_company FOREIGN KEY (company_id) REFERENCES companies (id)
) ENGINE=InnoDB;

-- 3. Resumes & AI Resume Analysis
CREATE TABLE IF NOT EXISTS resumes (
  id BIGINT NOT NULL AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  file_name VARCHAR(255),
  file_path VARCHAR(1024),
  file_hash VARCHAR(64),
  extracted_text LONGTEXT,
  parsed_json LONGTEXT,
  status ENUM('UPLOADED','PROCESSING','ANALYZED','FAILED'),
  uploaded_at DATETIME(6),
  PRIMARY KEY (id),
  CONSTRAINT fk_resumes_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS resume_analyses (
  id BIGINT NOT NULL AUTO_INCREMENT,
  resume_id BIGINT NOT NULL,
  score DOUBLE,
  extracted_skills TEXT,
  missing_skills TEXT,
  suggestions TEXT,
  analyzed_at DATETIME(6),
  PRIMARY KEY (id),
  CONSTRAINT fk_resume_analyses_resume FOREIGN KEY (resume_id) REFERENCES resumes (id)
) ENGINE=InnoDB;

-- 4. Active Live AI Interview Tables
CREATE TABLE IF NOT EXISTS interview_sessions (
  id BIGINT NOT NULL AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  resume_id BIGINT,
  company VARCHAR(100),
  job_role VARCHAR(120),
  session_mode VARCHAR(30) DEFAULT 'LEARNING',
  interview_type VARCHAR(50),
  experience_level VARCHAR(40),
  technologies VARCHAR(500),
  current_difficulty ENUM('BEGINNER','INTERMEDIATE','ADVANCED'),
  knowledge_profile_json LONGTEXT,
  readiness_score DOUBLE,
  readiness_evidence_json TEXT,
  topic VARCHAR(100) NOT NULL,
  difficulty ENUM('BEGINNER','INTERMEDIATE','ADVANCED') NOT NULL,
  mode ENUM('VOICE','TEXT') NOT NULL,
  duration_minutes INT,
  total_questions INT,
  status ENUM('NOT_STARTED','IN_PROGRESS','COMPLETED','CANCELLED') NOT NULL,
  started_at DATETIME(6),
  completed_at DATETIME(6),
  PRIMARY KEY (id),
  CONSTRAINT fk_interview_sessions_user FOREIGN KEY (user_id) REFERENCES users (id),
  CONSTRAINT fk_interview_sessions_resume FOREIGN KEY (resume_id) REFERENCES resumes (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS interview_questions (
  id BIGINT NOT NULL AUTO_INCREMENT,
  session_id BIGINT NOT NULL,
  question_text TEXT NOT NULL,
  topic VARCHAR(100),
  difficulty ENUM('BEGINNER','INTERMEDIATE','ADVANCED'),
  question_number INT NOT NULL,
  question_type VARCHAR(50),
  question_source VARCHAR(50),
  expected_concepts TEXT,
  hint_text TEXT,
  explanation_text LONGTEXT,
  created_at DATETIME(6),
  PRIMARY KEY (id),
  UNIQUE KEY uk_session_question_number (session_id, question_number),
  CONSTRAINT fk_interview_questions_session FOREIGN KEY (session_id) REFERENCES interview_sessions (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS interview_answers (
  id BIGINT NOT NULL AUTO_INCREMENT,
  question_id BIGINT NOT NULL,
  transcript TEXT NOT NULL,
  answer_duration_seconds INT,
  answer_mode VARCHAR(20),
  submitted_at DATETIME(6),
  PRIMARY KEY (id),
  CONSTRAINT fk_interview_answers_question FOREIGN KEY (question_id) REFERENCES interview_questions (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS answer_evaluations (
  id BIGINT NOT NULL AUTO_INCREMENT,
  answer_id BIGINT NOT NULL,
  correctness_score DOUBLE,
  conceptual_score DOUBLE,
  relevance_score DOUBLE,
  clarity_score DOUBLE,
  weighted_score DOUBLE,
  response_classification VARCHAR(40),
  feedback TEXT,
  evaluation_explanation TEXT,
  missing_concepts TEXT,
  detected_gaps TEXT,
  mistakes TEXT,
  ai_reply TEXT,
  weights_used_json TEXT,
  decision ENUM('ASK_DEEPER','CLARIFY','GIVE_HINT','CORRECT_AND_RETRY','MOVE_TOPIC'),
  PRIMARY KEY (id),
  UNIQUE KEY uk_answer_evaluations_answer (answer_id),
  CONSTRAINT fk_answer_evaluations_answer FOREIGN KEY (answer_id) REFERENCES interview_answers (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS interview_reports (
  id BIGINT NOT NULL AUTO_INCREMENT,
  session_id BIGINT NOT NULL,
  overall_score DOUBLE,
  technical_score DOUBLE,
  coding_score DOUBLE,
  problem_solving_score DOUBLE,
  communication_score DOUBLE,
  company_readiness_score DOUBLE,
  readiness_explanation TEXT,
  questions_attempted INT,
  correct_count INT,
  incorrect_or_unanswered_count INT,
  strengths TEXT,
  weaknesses TEXT,
  recommendations TEXT,
  knowledge_gaps_json TEXT,
  strong_skills_json TEXT,
  weak_skills_json TEXT,
  recommended_topics_json TEXT,
  report_json LONGTEXT,
  generated_at DATETIME(6),
  PRIMARY KEY (id),
  UNIQUE KEY uk_interview_reports_session (session_id),
  CONSTRAINT fk_interview_reports_session FOREIGN KEY (session_id) REFERENCES interview_sessions (id)
) ENGINE=InnoDB;

-- 5. Legacy Interview Tables (Kept for backwards compatibility)
CREATE TABLE IF NOT EXISTS interviews (
  id BIGINT NOT NULL AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  job_description_id BIGINT,
  status ENUM('NOT_STARTED','IN_PROGRESS','COMPLETED','CANCELLED'),
  mode ENUM('VOICE','TEXT'),
  difficulty ENUM('BEGINNER','INTERMEDIATE','ADVANCED'),
  started_at DATETIME(6),
  completed_at DATETIME(6),
  PRIMARY KEY (id),
  CONSTRAINT fk_interviews_user FOREIGN KEY (user_id) REFERENCES users (id),
  CONSTRAINT fk_interviews_jd FOREIGN KEY (job_description_id) REFERENCES job_descriptions (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS interview_transcripts (
  id BIGINT NOT NULL AUTO_INCREMENT,
  interview_id BIGINT NOT NULL,
  speaker VARCHAR(255),
  transcript_text TEXT,
  created_at DATETIME(6),
  PRIMARY KEY (id),
  CONSTRAINT fk_interview_transcripts_interview FOREIGN KEY (interview_id) REFERENCES interviews (id)
) ENGINE=InnoDB;

-- 6. Coding Practice & Contests
CREATE TABLE IF NOT EXISTS coding_problems (
  id BIGINT NOT NULL,
  title VARCHAR(255) NOT NULL,
  difficulty VARCHAR(20) NOT NULL,
  acceptance VARCHAR(20) NOT NULL,
  topics_json TEXT,
  companies_json TEXT,
  likes INT,
  is_daily BIT(1) NOT NULL DEFAULT b'0',
  description TEXT,
  input_format TEXT,
  output_format TEXT,
  constraints_json TEXT,
  examples_json LONGTEXT,
  test_cases_json LONGTEXT,
  hidden_test_cases_json LONGTEXT,
  judge_meta_json TEXT,
  editorial_json LONGTEXT,
  starter_code_json LONGTEXT,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS coding_submissions (
  id BIGINT NOT NULL AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  problem_id BIGINT NOT NULL,
  language VARCHAR(30) NOT NULL,
  status VARCHAR(40) NOT NULL,
  runtime VARCHAR(30),
  memory VARCHAR(30),
  code LONGTEXT,
  total_test_cases INT,
  passed_test_cases INT,
  beats_runtime VARCHAR(20),
  beats_memory VARCHAR(20),
  submitted_at DATETIME(6) NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_coding_submissions_user FOREIGN KEY (user_id) REFERENCES users (id),
  CONSTRAINT fk_coding_submissions_problem FOREIGN KEY (problem_id) REFERENCES coding_problems (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS coding_bookmarks (
  id BIGINT NOT NULL AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  problem_id BIGINT NOT NULL,
  created_at DATETIME(6),
  PRIMARY KEY (id),
  UNIQUE KEY uk_coding_bookmarks_user_problem (user_id, problem_id),
  CONSTRAINT fk_coding_bookmarks_user FOREIGN KEY (user_id) REFERENCES users (id),
  CONSTRAINT fk_coding_bookmarks_problem FOREIGN KEY (problem_id) REFERENCES coding_problems (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_problem_codes (
  id BIGINT NOT NULL AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  problem_id BIGINT NOT NULL,
  language VARCHAR(30) NOT NULL,
  code LONGTEXT,
  updated_at DATETIME(6),
  PRIMARY KEY (id),
  UNIQUE KEY uk_user_problem_lang (user_id, problem_id, language),
  CONSTRAINT fk_user_problem_codes_user FOREIGN KEY (user_id) REFERENCES users (id),
  CONSTRAINT fk_user_problem_codes_problem FOREIGN KEY (problem_id) REFERENCES coding_problems (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS coding_contests (
  id BIGINT NOT NULL AUTO_INCREMENT,
  slug VARCHAR(80) NOT NULL,
  title VARCHAR(255) NOT NULL,
  contest_date VARCHAR(255),
  time_window VARCHAR(255),
  duration VARCHAR(255),
  problem_count INT,
  status VARCHAR(30),
  registered_count INT,
  banner_color VARCHAR(255),
  user_rank INT,
  total_participants INT,
  user_score INT,
  finish_time VARCHAR(255),
  PRIMARY KEY (id),
  UNIQUE KEY uk_coding_contests_slug (slug)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS contest_registrations (
  id BIGINT NOT NULL AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  contest_id BIGINT NOT NULL,
  registered_at DATETIME(6),
  PRIMARY KEY (id),
  UNIQUE KEY uk_contest_reg_user_contest (user_id, contest_id),
  CONSTRAINT fk_contest_reg_user FOREIGN KEY (user_id) REFERENCES users (id),
  CONSTRAINT fk_contest_reg_contest FOREIGN KEY (contest_id) REFERENCES coding_contests (id)
) ENGINE=InnoDB;

-- 7. Learning Paths, Milestones & Notifications
CREATE TABLE IF NOT EXISTS learning_tracks (
  id BIGINT NOT NULL AUTO_INCREMENT,
  slug VARCHAR(80) NOT NULL,
  title VARCHAR(255) NOT NULL,
  category VARCHAR(255),
  level VARCHAR(255),
  duration VARCHAR(255),
  modules_count INT,
  problems_count INT,
  rating DOUBLE,
  students INT,
  companies_json TEXT,
  color VARCHAR(255),
  badge VARCHAR(255),
  description TEXT,
  highlights_json TEXT,
  PRIMARY KEY (id),
  UNIQUE KEY uk_learning_tracks_slug (slug)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS track_enrollments (
  id BIGINT NOT NULL AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  track_id BIGINT NOT NULL,
  progress INT,
  enrolled_at DATETIME(6),
  PRIMARY KEY (id),
  UNIQUE KEY uk_track_enroll_user_track (user_id, track_id),
  CONSTRAINT fk_track_enroll_user FOREIGN KEY (user_id) REFERENCES users (id),
  CONSTRAINT fk_track_enroll_track FOREIGN KEY (track_id) REFERENCES learning_tracks (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS weekly_milestones (
  id BIGINT NOT NULL AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  day_label VARCHAR(20),
  task_title VARCHAR(255) NOT NULL,
  category VARCHAR(40),
  completed BIT(1) NOT NULL DEFAULT b'0',
  sort_order INT,
  PRIMARY KEY (id),
  CONSTRAINT fk_weekly_milestones_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_notifications (
  id BIGINT NOT NULL AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  message VARCHAR(255) NOT NULL,
  time_label VARCHAR(255),
  is_read BIT(1) NOT NULL DEFAULT b'0',
  created_at DATETIME(6),
  PRIMARY KEY (id),
  CONSTRAINT fk_user_notifications_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB;
