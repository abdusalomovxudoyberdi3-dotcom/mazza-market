const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const COMMENTS_FILE = path.join(DATA_DIR, 'comments.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
const CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '30874181749-lbdbpvdogme4n0dr8blua2u8tbnaa3vv.apps.googleusercontent.com';
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'abdusalomovxudoyberdi3@gmail.com').toLowerCase();
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;
const sessions = new Map();
let googleKeys = [];
let googleKeysExpireAt = 0;
let googleKeysLastForcedRefreshAt = 0;

fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, '[]', 'utf8');
if (!fs.existsSync(COMMENTS_FILE)) fs.writeFileSync(COMMENTS_FILE, '[]', 'utf8');
if (!fs.existsSync(ORDERS_FILE)) fs.writeFileSync(ORDERS_FILE, '[]', 'utf8');

function sendJson(res, status, payload, headers) {
    res.writeHead(status, Object.assign({
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff'
    }, headers || {}));
    res.end(JSON.stringify(payload));
}

function sendFile(res, filename, contentType) {
    res.writeHead(200, {
        'Content-Type': contentType,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin'
    });
    fs.createReadStream(path.join(ROOT, filename)).pipe(res);
}

function readUsers() {
    return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
}

function readDataFile(filename) {
    let data = JSON.parse(fs.readFileSync(filename, 'utf8'));
    return Array.isArray(data) ? data : [];
}

function saveDataFile(filename, data) {
    const temporaryFile = filename + '.tmp';
    fs.writeFileSync(temporaryFile, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(temporaryFile, filename);
}

function nextRecordId(items) {
    return items.reduce((highest, item) => Math.max(highest, Number(item.id) || 0), 0) + 1;
}

function getCurrentUser(req) {
    const currentSession = getSession(req);
    if (!currentSession) return null;
    const user = readUsers().find(item => item.sub === currentSession.session.userSub);
    if (!user) return null;
    return Object.assign({}, user, { isAdmin: user.email.toLowerCase() === ADMIN_EMAIL });
}

function requireAdmin(req) {
    const user = getCurrentUser(req);
    if (!user) throw Object.assign(new Error('Tizimga kiring.'), { status: 401 });
    if (!user.isAdmin) throw Object.assign(new Error('Bu amal faqat administrator uchun ruxsat etilgan.'), { status: 403 });
    return user;
}

function saveUsers(users) {
    const temporaryFile = USERS_FILE + '.tmp';
    fs.writeFileSync(temporaryFile, JSON.stringify(users, null, 2), 'utf8');
    fs.renameSync(temporaryFile, USERS_FILE);
}

function readRequestJson(req) {
    return new Promise((resolve, reject) => {
        let body = '';
        let tooLarge = false;
        req.on('data', chunk => {
            if (tooLarge) return;
            if (Buffer.byteLength(body) + chunk.length > 20000) {
                tooLarge = true;
                body = '';
                reject(Object.assign(new Error('So‘rov hajmi juda katta.'), { status: 413 }));
                return;
            }
            body += chunk;
        });
        req.on('end', () => {
            if (tooLarge) return;
            try {
                resolve(JSON.parse(body || '{}'));
            } catch {
                reject(Object.assign(new Error('Noto‘g‘ri JSON so‘rovi.'), { status: 400 }));
            }
        });
        req.on('error', reject);
    });
}

function requireSameOrigin(req) {
    const origin = req.headers.origin;
    const host = req.headers.host;
    const forwardedProtocol = req.headers['x-forwarded-proto'];
    const protocol = forwardedProtocol
        ? String(forwardedProtocol).split(',')[0].trim()
        : (req.socket.encrypted ? 'https' : 'http');
    let originUrl;
    try {
        originUrl = new URL(origin);
    } catch {
        throw Object.assign(new Error('So‘rov manbasi ruxsat etilmagan.'), { status: 403 });
    }
    if (!host || originUrl.origin !== protocol + '://' + host) {
        throw Object.assign(new Error('So‘rov manbasi ruxsat etilmagan.'), { status: 403 });
    }
}

function getCookie(req, name) {
    const cookies = (req.headers.cookie || '').split(';');
    for (const cookie of cookies) {
        const separator = cookie.indexOf('=');
        if (separator < 0) continue;
        if (cookie.slice(0, separator).trim() === name) {
            try {
                return decodeURIComponent(cookie.slice(separator + 1).trim());
            } catch {
                return '';
            }
        }
    }
    return '';
}

function getSession(req) {
    const token = getCookie(req, 'mazza_session');
    const session = sessions.get(token);
    if (!session) return null;
    if (session.expiresAt <= Date.now()) {
        sessions.delete(token);
        return null;
    }
    return { token, session };
}

function setSession(res, user, req) {
    for (const [token, session] of sessions) {
        if (session.expiresAt <= Date.now()) sessions.delete(token);
    }
    const token = crypto.randomBytes(32).toString('base64url');
    sessions.set(token, { userSub: user.sub, expiresAt: Date.now() + SESSION_TTL_SECONDS * 1000 });
    const secure = req.socket.encrypted || req.headers['x-forwarded-proto'] === 'https';
    res.setHeader('Set-Cookie', 'mazza_session=' + token + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' +
        SESSION_TTL_SECONDS + (secure ? '; Secure' : ''));
}

function clearSession(res, req) {
    const secure = req.socket.encrypted || req.headers['x-forwarded-proto'] === 'https';
    res.setHeader('Set-Cookie', 'mazza_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0' +
        (secure ? '; Secure' : ''));
}

async function fetchGoogleKeys(forceRefresh) {
    if (!forceRefresh && googleKeys.length && Date.now() < googleKeysExpireAt) return googleKeys;
    if (forceRefresh && googleKeys.length && Date.now() - googleKeysLastForcedRefreshAt < 30000) return googleKeys;
    const response = await fetch('https://www.googleapis.com/oauth2/v3/certs', {
        signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) throw new Error('Google kalitlarini olishda xatolik: ' + response.status);
    const data = await response.json();
    const cacheControl = response.headers.get('cache-control') || '';
    const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
    const maxAgeSeconds = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
    googleKeys = data.keys || [];
    googleKeysExpireAt = Date.now() + maxAgeSeconds * 1000;
    if (forceRefresh) googleKeysLastForcedRefreshAt = Date.now();
    return googleKeys;
}

function decodeJwtPart(part) {
    return JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));
}

