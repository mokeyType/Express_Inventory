-- ExpressInventory: Guided Product Demo preference on users table
-- Target: TiDB Cloud Serverless / MySQL 8.0+
-- Non-destructive migration preserving all existing user records.

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS show_demo_on_login BOOLEAN NOT NULL DEFAULT TRUE;
