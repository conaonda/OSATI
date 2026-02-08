-- Migration: Add download_history table and is_valid column to images
-- Version: 004

-- Add is_valid to images if it doesn't exist (SQLite doesn't support IF NOT EXISTS in ALTER TABLE easily, but for a fresh script it's fine)
-- If this script is run on an existing DB, it might fail if is_valid already exists, so we focus on the table creation which is requested.

ALTER TABLE images ADD COLUMN is_valid BOOLEAN DEFAULT 1;

CREATE TABLE IF NOT EXISTS download_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  image_id INTEGER NOT NULL,
  downloaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(user_id) REFERENCES users(id),
  FOREIGN KEY(image_id) REFERENCES images(id)
);