async function verifyGoogleCredential(credential) {
    if (typeof credential !== 'string') throw Object.assign(new Error('Google tasdiqlash ma’lumoti yo‘q.'), { status: 400 });
    const parts = credential.split('.');
    if (parts.length !== 3) throw Object.assign(new Error('Google tasdiqlash ma’lumoti noto‘g‘ri.'), { status: 401 });

    let header;
    let claims;
    try {
        header = decodeJwtPart(parts[0]);
        claims = decodeJwtPart(parts[1]);
    } catch {
        throw Object.assign(new Error('Google tasdiqlash ma’lumoti noto‘g‘ri.'), { status: 401 });
    }
    if (!header || typeof header !== 'object' || Array.isArray(header) ||
        !claims || typeof claims !== 'object' || Array.isArray(claims) ||
        header.alg !== 'RS256' || typeof header.kid !== 'string') {
        throw Object.assign(new Error('Google token imzosi yaroqsiz.'), { status: 401 });
    }

    let keys = await fetchGoogleKeys(false);
    let jwk = keys.find(key => key.kid === header.kid);
    if (!jwk) {
        keys = await fetchGoogleKeys(true);
        jwk = keys.find(key => key.kid === header.kid);
    }
    if (!jwk) throw Object.assign(new Error('Google token kaliti topilmadi.'), { status: 401 });

    const publicKey = crypto.createPublicKey({ key: jwk, format: 'jwk' });
    const signedContent = parts[0] + '.' + parts[1];
    const signatureIsValid = crypto.verify(
        'RSA-SHA256',
        Buffer.from(signedContent),
        publicKey,
        Buffer.from(parts[2], 'base64url')
    );
    const now = Math.floor(Date.now() / 1000);
    const audienceMatches = claims.aud === CLIENT_ID ||
        (Array.isArray(claims.aud) && claims.aud.includes(CLIENT_ID) && claims.azp === CLIENT_ID);
    const issuerIsValid = claims.iss === 'accounts.google.com' ||
        claims.iss === 'https://accounts.google.com';

    if (!signatureIsValid || !audienceMatches || !issuerIsValid ||
        typeof claims.sub !== 'string' || typeof claims.email !== 'string' ||
        claims.email_verified !== true || !Number.isFinite(claims.exp) || claims.exp <= now ||
        !Number.isFinite(claims.iat) || claims.iat > now + 60) {
        throw Object.assign(new Error('Google hisobini tasdiqlash muvaffaqiyatsiz. Client ID va sayt domenini tekshiring.'), { status: 401 });
    }
    return {
        sub: claims.sub,
        email: claims.email.toLowerCase(),
        name: typeof claims.name === 'string' && claims.name.trim() ? claims.name.trim() : claims.email
    };
}

