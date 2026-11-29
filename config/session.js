const session = require('express-session');
const pool = require('./database');

const shouldUseMySqlStore = process.env.NODE_ENV === 'production'
    && (process.env.DB_HOST || process.env.MYSQLHOST)
    && (process.env.DB_NAME || process.env.MYSQLDATABASE);

let sessionStore;

if (shouldUseMySqlStore) {
    try {
        const MySQLStore = require('express-mysql-session')(session);
        sessionStore = new MySQLStore({}, pool);
    } catch (error) {
        console.warn('Impossible d initialiser le store de sessions MySQL, utilisation du store mémoire:', error.message);
        sessionStore = new session.MemoryStore();
    }
} else {
    sessionStore = new session.MemoryStore();
}

module.exports = session({
    secret: process.env.SESSION_SECRET || 'fallback-secret',
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 1000 * 60 * 60 * 24,
        sameSite: 'strict'
    },
    name: 'pandora.sid'
});