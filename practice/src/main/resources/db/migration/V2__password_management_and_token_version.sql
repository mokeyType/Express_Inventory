-- ExpressInventory: Create / Update Password & JWT Token Versioning
-- Target: TiDB Cloud Serverless / MySQL 8.0+
-- Non-destructive migration preserving all existing user IDs and relationships.

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS google_id VARCHAR(128) NULL,
    ADD COLUMN IF NOT EXISTS token_version INT NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS last_google_auth_at DATETIME(6) NULL;

-- Unique constraint on nullable google_id (allows unlimited NULLs for LOCAL-only users)
ALTER TABLE users
    ADD CONSTRAINT uk_users_google_id UNIQUE (google_id);

-- Note:
--   * Existing GOOGLE users have google_id = NULL until their next Google OAuth login,
--     when Google's verified `sub` claim is stored (no fabricated identifiers).
--   * Existing password hashes (BCrypt) and auth_provider values are preserved unchanged.
--   * token_version starts at 0 and increments on every set-password / change-password call.