function setSecurityHeaders(res) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options', 'DENY');
}

async function handleAuth(req, res, mode) {
    requireSameOrigin(req);
    const body = await readRequestJson(req);
    const identity = await verifyGoogleCredential(body.credential);
    const users = readUsers();
    const existing = users.find(user => user.sub === identity.sub || user.email === identity.email);

    if (mode === 'register' && existing) {
        return sendJson(res, 409, { error: 'Bu Google hisobi oldin ro‘yxatdan o‘tgan. “Kirish” tugmasini tanlang.' });
    }
    if (mode === 'login' && !existing) {
        return sendJson(res, 404, { error: 'Bu Google hisobi ro‘yxatdan o‘tmagan. Avval ro‘yxatdan o‘ting.' });
    }

    const user = existing || {
        sub: identity.sub,
        email: identity.email,
        name: identity.name,
        createdAt: new Date().toISOString()
    };
    if (!existing) {
        users.push(user);
        saveUsers(users);
    }
    setSession(res, user, req);
    return sendJson(res, 200, { ok: true });
}

async function route(req, res) {
    setSecurityHeaders(res);
    const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
    const pathname = url.pathname;
    const currentSession = getSession(req);

    if (req.method === 'GET' && pathname === '/') {
        if (currentSession) {
            res.writeHead(302, { Location: '/app', 'Cache-Control': 'no-store' });
            res.end();
            return;
        }
        return sendFile(res, 'auth.html', 'text/html; charset=utf-8');
    }
    if (req.method === 'GET' && pathname === '/auth-config.js') {
        res.writeHead(200, {
            'Content-Type': 'application/javascript; charset=utf-8',
            'Cache-Control': 'no-store',
            'X-Content-Type-Options': 'nosniff'
        });
        res.end('window.MAZZA_GOOGLE_CLIENT_ID = ' + JSON.stringify(CLIENT_ID) + ';');
        return;
    }
    const publicFiles = {
        '/auth.js': ['auth.js', 'application/javascript; charset=utf-8'],
        '/style.css': ['style.css', 'text/css; charset=utf-8'],
        '/script.js': ['script.js', 'application/javascript; charset=utf-8'],
        '/snow.js': ['snow.js', 'application/javascript; charset=utf-8'],
        '/season.js': ['season.js', 'application/javascript; charset=utf-8'],
        '/image_c775f09a.jpg': ['image_c775f09a.jpg', 'image/jpeg'],
        '/rasim1.jpg': ['rasim1.jpg', 'image/jpeg'],
        '/rasim2.jpg': ['rasim2.jpg', 'image/jpeg'],
        '/rasim3.jpg': ['rasim3.jpg', 'image/jpeg']
    };
    if (req.method === 'GET' && publicFiles[pathname]) {
        return sendFile(res, publicFiles[pathname][0], publicFiles[pathname][1]);
    }
    if (req.method === 'GET' && pathname === '/app') {
        if (!currentSession) {
            res.writeHead(302, { Location: '/', 'Cache-Control': 'no-store' });
            res.end();
            return;
        }
        return sendFile(res, 'index.html', 'text/html; charset=utf-8');
    }
    if (req.method === 'POST' && pathname === '/api/register') return handleAuth(req, res, 'register');
    if (req.method === 'POST' && pathname === '/api/login') return handleAuth(req, res, 'login');
    if (req.method === 'GET' && pathname === '/api/me') {
        if (!currentSession) return sendJson(res, 401, { error: 'Tizimga kiring.' });
        const user = readUsers().find(item => item.sub === currentSession.session.userSub);
        if (!user) {
            sessions.delete(currentSession.token);
            clearSession(res, req);
            return sendJson(res, 401, { error: 'Foydalanuvchi topilmadi.' });
        }
        return sendJson(res, 200, {
            name: user.name,
            email: user.email,
            isAdmin: user.email.toLowerCase() === ADMIN_EMAIL
        });
    }
    if (req.method === 'GET' && pathname === '/api/comments') {
        if (!getCurrentUser(req)) return sendJson(res, 401, { error: 'Tizimga kiring.' });
        return sendJson(res, 200, readDataFile(COMMENTS_FILE));
    }
    if (req.method === 'POST' && pathname === '/api/comments') {
        requireSameOrigin(req);
        const user = getCurrentUser(req);
        if (!user) return sendJson(res, 401, { error: 'Tizimga kiring.' });
        const body = await readRequestJson(req);
        const ism = typeof body.ism === 'string' ? body.ism.trim().slice(0, 100) : '';
        const matn = typeof body.matn === 'string' ? body.matn.trim().slice(0, 2000) : '';
        if (!ism || !matn) return sendJson(res, 400, { error: 'Ism va izoh bo‘sh bo‘lmasligi kerak.' });
        const comments = readDataFile(COMMENTS_FILE);
        comments.unshift({
            id: nextRecordId(comments),
            ism,
            matn,
            email: user.email,
            vaqt: new Date().toLocaleString('uz-UZ')
        });
        saveDataFile(COMMENTS_FILE, comments);
        return sendJson(res, 201, { ok: true });
    }
    if (req.method === 'POST' && pathname === '/api/orders') {
        requireSameOrigin(req);
        const user = getCurrentUser(req);
        if (!user) return sendJson(res, 401, { error: 'Tizimga kiring.' });
        const body = await readRequestJson(req);
        const ism = typeof body.ism === 'string' ? body.ism.trim().slice(0, 100) : '';
        const tel = typeof body.tel === 'string' ? body.tel.trim().slice(0, 30) : '';
        const xabar = typeof body.xabar === 'string' ? body.xabar.trim().slice(0, 2000) : '';
        if (!ism || !tel) return sendJson(res, 400, { error: 'Ism va telefon raqami bo‘sh bo‘lmasligi kerak.' });
        const orders = readDataFile(ORDERS_FILE);
        orders.unshift({
            id: nextRecordId(orders),
            ism,
            tel,
            xabar,
            email: user.email,
            vaqt: new Date().toLocaleString('uz-UZ')
        });
        saveDataFile(ORDERS_FILE, orders);
        return sendJson(res, 201, { ok: true });
    }
    if (req.method === 'GET' && pathname === '/api/admin/orders') {
        requireAdmin(req);
        return sendJson(res, 200, readDataFile(ORDERS_FILE));
    }
    if ((req.method === 'DELETE') && pathname.startsWith('/api/admin/comments/')) {
        requireSameOrigin(req);
        requireAdmin(req);
        const id = Number(pathname.slice('/api/admin/comments/'.length));
        if (!Number.isInteger(id)) return sendJson(res, 400, { error: 'Noto‘g‘ri izoh raqami.' });
        const comments = readDataFile(COMMENTS_FILE);
        const filtered = comments.filter(item => item.id !== id);
        if (filtered.length === comments.length) return sendJson(res, 404, { error: 'Izoh topilmadi.' });
        saveDataFile(COMMENTS_FILE, filtered);
        return sendJson(res, 200, { ok: true });
    }
    if ((req.method === 'DELETE') && pathname.startsWith('/api/admin/orders/')) {
        requireSameOrigin(req);
        requireAdmin(req);
        const id = Number(pathname.slice('/api/admin/orders/'.length));
        if (!Number.isInteger(id)) return sendJson(res, 400, { error: 'Noto‘g‘ri buyurtma raqami.' });
        const orders = readDataFile(ORDERS_FILE);
        const filtered = orders.filter(item => item.id !== id);
        if (filtered.length === orders.length) return sendJson(res, 404, { error: 'Buyurtma topilmadi.' });
        saveDataFile(ORDERS_FILE, filtered);
        return sendJson(res, 200, { ok: true });
    }
    if (req.method === 'POST' && pathname === '/api/logout') {
        requireSameOrigin(req);
        if (currentSession) sessions.delete(currentSession.token);
        clearSession(res, req);
        return sendJson(res, 200, { ok: true });
    }
    return sendJson(res, 404, { error: 'Sahifa topilmadi.' });
}

const server = http.createServer((req, res) => {
    route(req, res).catch(error => {
        console.error(error);
        if (!res.headersSent) sendJson(res, error.status || 500, {
            error: error.status ? error.message : 'Serverda xatolik yuz berdi.'
        });
        else res.destroy();
    });
});

const port = Number(process.env.PORT) || 3000;
server.listen(port, () => {
    console.log('Mazza Market serveri http://localhost:' + port + ' manzilida ishga tushdi.');
});
