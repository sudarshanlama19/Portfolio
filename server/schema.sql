-- ============================================================================
-- Sudarshan Lama Portfolio — PostgreSQL Production Schema
-- ============================================================================
-- Run this script once against your production PostgreSQL database
-- (e.g., Neon, Supabase, Railway PostgreSQL, or Render PostgreSQL):
--
--   psql "$DATABASE_URL" -f server/schema.sql
--
-- The Express server also executes these idempotent CREATE TABLE IF NOT EXISTS
-- statements automatically on startup when DATABASE_URL is configured.
-- ============================================================================

-- 1. Owner authentication credential (singleton row id = 1)
-- Used only when OWNER_PASSWORD / OWNER_PASSWORD_HASH env vars are not set.
CREATE TABLE IF NOT EXISTS owner_credentials (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  algorithm TEXT NOT NULL DEFAULT 'scrypt',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Server-side opaque owner sessions (only SHA-256 token hashes are stored)
CREATE TABLE IF NOT EXISTS owner_sessions (
  token_hash TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_owner_sessions_expires_at
  ON owner_sessions (expires_at);

-- 3. Encrypted contact form submissions (AES-256-GCM payload)
CREATE TABLE IF NOT EXISTS contact_messages (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  masked_email TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT 'Portfolio Inquiry',
  encrypted_payload TEXT NOT NULL,
  salt TEXT NOT NULL,
  iv TEXT NOT NULL,
  auth_tag TEXT NOT NULL,
  checksum TEXT NOT NULL,
  delivered_via TEXT NOT NULL CHECK (delivered_via IN ('smtp', 'formsubmit', 'inbox_storage', 'failed')),
  security_protocol TEXT NOT NULL DEFAULT 'AES-256-GCM-ENCRYPTED',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_contact_messages_created_at
  ON contact_messages (created_at DESC);

-- 4. Persistent uploaded assets (preserves transparent PNG profile photos across redeploys)
CREATE TABLE IF NOT EXISTS profile_assets (
  asset_key TEXT PRIMARY KEY,
  mime_type TEXT NOT NULL CHECK (mime_type IN ('image/png', 'image/jpeg', 'image/webp')),
  byte_length INTEGER NOT NULL CHECK (byte_length > 0 AND byte_length <= 4194304),
  data_base64 TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
