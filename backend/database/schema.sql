-- ============================================================
-- TRACE. Lost & Found — SQLite Database Schema
-- 3 clean, normalized tables: users, items, claims
-- ============================================================

PRAGMA foreign_keys = ON;

-- 1. Registered Users
CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name     TEXT    NOT NULL,
    email         TEXT    NOT NULL UNIQUE,
    phone         TEXT    NOT NULL,
    password_hash TEXT    NOT NULL,
    created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- 2. Lost & Found Items
CREATE TABLE IF NOT EXISTS items (
    id                    INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id               INTEGER NOT NULL,
    type                  TEXT    NOT NULL CHECK (type IN ('found', 'lost')),
    title                 TEXT    NOT NULL,
    category              TEXT    NOT NULL,
    location              TEXT    NOT NULL,
    event_date            TEXT    NOT NULL,
    description           TEXT    NOT NULL,
    verification_question TEXT    DEFAULT NULL,
    image_path            TEXT    DEFAULT NULL,
    status                TEXT    NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'returned')),
    created_at            TEXT    NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 3. Ownership Claims (Requests to reclaim a found item or return a lost item)
CREATE TABLE IF NOT EXISTS claims (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    item_id      INTEGER NOT NULL,
    claimant_id  INTEGER NOT NULL,
    message      TEXT    NOT NULL,
    contact_info TEXT    NOT NULL,
    status       TEXT    NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at   TEXT    NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (item_id)     REFERENCES items(id) ON DELETE CASCADE,
    FOREIGN KEY (claimant_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Helpful indexes for fast searching and filtering
CREATE INDEX IF NOT EXISTS idx_items_type     ON items(type);
CREATE INDEX IF NOT EXISTS idx_items_category ON items(category);
CREATE INDEX IF NOT EXISTS idx_items_status   ON items(status);
CREATE INDEX IF NOT EXISTS idx_claims_item    ON claims(item_id);
CREATE INDEX IF NOT EXISTS idx_claims_user    ON claims(claimant_id);
