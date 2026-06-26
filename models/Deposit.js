const pool = require('../config/database');

class Deposit {
    static async create(userPhone, amount, method, paymentPhone, paymentTarget) {
        const [result] = await pool.query(
            `INSERT INTO deposits (user_phone, amount, method, payment_phone, payment_target, status)
             VALUES (?, ?, ?, ?, ?, 'en_attente')`,
            [userPhone, amount, method, paymentPhone, paymentTarget]
        );
        return result;
    }
}

module.exports = Deposit;
