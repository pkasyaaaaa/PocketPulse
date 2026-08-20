-- =========================================================
-- PocketPulse MySQL Database Schema
-- Ready for phpMyAdmin import
-- =========================================================

CREATE DATABASE IF NOT EXISTS `pocketpulse` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `pocketpulse`;

-- ---------------------------------------------------------
-- 1. Table: `expenses`
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS `expenses` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `amount` DECIMAL(10, 2) NOT NULL,
  `category` VARCHAR(50) NOT NULL DEFAULT 'other',
  `note` VARCHAR(255) NOT NULL DEFAULT '',
  `mood` ENUM('worth', 'neutral', 'regret') NOT NULL DEFAULT 'worth',
  `date` DATE NOT NULL,
  `time` VARCHAR(20) NOT NULL DEFAULT '',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------
-- 2. Table: `goals` (Savings Targets)
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS `goals` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(100) NOT NULL,
  `target_amount` DECIMAL(10, 2) NOT NULL,
  `current_amount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `category` VARCHAR(50) NOT NULL DEFAULT 'general',
  `deadline` DATE NULL,
  `color` VARCHAR(20) NOT NULL DEFAULT '#2563eb',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------
-- 3. Table: `settings`
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS `settings` (
  `setting_key` VARCHAR(50) PRIMARY KEY,
  `setting_value` TEXT NOT NULL,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------
-- Sample Seed Data
-- ---------------------------------------------------------
INSERT INTO `expenses` (`amount`, `category`, `note`, `mood`, `date`, `time`) VALUES
(12.50, 'food', 'Nasi Lemak Ayam Berempah', 'worth', CURDATE(), '12:42 PM'),
(5.20, 'coffee', 'Iced Spanish Latte', 'worth', CURDATE(), '10:15 AM'),
(8.00, 'transport', 'Grab to LRT & Office', 'neutral', DATE_SUB(CURDATE(), INTERVAL 1 DAY), '08:21 AM'),
(35.00, 'shopping', 'Uniqlo AIRism T-Shirt', 'worth', DATE_SUB(CURDATE(), INTERVAL 2 DAY), '04:15 PM'),
(15.90, 'software', 'iCloud+ Storage Subscription', 'worth', DATE_SUB(CURDATE(), INTERVAL 3 DAY), '09:00 AM');

INSERT INTO `goals` (`title`, `target_amount`, `current_amount`, `category`, `deadline`, `color`) VALUES
('iPhone 16 Pro Fund', 4500.00, 1850.00, 'gadgets', DATE_ADD(CURDATE(), INTERVAL 90 DAY), '#2563eb'),
('Japan Autumn Trip', 3000.00, 1200.00, 'travel', DATE_ADD(CURDATE(), INTERVAL 180 DAY), '#ec4899'),
('Emergency Safety Net', 2000.00, 950.00, 'safety', DATE_ADD(CURDATE(), INTERVAL 120 DAY), '#10b981');

INSERT INTO `settings` (`setting_key`, `setting_value`) VALUES
('daily_budget', '50'),
('user_name', 'Pika'),
('currency', 'RM'),
('monthly_income', '3500')
ON DUPLICATE KEY UPDATE `setting_value` = VALUES(`setting_value`);
