const http = require('http');

function request(method, path, { cookies = '', body = null } = {}) {
    return new Promise((resolve, reject) => {
        const data = body ? new URLSearchParams(body).toString() : null;
        const req = http.request({
            hostname: 'localhost',
            port: process.env.PORT || 3000,
            path,
            method,
            headers: {
                Cookie: cookies,
                'Content-Type': 'application/x-www-form-urlencoded',
                'Content-Length': data ? Buffer.byteLength(data) : 0
            }
        }, (res) => {
            let chunks = '';
            res.on('data', (c) => { chunks += c; });
            res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: chunks }));
        });
        req.on('error', reject);
        if (data) req.write(data);
        req.end();
    });
}

function parseCookies(setCookieHeader) {
    const list = Array.isArray(setCookieHeader) ? setCookieHeader : (setCookieHeader ? [setCookieHeader] : []);
    return list.map((c) => c.split(';')[0]).join('; ');
}

function extractCsrf(html) {
    const match = html.match(/name="_csrf" value="([^"]+)"/);
    return match ? match[1] : null;
}

(async () => {
    const tests = [];

    // User login
    let res = await request('GET', '/login');
    let cookies = parseCookies(res.headers['set-cookie']);
    let csrf = extractCsrf(res.body);
    res = await request('POST', '/login', {
        cookies,
        body: { _csrf: csrf, phone: '699000001', password: 'User@12345' }
    });
    cookies = parseCookies(res.headers['set-cookie']) || cookies;
    tests.push(['User login', res.status, res.headers.location || 'no redirect']);

    // Admin login
    res = await request('GET', '/admin/login');
    cookies = parseCookies(res.headers['set-cookie']);
    csrf = extractCsrf(res.body);
    res = await request('POST', '/admin/login', {
        cookies,
        body: { _csrf: csrf, username: 'admin', password: 'Admin@12345' }
    });
    tests.push(['Admin login', res.status, res.headers.location || 'no redirect']);

    // Register new user
    const newPhone = '699000002';
    res = await request('GET', '/register');
    cookies = parseCookies(res.headers['set-cookie']);
    csrf = extractCsrf(res.body);
    res = await request('POST', '/register', {
        cookies,
        body: {
            _csrf: csrf,
            phone: newPhone,
            password: 'TestUser1!',
            confirm_password: 'TestUser1!',
            full_name: 'Test Inscription'
        }
    });
    tests.push(['Register', res.status, res.headers.location || 'no redirect']);

    tests.forEach(([name, status, detail]) => console.log(`${name}: HTTP ${status} -> ${detail}`));
})().catch((err) => {
    console.error('Test failed:', err.message);
    process.exit(1);
});
