require('dotenv').config();
const mysql = require('mysql2/promise');

(async () => {
    const configs = [
        {
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            label: 'env'
        },
        { host: 'localhost', user: 'root', password: '', database: 'pandora_db', label: 'pandora_db' },
        { host: 'localhost', user: 'root', password: '', database: 'wilmosolar_db', label: 'wilmosolar_db' },
        { host: 'localhost', user: 'root', password: '', database: 'pandora', label: 'pandora' }
    ];

    for (const { label, ...cfg } of configs) {
        try {
            const conn = await mysql.createConnection(cfg);
            console.log(`OK [${label}] -> ${cfg.database}`);
            try {
                const [admins] = await conn.query('SELECT id, username FROM admins');
                console.log('  admins:', admins.length, admins.map((a) => a.username).join(', ') || '(none)');
            } catch (e) {
                console.log('  admins table:', e.code || e.message);
            }
            try {
                const [users] = await conn.query('SELECT phone, full_name, is_active FROM users LIMIT 5');
                console.log('  users:', users.length);
                users.forEach((u) => console.log('   -', u.phone, u.full_name, 'active=' + u.is_active));
            } catch (e) {
                console.log('  users table:', e.code || e.message);
            }
            await conn.end();
        } catch (err) {
            console.log(`FAIL [${label}]`, err.code || '', err.message);
        }
    }
})();
