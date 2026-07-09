const { validationResult } = require('express-validator');
const bcrypt = require('bcrypt');
const User = require('../models/User');
const Admin = require('../models/Admin');
const Referral = require('../models/Referral');
const { logRegistrationBlocked } = require('../utils/activityLogger');
const { normalizePhone, phoneCandidates } = require('../utils/phone');

function isAdminLoginRoute(req) {
    return req.baseUrl === '/admin' || req.originalUrl.startsWith('/admin/login');
}

function renderLoginView(req, res, options = {}) {
    const adminLogin = isAdminLoginRoute(req);
    const view = adminLogin ? 'admin/login' : 'auth/login';
    const payload = {
        title: adminLogin ? 'Admin Connexion' : 'Connexion',
        hideAbout: true,
        pageClass: 'auth-page',
        compactHeader: true,
        error: options.error || null,
        success: options.success || null,
        body: options.body || {},
        csrfToken: req.csrfToken(),
        autoBlocked: options.autoBlocked
    };
    return res.render(view, payload);
}

exports.getRegister = (req, res) => {
    res.render('auth/register', { 
        title: 'Inscription',
        error: null,
        body: {},
        ref: req.query.ref || '',
        csrfToken: req.csrfToken()
    });
};

exports.postRegister = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.render('auth/register', {
            title: 'Inscription',
            error: errors.array()[0].msg,
            body: req.body,
            ref: req.body.invitation_code || '',
            csrfToken: req.csrfToken()
        });
    }

    const { password, full_name, invitation_code } = req.body;
    const normalizedPhone = normalizePhone(req.body.phone);

    try {
        let existing = null;
        for (const candidate of phoneCandidates(normalizedPhone)) {
            existing = await User.findByPhone(candidate);
            if (existing) break;
        }
        if (existing || !normalizedPhone) {
            return res.render('auth/register', {
                title: 'Inscription',
                error: existing ? 'Ce numero est deja inscrit' : 'Numero invalide',
                body: req.body,
                ref: invitation_code || '',
                csrfToken: req.csrfToken()
            });
        }

        let referrer = null;
        if (invitation_code) {
            const referrerUser = await User.findByReferralCode(invitation_code);
            if (referrerUser) {
                referrer = referrerUser.phone;
            } else {
                return res.render('auth/register', {
                    title: 'Inscription',
                    error: 'Code d\'invitation invalide',
                    body: req.body,
                    ref: invitation_code,
                    csrfToken: req.csrfToken()
                });
            }
        }

        await User.create({ phone: normalizedPhone, password, full_name, referred_by: referrer });

        if (referrer) {
            await Referral.create(referrer, normalizedPhone);
        }

        const user = await User.findByPhone(normalizedPhone);

        if (req.session && (req.session.user || req.session.admin)) {
            try {
                logRegistrationBlocked({
                    referrer: referrer || null,
                    newUserPhone: normalizedPhone,
                    currentSessionPhone: req.session.user && req.session.user.phone ? req.session.user.phone : null,
                    currentAdmin: req.session.admin && req.session.admin.username ? req.session.admin.username : null,
                    ip: req.ip,
                    userAgent: req.get('User-Agent') || null
                });
            } catch (e) {
                console.error('Logging failed:', e);
            }
            req.flash('success', 'Compte cree. Connectez-vous sur un autre appareil pour finaliser la connexion.');
            return res.redirect('/login?auto_login_blocked=1&registered=1&phone=' + encodeURIComponent(normalizedPhone));
        }

        return req.session.regenerate((err) => {
            if (err) {
                console.error('Session regeneration failed:', err);
                if (res.headersSent) return;
                return res.redirect('/login?registered=1&phone=' + encodeURIComponent(normalizedPhone));
            }

            req.session.user = { phone: user.phone, full_name: user.full_name, balance: Number(user.balance) || 0 };
            req.session.save((saveErr) => {
                if (saveErr) console.error('Session save after registration failed:', saveErr);
                if (res.headersSent) return;
                res.redirect('/user/dashboard');
            });
        });

    } catch (err) {
        console.error(err);
        if (res.headersSent) return;
        res.render('auth/register', {
            title: 'Inscription',
            error: 'Erreur lors de l\'inscription',
            body: req.body,
            ref: invitation_code || '',
            csrfToken: req.csrfToken()
        });
    }
};

