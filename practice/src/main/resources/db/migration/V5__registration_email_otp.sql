-- ExpressInventory: Support pre-account email OTP verification during registration
-- Target: TiDB Cloud Serverless / MySQL 8.0+
-- Non-destructive migration; preserves all existing verification_challenges and users rows.

ALTER TABLE verification_challenges
    MODIFY COLUMN user_id INT NULL;

ALTER TABLE verification_challenges
    ADD COLUMN IF NOT EXISTS target_email VARCHAR(255) NULL;

CREATE INDEX IF NOT EXISTS idx_vc_email_purpose_status
    ON verification_challenges (target_email, purpose, status);

CREATE INDEX IF NOT EXISTS idx_vc_email_purpose_created
    ON verification_challenges (target_email, purpose, created_at);
