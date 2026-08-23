const crypto = require('crypto');
const { createSession, applyCors } = require('./_store');

module.exports = async (req, res) => {
  applyCors(res, 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!process.env.ADMIN_PIN || !process.env.SESSION_SECRET) return res.status(503).json({ error: 'Admin authentication is not configured' });
  const { pin } = req.body || {};
  const expected = Buffer.from(process.env.ADMIN_PIN);
  const received = Buffer.from(String(pin || ''));
  if (received.length !== expected.length || !crypto.timingSafeEqual(received, expected)) return res.status(401).json({ success: false, error: 'Invalid security PIN' });
  return res.status(200).json({ success: true, token: createSession(), expiresIn: 86400 });
};