exports.getLogin = (req, res) => {
    const inactive = req.query.inactive === '1';
    const registered = req.query.registered === '1' || req.query.registered === 'true';
    const prefillPhone = req.query.phone || '';
    const autoBlocked = req.query.auto_login_blocked === '1' || req.query.auto_login_blocked === 'true';
    if (isAdminLoginRoute(req)) {
        return renderLoginView(req, res, {
            body: { username: req.query.username || '' },
            error: inactive ? 'Votre compte a ete desactive' : null,
            success: registered && !autoBlocked ? 'Inscription reussie. Connectez-vous pour commencer.' : null,
            autoBlocked
        });
    }
    return renderLoginView(req, res, {
        error: inactive ? 'Votre compte a ete desactive' : null,
        success: registered && !autoBlocked ? 'Inscription reussie. Connectez-vous pour commencer.' : null,
        autoBlocked,
        body: { phone: prefillPhone }
    });
};

exports.getAdminLogin = (req, res) => {
    res.render('admin/login', {
        title: 'Admin Connexion',
        error: null,
        body: {},
        csrfToken: req.csrfToken()
    });
};

exports.postLogin = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return renderLoginView(req, res, {
            error: errors.array()[0].msg,
            body: req.body
        });
    }

    const { phone, username, password } = req.body;
    const submittedValue = String(phone || username || '').trim();
    const identifier = submittedValue;
    const normalizedPhone = normalizePhone(submittedValue);

    try {
        const admin = await Admin.findByUsername(identifier);
        if (admin) {
            const valid = await Admin.verifyPassword(admin, password);
            if (valid) {
                await Admin.updateLastLogin(admin.id);
                return req.session.regenerate((err) => {
                    if (err) {
                        console.error('Erreur regenerate session admin:', err);
                        return renderLoginView(req, res, {
                            error: 'Erreur de session',
                            body: req.body
                        });
                    }
                    req.session.admin = { id: admin.id, username: admin.username };
                    delete req.session.user;
                    return req.session.save((saveErr) => {
                        if (saveErr) {
                            console.error('Erreur save session admin:', saveErr);
                            return renderLoginView(req, res, {
                                error: 'Erreur de session',
                                body: req.body
                            });
                        }
                        res.redirect('/admin/dashboard');
                    });
                });
            }
        }

        let user = null;
        for (const candidate of phoneCandidates(normalizedPhone || identifier)) {
            user = await User.findByPhone(candidate);
            if (user) break;
        }
        if (!user) {
            return renderLoginView(req, res, {
                error: 'Telephone ou mot de passe incorrect',
                body: req.body
            });
        }

        if (Number(user.is_active) === 0) {
            return renderLoginView(req, res, {
                error: 'Compte desactive. Contactez le support.',
                body: req.body
            });
        }

        const match = await bcrypt.compare(password, user.password);
        if (!match) {
            return renderLoginView(req, res, {
                error: 'Telephone ou mot de passe incorrect',
                body: req.body
            });
        }

        return req.session.regenerate((err) => {
            if (err) {
                console.error('Erreur regenerate session utilisateur:', err);
                return renderLoginView(req, res, {
                    error: 'Erreur de session',
                    body: req.body
                });
            }
            req.session.user = { 
                phone: user.phone, 
                full_name: user.full_name, 
                balance: Number(user.balance) || 0 
            };
            delete req.session.admin;
            return req.session.save((saveErr) => {
                if (saveErr) {
                    console.error('Erreur save session utilisateur:', saveErr);
                    return renderLoginView(req, res, {
                        error: 'Erreur de session',
                        body: req.body
                    });
                }
                res.redirect('/user/dashboard');
            });
        });

    } catch (err) {
        console.error('[ERROR] Erreur connexion:', err);
        renderLoginView(req, res, {
            error: 'Erreur de connexion',
            body: req.body
        });
    }
};

exports.logout = (req, res) => {
    req.session.destroy(() => {
        res.redirect('/login');
    });
};
