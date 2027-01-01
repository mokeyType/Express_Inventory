-- ExpressInventory: Reusable Email OTP Verification Challenges
-- Target: TiDB Cloud Serverless / MySQL 8.0+
-- Non-destructive migration; preserves all existing user & application data.

CREATE TABLE IF NOT EXISTS verification_challenges (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    challenge_id VARCHAR(64) NOT NULL,
    user_id INT NOT NULL,
    purpose VARCHAR(50) NOT NULL,
    session_hash VARCHAR(64) NOT NULL,
    otp_hash VARCHAR(128) NULL,
    verification_token_hash VARCHAR(128) NULL,
    status VARCHAR(30) NOT NULL,
    attempts INT NOT NULL DEFAULT 0,
    expires_at DATETIME(6) NOT NULL,
    token_expires_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL,
    last_sent_at DATETIME(6) NOT NULL,
    verified_at DATETIME(6) NULL,
    consumed_at DATETIME(6) NULL,
    CONSTRAINT uk_verification_challenge_id UNIQUE (challenge_id),
    CONSTRAINT uk_verification_token_hash UNIQUE (verification_token_hash),
    CONSTRAINT fk_vc_user FOREIGN KEY (user_id) REFERENCES users (id),
    INDEX idx_vc_user_purpose_status (user_id, purpose, status),
    INDEX idx_vc_expires_at (expires_at),
    INDEX idx_vc_user_purpose_created (user_id, purpose, created_at)
);
