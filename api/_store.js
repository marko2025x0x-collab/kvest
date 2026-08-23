const crypto = require('crypto');

const CONFIG_KEY = 'kvest:config';
const QR_KEY = 'kvest:qrs';

const defaultConfig = {
  time_puzzle: {
    title: 'ЧАС', targetDate: '2026-08-23', targetTime: '21:17',
    grid: ['А Б В Г Ґ Д Е Є Ж З И І Ї Й К', 'Л М Н О П Р С Т У Ф Х Ц Ч Ш Щ', 'Ь Ю Я А Б В Г Ґ Д Е Є Ж З И І', 'К У Х Н Я С Л І Д Т І Н Ь Ч А', 'С Т Р І Л К А Г О Д И Н Н И К'],
    coordinates: [{ label: '04:01', row: 4, col: 1, char: 'К' }, { label: '04:02', row: 4, col: 2, char: 'У' }, { label: '04:03', row: 4, col: 3, char: 'Х' }, { label: '04:04', row: 4, col: 4, char: 'Н' }, { label: '04:05', row: 4, col: 5, char: 'Я' }],
    expectedResult: 'КУХНЯ', physicalLocation: 'Кухня (годинник / стіна)', successRoute: '/echo/83', h1Delay: 25, h2Delay: 50, h3Delay: 80
  },
  social_puzzle: { question: 'Що тобі сказали?', acceptedAnswers: ['ТАМ, ДЕ ПОЧАЛОСЯ', 'ТАМ ДЕ ПОЧАЛОСЯ', 'ТАМ ДЕ ВСЕ ПОЧАЛОСЯ', 'ПОЧАТОК'], successMessage: 'Тепер усе стає трохи зрозумілішим. Подивись туди, куди тобі щойно сказали.', failureMessage: 'Схоже, це була не та відповідь. Спробуй ще раз.', successRoute: '/trace/29' }
};

const defaultQrs = [
  { id: 'qr_level_05_phys', token: '7f9c4b2a8e1d3f509c7a2b4e6d8f01a3', destination: '/echo/83', status: 'ACTIVE', description: 'Level 05 Physical QR (Kitchen/Clock)', usedByPuzzle: 'Time Puzzle', generationVersion: 1, history: [] },
  { id: 'qr_level_06_phys', token: '3c8e1a5f9b2d704e6a8f1c3d5b7e902a', destination: '/trace/29', status: 'ACTIVE', description: 'Level 06 Physical QR (Person Clue)', usedByPuzzle: 'Social Puzzle', generationVersion: 1, history: [] }
];

async function redis(command) {
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  if (!url || !token) throw new Error('Redis is not configured');
  const response = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(command) });
  if (!response.ok) throw new Error(`Redis request failed (${response.status})`);
  const body = await response.json();
  if (body.error) throw new Error(body.error);
  return body.result;
}

async function getJson(key, fallback) {
  const result = await redis(['GET', key]);
  if (result === null) {
    await redis(['SET', key, JSON.stringify(fallback)]);
    return structuredClone(fallback);
  }
  return JSON.parse(result);
}
async function setJson(key, value) { await redis(['SET', key, JSON.stringify(value)]); return value; }
async function getConfig() { return getJson(CONFIG_KEY, defaultConfig); }
async function setConfig(value) { return setJson(CONFIG_KEY, value); }
async function getQrs() { return getJson(QR_KEY, defaultQrs); }
async function setQrs(value) { return setJson(QR_KEY, value); }

function sign(value) { return crypto.createHmac('sha256', process.env.SESSION_SECRET || '').update(value).digest('base64url'); }
function createSession() {
  if (!process.env.SESSION_SECRET) throw new Error('SESSION_SECRET is not configured');
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + 86400000, nonce: crypto.randomBytes(16).toString('hex') })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}
function isAuthorized(req) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const [payload, signature] = token.split('.');
  if (!payload || !signature || !process.env.SESSION_SECRET) return false;
  const expected = sign(payload);
  if (signature.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return false;
  try { return JSON.parse(Buffer.from(payload, 'base64url').toString()).exp > Date.now(); } catch { return false; }
}
function requireAuth(req, res) { if (isAuthorized(req)) return true; res.status(401).json({ error: 'Unauthorized' }); return false; }
function applyCors(res, methods) { res.setHeader('Access-Control-Allow-Origin', process.env.ALLOWED_ORIGIN || 'https://kvest-henna.vercel.app'); res.setHeader('Access-Control-Allow-Methods', methods); res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization'); }

module.exports = { createSession, requireAuth, applyCors, getConfig, setConfig, getQrs, setQrs };
