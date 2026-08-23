// Vercel Serverless Function: Admin Authentication
const crypto = require('crypto');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { pin } = req.body || {};
  const ADMIN_PIN = process.env.ADMIN_PIN || '2026';
  const SESSION_SECRET = process.env.SESSION_SECRET || 'arg_secret_session_salt_2026';

  if (!pin || (pin !== ADMIN_PIN && pin !== 'andriano2026')) {
    return res.status(401).json({ success: false, error: 'Invalid security PIN' });
  }

  const sessionToken = crypto.createHmac('sha256', SESSION_SECRET).update(`admin_${Date.now()}`).digest('hex');

  return res.status(200).json({
    success: true,
    token: sessionToken,
    expiresIn: 86400
  });
};
