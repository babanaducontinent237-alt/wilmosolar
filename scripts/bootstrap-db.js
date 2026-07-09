require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const statements = [
    `CREATE TABLE IF NOT EXISTS referrals (
        id INT AUTO_INCREMENT PRIMARY KEY,
        referrer_phone VARCHAR(20) NOT NULL,
        referred_phone VARCHAR(20) NOT NULL,
        bonus_earned DECIMAL(12,2) DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_referred (referred_phone)
    )`,
    `CREATE TABLE IF NOT EXISTS products (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        price DECIMAL(12,2) NOT NULL,
        daily_rate DECIMAL(12,2) NOT NULL,
        duration_days INT DEFAULT 90,
        image_url VARCHAR(255) DEFAULT NULL,
        description TEXT DEFAULT NULL,
        is_active TINYINT(1) DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS purchases (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_phone VARCHAR(20) NOT NULL,
        product_id INT NOT NULL,
        amount_paid DECIMAL(12,2) NOT NULL,
        daily_rate DECIMAL(12,2) NOT NULL,
        start_date DATETIME NOT NULL,
        end_date DATETIME NOT NULL,
        next_payout DATETIME DEFAULT NULL,
        status VARCHAR(30) DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS deposits (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_phone VARCHAR(20) NOT NULL,
        amount DECIMAL(12,2) NOT NULL,
        method VARCHAR(50) NOT NULL,
        payment_phone VARCHAR(20) NOT NULL,
        payment_target VARCHAR(100) DEFAULT NULL,
        transaction_id VARCHAR(100) DEFAULT NULL,
        status VARCHAR(30) DEFAULT 'en_attente',
        processed_by VARCHAR(50) DEFAULT NULL,
        processed_at DATETIME DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS withdrawals (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_phone VARCHAR(20) NOT NULL,
        amount_requested DECIMAL(12,2) NOT NULL,
        fee DECIMAL(12,2) NOT NULL,
        amount_net DECIMAL(12,2) NOT NULL,
        status VARCHAR(30) DEFAULT 'en_attente',
        processed_by VARCHAR(50) DEFAULT NULL,
        processed_at DATETIME DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS transactions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_phone VARCHAR(20) NOT NULL,
        type VARCHAR(30) NOT NULL,
        amount DECIMAL(12,2) NOT NULL,
        description VARCHAR(255) DEFAULT NULL,
        status VARCHAR(30) DEFAULT 'confirmee',
        reference VARCHAR(50) DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS sessions (
        session_id VARCHAR(128) NOT NULL PRIMARY KEY,
        expires INT UNSIGNED NOT NULL,
        data MEDIUMTEXT
    )`
];

const defaultProducts = [];

(async () => {
    const conn = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        multipleStatements: true
    });

    for (const sql of statements) {
        await conn.query(sql);
    }

    const [cols] = await conn.query('DESCRIBE products');
    if (!cols.some((c) => c.Field === 'description')) {
        await conn.query('ALTER TABLE products ADD COLUMN description TEXT NULL AFTER image_url');
    }

    await conn.end();
    const { syncProducts } = require('./sync-products');
    await syncProducts();
    console.log('Base initialisee sur', process.env.DB_NAME);
})().catch((err) => {
    console.error('Erreur bootstrap:', err.message);
    process.exit(1);
});
