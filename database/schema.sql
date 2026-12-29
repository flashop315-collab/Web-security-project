-- Web Security & Reliability Scanner - Database Schema (Neon Postgres)
-- Run this script in your Neon SQL Editor or via psql.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Users table for authentication
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);
