const pool = require('../config/database');

exports.isAdmin = async (req, res, next) => {
    if (!req.session || !req.session.admin) {
        console.log('[ADMIN] session absente pour', req.originalUrl);
        return res.redirect('/admin/login');
    }

    try {
        const [rows] = await pool.query('SELECT id FROM admins WHERE id = ?', [req.session.admin.id]);
        if (rows.length === 0) {
            console.log('[ADMIN] admin introuvable en base pour', req.session.admin.id);
            req.session.destroy(() => {
                res.redirect('/admin/login');
            });
            return;
        }
    } catch (err) {
        console.error('[ERROR isAdmin]', err);
        return res.render('error', { title: 'Erreur', message: 'Erreur de verification admin' });
    }

    next();
};
