-- ExpressInventory: Manual Payment Integration (Cash & UPI) + Stock Reservation
-- Target: TiDB Cloud Serverless / MySQL 8.0+
-- IMPORTANT:
--   1. Back up the database before running on production.
--   2. Inspect whether columns from commit cb30956 (product.version, sales.idempotency_key,
--      sales_items.unit_price) already exist before running ALTER statements.
--   3. Do NOT drop P_stock until the updated backend & frontend are deployed and verified.

-- 1. Product: add available_stock and reserved_stock (non-negative)
ALTER TABLE product
    ADD COLUMN IF NOT EXISTS available_stock INT NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS reserved_stock INT NOT NULL DEFAULT 0;

-- Migrate existing stock once (only where not yet migrated)
UPDATE product
SET available_stock = COALESCE(P_stock, 0),
    reserved_stock = 0
WHERE available_stock = 0 AND reserved_stock = 0 AND COALESCE(P_stock, 0) > 0;

-- Enforce non-negative check constraints (TiDB enforces when tidb_enable_check_constraint = ON)
ALTER TABLE product
    ADD CONSTRAINT chk_product_stock_non_negative
    CHECK (available_stock >= 0 AND reserved_stock >= 0);

-- 2. Sales: lifecycle, totals, payment method, UPI snapshots, request hash, timestamps
ALTER TABLE sales
    ADD COLUMN IF NOT EXISTS total_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'COMPLETED',
    ADD COLUMN IF NOT EXISTS payment_method VARCHAR(10) NULL,
    ADD COLUMN IF NOT EXISTS payee_upi_id VARCHAR(120) NULL,
    ADD COLUMN IF NOT EXISTS payee_name VARCHAR(120) NULL,
    ADD COLUMN IF NOT EXISTS request_hash CHAR(64) NULL,
    ADD COLUMN IF NOT EXISTS created_at DATETIME(6) NULL,
    ADD COLUMN IF NOT EXISTS completed_at DATETIME(6) NULL,
    ADD COLUMN IF NOT EXISTS cancelled_at DATETIME(6) NULL;

-- Backfill legacy sales totals from sales_items
UPDATE sales s
SET s.total_amount = COALESCE((
    SELECT SUM(si.Amount) FROM sales_items si WHERE si.Sale_ID = s.Sale_ID
), 0.00)
WHERE s.total_amount = 0.00;

-- Mark all pre-existing sales COMPLETED (legacy exception: no fabricated Payment rows)
UPDATE sales
SET status = 'COMPLETED'
WHERE status IS NULL OR status = '';

-- Backfill created_at and completed_at from Sale_Date + Sale_Time
UPDATE sales
SET created_at = TIMESTAMP(Sale_Date, COALESCE(Sale_Time, '00:00:00')),
    completed_at = TIMESTAMP(Sale_Date, COALESCE(Sale_Time, '00:00:00'))
WHERE created_at IS NULL AND Sale_Date IS NOT NULL;

CREATE INDEX idx_sales_user_status_created
    ON sales (user_id, status, created_at);

CREATE INDEX idx_sales_user_status_completed
    ON sales (user_id, status, completed_at);

-- 3. Sales items: backfill unit_price where reliable Amount / Quantity exists
UPDATE sales_items
SET unit_price = ROUND(Amount / Quantity, 2)
WHERE unit_price IS NULL AND Quantity > 0;

CREATE INDEX idx_sales_items_sale ON sales_items (Sale_ID);
CREATE INDEX idx_sales_items_product_sale ON sales_items (Product_ID, Sale_ID);

-- 4. Payment settings (1:0..1 per user)
CREATE TABLE IF NOT EXISTS payment_settings (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    upi_id VARCHAR(120) NULL,
    payee_name VARCHAR(120) NULL,
    upi_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    CONSTRAINT uk_payment_settings_user UNIQUE (user_id),
    CONSTRAINT fk_payment_settings_user FOREIGN KEY (user_id) REFERENCES users (id)
);

-- 5. Payments (1:0..1 per sale; created only on manual confirmation)
CREATE TABLE IF NOT EXISTS payments (
    payment_id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    sale_id INT NOT NULL,
    user_id INT NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    payment_method VARCHAR(10) NOT NULL,
    transaction_reference VARCHAR(100) NULL,
    payee_upi_id VARCHAR(120) NULL,
    confirmed_by INT NOT NULL,
    confirmed_at DATETIME(6) NOT NULL,
    CONSTRAINT uk_payments_sale UNIQUE (sale_id),
    CONSTRAINT uk_payments_user_txn_ref UNIQUE (user_id, transaction_reference),
    CONSTRAINT fk_payments_sale FOREIGN KEY (sale_id) REFERENCES sales (Sale_ID),
    CONSTRAINT fk_payments_owner FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT fk_payments_confirmed_by FOREIGN KEY (confirmed_by) REFERENCES users (id),
    INDEX idx_payments_user_confirmed (user_id, confirmed_at),
    INDEX idx_payments_user_method_confirmed (user_id, payment_method, confirmed_at)
);

-- 6. Verification queries (run after migration!)
-- Expect 0 rows:
SELECT Product_id, P_stock, available_stock, reserved_stock
FROM product
WHERE available_stock < 0 OR reserved_stock < 0 OR available_stock <> COALESCE(P_stock, 0);

-- Expect 0 mismatch rows:
SELECT s.Sale_ID, s.total_amount, COALESCE(SUM(si.Amount), 0) AS item_sum
FROM sales s
LEFT JOIN sales_items si ON si.Sale_ID = s.Sale_ID
GROUP BY s.Sale_ID, s.total_amount
HAVING s.total_amount <> COALESCE(SUM(si.Amount), 0);

-- Follow-up cleanup (run ONLY after new backend + frontend are deployed and verified):
-- ALTER TABLE product DROP COLUMN P_stock;
