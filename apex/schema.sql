-- The Apex database, whole. SQLite dialect: the same file runs on Turso and on D1.
-- A new database starts from this file (npm run db -- new). A live one changes only through a new file in migrations/,
-- and this file is updated in the same commit; a test fails when the two disagree.
CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  email TEXT,
  created_at INTEGER NOT NULL,
  plan TEXT DEFAULT 'free',
  plan_checked_at INTEGER DEFAULT 0,
  plan_error TEXT
);

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  storage_bytes INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX IF NOT EXISTS projects_account_name ON projects(account_id, name);

CREATE TABLE IF NOT EXISTS api_keys (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  account_id TEXT NOT NULL,
  name TEXT NOT NULL,
  hash TEXT NOT NULL UNIQUE,
  prefix TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  last_used_at INTEGER,
  revoked_at INTEGER
);
CREATE INDEX IF NOT EXISTS api_keys_project ON api_keys(project_id);

CREATE TABLE IF NOT EXISTS data_rows (
  project_id TEXT NOT NULL,
  tbl TEXT NOT NULL,
  id TEXT NOT NULL,
  data TEXT NOT NULL,
  bytes INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (project_id, tbl, id)
);
CREATE INDEX IF NOT EXISTS data_rows_tbl ON data_rows(project_id, tbl, created_at);

CREATE TABLE IF NOT EXISTS counters (
  scope TEXT NOT NULL,
  day TEXT NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (scope, day)
);

CREATE TABLE IF NOT EXISTS rate (
  key_id TEXT NOT NULL,
  minute TEXT NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (key_id, minute)
);

CREATE TABLE IF NOT EXISTS consents (
  account_id TEXT PRIMARY KEY,
  terms_version TEXT NOT NULL,
  accepted_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS otp_attempts (
  account_id TEXT NOT NULL,
  window TEXT NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (account_id, window)
);

CREATE TABLE IF NOT EXISTS certificates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  course TEXT NOT NULL,
  issued_on TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'valid',
  issuer TEXT NOT NULL DEFAULT 'Orca — TabShark',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS totp (
  account_id TEXT PRIMARY KEY,
  secret TEXT NOT NULL,
  confirmed_at INTEGER,
  last_counter INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS recovery_codes (
  account_id TEXT NOT NULL,
  hash TEXT NOT NULL,
  used_at INTEGER,
  PRIMARY KEY (account_id, hash)
);

CREATE TABLE IF NOT EXISTS files (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  name TEXT NOT NULL,
  mime TEXT NOT NULL,
  bytes INTEGER NOT NULL,
  chunks INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS files_project ON files(project_id);

CREATE TABLE IF NOT EXISTS file_chunks (
  file_id TEXT NOT NULL,
  n INTEGER NOT NULL,
  data TEXT NOT NULL,
  PRIMARY KEY (file_id, n)
);
