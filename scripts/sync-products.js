require('dotenv').config();
const mysql = require('mysql2/promise');

const CATALOG = [
    {
        name: 'Charm Pandora 1500F',
        price: 1500,
        daily_rate: 300,
        image_url: '/images/produit1.jpg',
        description: 'Charm en argent sterling 925, finition polie et gravure Pandora. Ideal pour debuter une collection personnalisable avec un rendement journalier accessible.'
    },
    {
        name: 'Bracelet Pandora 5000F',
        price: 5000,
        daily_rate: 1000,
        image_url: '/images/produit2.jpg',
        description: 'Bracelet mesh signature Pandora, elegante maille souple et fermoir securise. Un classique intemporel pour porter vos charms favoris.'
    },
    {
        name: 'Bague Pandora 10000F',
        price: 10000,
        daily_rate: 2000,
        image_url: '/images/produit3.jpg',
        description: 'Bague Pandora en argent avec details raffines et finitions brillantes. Piece centrale pour une allure chic au quotidien.'
    },
    {
        name: 'Collier Pandora 25000F',
        price: 25000,
        daily_rate: 5500,
        image_url: '/images/produit4.jpg',
        description: 'Collier Pandora a pendentif delicat, chaine ajustable et design epure. Parfait pour sublimer un style feminin et moderne.'
    },
    {
        name: 'Boucles Pandora 50000F',
        price: 50000,
        daily_rate: 12000,
        image_url: '/images/produit5.jpg',
        description: 'Boucles d oreilles Pandora au design lumineux, finitions premium et confort de port prolonge. Un choix populaire pour les collectionneuses.'
    },
    {
        name: 'Pendentif Pandora 100000F',
        price: 100000,
        daily_rate: 25000,
        image_url: '/images/produit6.jpg',
        description: 'Pendentif Pandora haut de gamme, symboles inspirants et artisanat soigne. Une piece statement pour une collection d exception.'
    },
    {
        name: 'Collection Pandora 200000F',
        price: 200000,
        daily_rate: 55000,
        image_url: '/images/produit7.jpg',
        description: 'Ensemble collection Pandora reunissant plusieurs pieces harmonieuses. Pensé pour les investisseurs qui visent un rendement eleve sur 90 jours.'
    },
    {
        name: 'Collection Prestige Pandora 500000F',
        price: 500000,
        daily_rate: 145000,
        image_url: '/images/produit8.jpg',
        description: 'Collection Prestige Pandora, notre niveau le plus exclusif. Bijoux premium, finitions exceptionnelles et performance maximale sur la duree.'
    }
];

async function ensureDescriptionColumn(conn) {
    const [cols] = await conn.query('DESCRIBE products');
    const names = cols.map((c) => c.Field);
    if (!names.includes('description')) {
        await conn.query('ALTER TABLE products ADD COLUMN description TEXT NULL AFTER image_url');
        console.log('Colonne description ajoutee.');
    }
}

async function syncProducts() {
    const conn = await mysql.createConnection({
        host: process.env.DB_HOST || process.env.MYSQLHOST,
        port: Number(process.env.DB_PORT || process.env.MYSQLPORT || 3306),
        user: process.env.DB_USER || process.env.MYSQLUSER,
        password: process.env.DB_PASSWORD || process.env.MYSQLPASSWORD,
        database: process.env.DB_NAME || process.env.MYSQLDATABASE
    });

    await ensureDescriptionColumn(conn);

    await conn.query(
        `UPDATE products
         SET is_active = 0
         WHERE LOWER(name) LIKE '%kit solaire%'`
    );

    for (const item of CATALOG) {
        const [existing] = await conn.query('SELECT id FROM products WHERE name = ?', [item.name]);
        if (existing.length > 0) {
            await conn.query(
                `UPDATE products
                 SET price = ?, daily_rate = ?, image_url = ?, description = ?, duration_days = 90, is_active = 1
                 WHERE id = ?`,
                [item.price, item.daily_rate, item.image_url, item.description, existing[0].id]
            );
        } else {
            await conn.query(
                `INSERT INTO products (name, price, daily_rate, duration_days, image_url, description, is_active)
                 VALUES (?, ?, ?, 90, ?, ?, 1)`,
                [item.name, item.price, item.daily_rate, item.image_url, item.description]
            );
        }
    }

    const [rows] = await conn.query(
        'SELECT id, name, price, daily_rate, image_url FROM products WHERE is_active = 1 ORDER BY price'
    );
    console.log(`${rows.length} produits synchronises.`);
    rows.forEach((r) => console.log(` - ${r.id}. ${r.name} -> ${r.image_url}`));

    await conn.end();
}

module.exports = { syncProducts, CATALOG };

if (require.main === module) {
    syncProducts().catch((err) => {
        console.error('Erreur sync produits:', err.message);
        process.exit(1);
    });
}
