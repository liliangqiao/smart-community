-- 社区管理系统数据库表结构
-- 生成时间: 2026-04-21

-- 用户表
CREATE TABLE IF NOT EXISTS `users` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `username` VARCHAR(255) NOT NULL UNIQUE,
    `password` VARCHAR(255) NOT NULL,
    `full_name` VARCHAR(255),
    `role` VARCHAR(50),
    `phone` VARCHAR(50),
    `avatar_url` VARCHAR(500),
    `building` VARCHAR(100),
    `unit` VARCHAR(100),
    `room_number` VARCHAR(100),
    `area` DECIMAL(10,2),
    `rate` DECIMAL(10,2),
    `status` VARCHAR(50) DEFAULT '正常',
    `check_in_date` DATETIME,
    `created_at` DATETIME NOT NULL,
    `updated_at` DATETIME
);

-- 账单表
CREATE TABLE IF NOT EXISTS `bills` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `bill_id` VARCHAR(255) NOT NULL UNIQUE,
    `owner_name` VARCHAR(255) NOT NULL,
    `owner_phone` VARCHAR(50) NOT NULL,
    `property_address` VARCHAR(500) NOT NULL,
    `property_area` DECIMAL(10,2) NOT NULL,
    `unit_price` DECIMAL(10,2) NOT NULL,
    `property_fee` DECIMAL(10,2) NOT NULL,
    `water_fee` DECIMAL(10,2),
    `electricity_fee` DECIMAL(10,2),
    `gas_fee` DECIMAL(10,2),
    `parking_fee` DECIMAL(10,2),
    `other_fees` DECIMAL(10,2),
    `total_amount` DECIMAL(10,2) NOT NULL,
    `status` VARCHAR(50) NOT NULL,
    `due_date` DATETIME,
    `paid_at` DATETIME,
    `billing_period` VARCHAR(100) NOT NULL,
    `created_at` DATETIME NOT NULL,
    `updated_at` DATETIME
);

-- 业主表
CREATE TABLE IF NOT EXISTS `owners` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `name` VARCHAR(255) NOT NULL,
    `phone` VARCHAR(50) NOT NULL UNIQUE,
    `property_address` VARCHAR(500) NOT NULL,
    `unit_number` VARCHAR(100),
    `property_area` DECIMAL(10,2),
    `property_type` VARCHAR(100),
    `check_in_date` DATETIME,
    `emergency_contact` VARCHAR(255),
    `emergency_phone` VARCHAR(100),
    `remark` TEXT,
    `is_active` TINYINT(1) DEFAULT 1,
    `created_at` DATETIME NOT NULL,
    `updated_at` DATETIME
);

-- 维修工单表
CREATE TABLE IF NOT EXISTS `repair_orders` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `order_id` VARCHAR(100),
    `title` VARCHAR(255),
    `description` TEXT,
    `location` VARCHAR(500),
    `type` VARCHAR(100),
    `status` VARCHAR(50) DEFAULT 'PENDING',
    `priority` VARCHAR(50) DEFAULT 'NORMAL',
    `reporter_name` VARCHAR(255),
    `reporter_phone` VARCHAR(50),
    `technician_name` VARCHAR(255),
    `technician_id` BIGINT,
    `technician_phone` VARCHAR(50),
    `created_at` DATETIME NOT NULL,
    `updated_at` DATETIME,
    `accepted_at` DATETIME,
    `departed_at` DATETIME,
    `arrived_at` DATETIME,
    `started_at` DATETIME,
    `estimated_completion_time` DATETIME,
    `completed_at` DATETIME
);

-- 技师表
CREATE TABLE IF NOT EXISTS `technicians` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `name` VARCHAR(255) NOT NULL,
    `avatar_url` VARCHAR(500),
    `skills` VARCHAR(500),
    `workload` INT DEFAULT 0,
    `status` VARCHAR(50) DEFAULT 'available',
    `phone` VARCHAR(50),
    `password` VARCHAR(255)
);

-- 通知表
CREATE TABLE IF NOT EXISTS `notices` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `title` VARCHAR(500),
    `content` TEXT,
    `author` VARCHAR(255),
    `is_pinned` TINYINT(1) DEFAULT 0,
    `publish_date` DATETIME NOT NULL,
    `likes` INT DEFAULT 0,
    `dislikes` INT DEFAULT 0,
    `views` INT DEFAULT 0
);

-- 通知浏览记录表
CREATE TABLE IF NOT EXISTS `notice_views` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `notice_id` BIGINT,
    `user_id` BIGINT,
    `viewed_at` DATETIME NOT NULL
);

-- 通知投票表
CREATE TABLE IF NOT EXISTS `notice_votes` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `notice_id` BIGINT,
    `user_id` BIGINT,
    `vote_type` VARCHAR(20),
    `voted_at` DATETIME NOT NULL
);

-- 投票调查表
CREATE TABLE IF NOT EXISTS `surveys` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `title` VARCHAR(500),
    `description` TEXT,
    `author` VARCHAR(255),
    `participants` INT DEFAULT 0,
    `target_participants` INT DEFAULT 100,
    `deadline` DATETIME,
    `status` VARCHAR(50) DEFAULT '进行中',
    `priority` VARCHAR(50) DEFAULT 'NORMAL',
    `created_at` DATETIME NOT NULL
);

-- 调查回复表
CREATE TABLE IF NOT EXISTS `survey_responses` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `survey_id` BIGINT,
    `user_id` BIGINT,
    `user_name` VARCHAR(255),
    `content` TEXT,
    `responded_at` DATETIME NOT NULL
);

-- 调查投票表
CREATE TABLE IF NOT EXISTS `survey_votes` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `survey_id` BIGINT,
    `user_id` BIGINT,
    `user_name` VARCHAR(255),
    `voted_at` DATETIME NOT NULL
);

-- 系统通知表
CREATE TABLE IF NOT EXISTS `notifications` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `user_phone` VARCHAR(50) NOT NULL,
    `title` VARCHAR(255) NOT NULL,
    `content` VARCHAR(1000),
    `type` VARCHAR(50) DEFAULT 'BILL',
    `is_read` TINYINT(1) DEFAULT 0,
    `created_at` DATETIME NOT NULL
);
