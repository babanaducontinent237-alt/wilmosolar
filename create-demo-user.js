require('dotenv').config();
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const { normalizePhone } = require('./utils/phone');

const DEMO_PHONE = '+237699000001';
const DEMO_PASSWORD = 'User@12345';
const DEMO_NAME = 'Utilisateur Demo';

(async () => {
    try {
        const pool = mysql.createPool({
            host: process.env.DB_HOST || process.env.MYSQLHOST,
            port: Number(process.env.DB_PORT || process.env.MYSQLPORT || 3306),
            user: process.env.DB_USER || process.env.MYSQLUSER,
            password: process.env.DB_PASSWORD || process.env.MYSQLPASSWORD,
            database: process.env.DB_NAME || process.env.MYSQLDATABASE,
            waitForConnections: true,
            connectionLimit: 10,
            queueLimit: 0
        });

        const connection = await pool.getConnection();
        const phone = normalizePhone(DEMO_PHONE);
        const hashedPassword = await bcrypt.hash(DEMO_PASSWORD, 12);
        const referralCode = 'PND' + phone.slice(-4) + 'DEMO';

        const [existing] = await connection.query('SELECT phone FROM users WHERE phone = ?', [phone]);
        if (existing.length > 0) {
            await connection.query(
                'UPDATE users SET password = ?, full_name = ?, is_active = 1 WHERE phone = ?',
                [hashedPassword, DEMO_NAME, phone]
            );
            console.log('Utilisateur demo mis a jour.');
        } else {
            await connection.query(
                `INSERT INTO users (phone, password, full_name, referral_code, is_active, balance)
                 VALUES (?, ?, ?, ?, 1, 0)`,
                [phone, hashedPassword, DEMO_NAME, referralCode]
            );
            console.log('Utilisateur demo cree.');
        }

        console.log('\nUtilisateur:');
        console.log('  Telephone: 699000001 (ou +237699000001)');
        console.log('  Password:  User@12345');
        console.log('  URL:       /login');

        await connection.release();
        await pool.end();
        process.exit(0);
    } catch (err) {
        console.error('Erreur:', err.message);
        process.exit(1);
    }
})();
