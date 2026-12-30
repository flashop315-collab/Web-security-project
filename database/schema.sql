-- Web Security & Reliability Scanner - Database Schema (Neon Postgres)
-- Approved design documented in docs/DATABASE.md.
-- All tables live inside the dedicated `app` schema (never `public`).
-- No privileges are granted to `anon`.

CREATE SCHEMA IF NOT EXISTS app;

-- Table 1: app.users
-- Stores registered user accounts, bcrypt password hashes (never plain passwords),
-- and role-based access ('user' sees own scans; 'admin' can view all scans).
CREATE TABLE IF NOT EXISTS app.users (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name VARCHAR(100) NOT NULL CHECK (char_length(trim(name)) > 0),
  email VARCHAR(100) NOT NULL UNIQUE CHECK (email = lower(trim(email)) AND email LIKE '%@%.%'),
  password_hash TEXT NOT NULL CHECK (char_length(password_hash) > 0),
  role VARCHAR(10) NOT NULL DEFAULT 'user'
    CHECK (role IN ('user', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON app.users (email);

-- Table 2: app.scans
-- Stores one summary row per passive public-domain security & reliability scan,
-- linked to the user who ran it so dashboards and history load quickly.
CREATE TABLE IF NOT EXISTS app.scans (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES app.users(id) ON DELETE CASCADE,
  domain VARCHAR(255) NOT NULL CHECK (domain = lower(trim(domain)) AND char_length(domain) > 0),
  resolved_ip VARCHAR(64),
  overall_score INTEGER NOT NULL
    CHECK (overall_score >= 0 AND overall_score <= 100),
  grade VARCHAR(2) NOT NULL
    CHECK (grade IN ('A+', 'A', 'B', 'C', 'D', 'F')),
  http_status INTEGER
    CHECK (http_status IS NULL OR (http_status >= 100 AND http_status <= 599)),
  response_time_ms INTEGER
    CHECK (response_time_ms IS NULL OR response_time_ms >= 0),
  ssl_valid BOOLEAN NOT NULL DEFAULT false,
  ssl_issuer VARCHAR(255),
  ssl_expires_at TIMESTAMPTZ,
  summary_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_scans_user_created ON app.scans (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_scans_user_domain ON app.scans (user_id, domain);

-- Table 3: app.scan_checks
-- Stores individual SSL, security header, DNS, and reliability findings for each
-- scan so charts and plain-English fix recommendations are easy to query.
CREATE TABLE IF NOT EXISTS app.scan_checks (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  scan_id BIGINT NOT NULL REFERENCES app.scans(id) ON DELETE CASCADE,
  category VARCHAR(30) NOT NULL
    CHECK (category IN ('ssl', 'headers', 'dns', 'reliability')),
  check_key VARCHAR(60) NOT NULL CHECK (char_length(trim(check_key)) > 0),
  title VARCHAR(120) NOT NULL CHECK (char_length(trim(title)) > 0),
  status VARCHAR(10) NOT NULL
    CHECK (status IN ('pass', 'warn', 'fail')),
  details TEXT NOT NULL,
  recommendation TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_scan_checks_scan_id ON app.scan_checks (scan_id);
CREATE INDEX IF NOT EXISTS idx_scan_checks_status ON app.scan_checks (scan_id, status);
