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

        console.log('Vérification de la table admins...');
        const [columns] = await connection.query('DESCRIBE admins');
        console.log('Colonnes:', columns.map(c => c.Field).join(', '));

        const username = 'admin';
        const password = 'Admin@12345';

        const [existing] = await connection.query('SELECT * FROM admins WHERE username = ?', [username]);

        if (existing.length > 0) {
            console.log('Un administrateur avec le username "' + username + '" existe déjà.');
            const hashedPassword = await bcrypt.hash(password, 12);
            await connection.query('UPDATE admins SET password = ? WHERE username = ?', [hashedPassword, username]);
            console.log('Mot de passe mis à jour avec succès.');
        } else {
            const hashedPassword = await bcrypt.hash(password, 12);
            await connection.query('INSERT INTO admins (username, password) VALUES (?, ?)', [username, hashedPassword]);
            console.log('✅ Administrateur créé avec succès!');
        }

        console.log('\nCredentials:');
        console.log('Username: ' + username);
        console.log('Password: ' + password);

        await connection.release();
        await pool.end();
        process.exit(0);
    } catch (err) {
        console.error('❌ Erreur:', err.message);
        process.exit(1);
    }
})();
