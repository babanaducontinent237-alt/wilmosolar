const pool = require('../config/database');

function mapProduct(row) {
    if (!row) return row;
    return {
        ...row,
        daily_earnings: Number(row.daily_earnings ?? row.daily_rate ?? 0),
        price: Number(row.price ?? 0),
        duration_days: Number(row.duration_days ?? 90)
    };
}

class Product {
    static async findAllActive() {
        const [rows] = await pool.query('SELECT * FROM products WHERE is_active = 1 ORDER BY price');
        return rows.map(mapProduct);
    }

    static async findById(id) {
        const [rows] = await pool.query('SELECT * FROM products WHERE id = ? AND is_active = 1', [id]);
        return mapProduct(rows[0]);
    }
}

module.exports = Product;
