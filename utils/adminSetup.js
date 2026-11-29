const bcrypt = require('bcrypt');
const mysql = require('mysql2/promise');

/**
 * Create or update the admin account using explicit credentials.
 * If a legacy 'admin' account exists and a different username is requested,
 * the legacy row is replaced so the default username cannot remain active.
 */
async function upsertAdminAccount(conn, username, password) {
    const cleanUsername = String(username || '').trim();
    const cleanPassword = String(password || '');

    if (!cleanUsername || !cleanPassword) {
        throw new Error('ADMIN_USERNAME et ADMIN_PASSWORD sont requis.');
    }

    const hashedPassword = await bcrypt.hash(cleanPassword, 12);
    const [existingTarget] = await conn.query(
        'SELECT id FROM admins WHERE username = ? LIMIT 1',
        [cleanUsername]
    );

    if (existingTarget.length > 0) {
        await conn.query(
            'UPDATE admins SET password = ? WHERE id = ?',
            [hashedPassword, existingTarget[0].id]
        );
        if (cleanUsername !== 'admin') {
            await conn.query('DELETE FROM admins WHERE username = ?', ['admin']);
        }
        return 'updated';
    }

    if (cleanUsername !== 'admin') {
        const [legacyAdmin] = await conn.query(
            'SELECT id FROM admins WHERE username = ? LIMIT 1',
            ['admin']
        );
        if (legacyAdmin.length > 0) {
            await conn.query(
                'UPDATE admins SET username = ?, password = ? WHERE id = ?',
                [cleanUsername, hashedPassword, legacyAdmin[0].id]
            );
            return 'renamed';
        }
    }

    await conn.query(
        'INSERT INTO admins (username, password) VALUES (?, ?)',
        [cleanUsername, hashedPassword]
    );
    return 'created';
}

/**
 * CLI entrypoint for create-admin.js and update-admin-password.js.
 * Reads credentials from ADMIN_USERNAME/ADMIN_PASSWORD env vars or CLI args.
 */
async function runAdminCli() {
    require('dotenv').config();
    const username = (process.env.ADMIN_USERNAME || process.argv[2] || '').trim();
    const password = process.env.ADMIN_PASSWORD || process.argv[3] || '';

    if (!username || !password) {
        console.error('Definissez ADMIN_USERNAME et ADMIN_PASSWORD (env ou arguments CLI).');
        process.exit(1);
    }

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
    try {
        const action = await upsertAdminAccount(connection, username, password);
        console.log(`Administrateur (${username}) ${action} avec succes.`);
    } finally {
        connection.release();
        await pool.end();
    }
}

module.exports = { upsertAdminAccount, runAdminCli };
