-- =========================================================
-- PocketPulse PostgreSQL Database Initialization
-- Auto-executed by Docker PostgreSQL container
-- =========================================================

-- 1. Table: expenses
CREATE TABLE IF NOT EXISTS expenses (
    id SERIAL PRIMARY KEY,
    amount NUMERIC(10, 2) NOT NULL,
    category VARCHAR(50) NOT NULL DEFAULT 'other',
    note VARCHAR(255) NOT NULL DEFAULT '',
    mood VARCHAR(20) NOT NULL DEFAULT 'worth',
    date VARCHAR(20) NOT NULL,
    time VARCHAR(20) NOT NULL DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Table: goals (Savings Targets)
CREATE TABLE IF NOT EXISTS goals (
    id SERIAL PRIMARY KEY,
    title VARCHAR(100) NOT NULL,
    target_amount NUMERIC(10, 2) NOT NULL,
    current_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    category VARCHAR(50) NOT NULL DEFAULT 'general',
    deadline VARCHAR(20),
    color VARCHAR(20) NOT NULL DEFAULT '#2563eb',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Table: settings
CREATE TABLE IF NOT EXISTS settings (
    setting_key VARCHAR(50) PRIMARY KEY,
    setting_value TEXT NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Initial Seed Data
INSERT INTO expenses (amount, category, note, mood, date, time) VALUES
(12.50, 'food', 'Nasi Lemak Ayam Berempah', 'worth', TO_CHAR(CURRENT_DATE, 'YYYY-MM-DD'), '12:42 PM'),
(5.20, 'coffee', 'Iced Spanish Latte', 'worth', TO_CHAR(CURRENT_DATE, 'YYYY-MM-DD'), '10:15 AM'),
(8.00, 'transport', 'Grab to LRT & Office', 'neutral', TO_CHAR(CURRENT_DATE - INTERVAL '1 day', 'YYYY-MM-DD'), '08:21 AM'),
(35.00, 'shopping', 'Uniqlo AIRism Oversized Tee', 'worth', TO_CHAR(CURRENT_DATE - INTERVAL '2 day', 'YYYY-MM-DD'), '04:15 PM'),
(15.90, 'software', 'iCloud+ Storage Subscription', 'worth', TO_CHAR(CURRENT_DATE - INTERVAL '3 day', 'YYYY-MM-DD'), '09:00 AM');

INSERT INTO goals (title, target_amount, current_amount, category, deadline, color) VALUES
('iPhone 16 Pro Fund', 4500.00, 1850.00, 'gadgets', TO_CHAR(CURRENT_DATE + INTERVAL '90 day', 'YYYY-MM-DD'), '#2563eb'),
('Japan Autumn Trip', 3000.00, 1200.00, 'travel', TO_CHAR(CURRENT_DATE + INTERVAL '180 day', 'YYYY-MM-DD'), '#ec4899'),
('Emergency Safety Net', 2000.00, 950.00, 'safety', TO_CHAR(CURRENT_DATE + INTERVAL '120 day', 'YYYY-MM-DD'), '#10b981');

INSERT INTO settings (setting_key, setting_value) VALUES
('daily_budget', '50'),
('user_name', 'Pika'),
('currency', 'RM')
ON CONFLICT (setting_key) DO UPDATE SET setting_value = EXCLUDED.setting_value;
