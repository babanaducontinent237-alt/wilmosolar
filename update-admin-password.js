require('dotenv').config();
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');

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
        const username = 'admin';
        const password = 'Admin@12345';
        const hashedPassword = await bcrypt.hash(password, 12);

        const [existing] = await connection.query('SELECT id FROM admins WHERE username = ?', [username]);
        if (existing.length > 0) {
            await connection.query('UPDATE admins SET password = ? WHERE username = ?', [hashedPassword, username]);
            console.log('Mot de passe admin mis a jour.');
        } else {
            await connection.query('INSERT INTO admins (username, password) VALUES (?, ?)', [username, hashedPassword]);
            console.log('Administrateur cree.');
        }

        console.log('\nAdmin:');
        console.log('  Username: admin');
        console.log('  Password: Admin@12345');
        console.log('  URL:      /admin/login');

        await connection.release();
        await pool.end();
        process.exit(0);
    } catch (err) {
        console.error('Erreur:', err.message);
        process.exit(1);
    }
})();
