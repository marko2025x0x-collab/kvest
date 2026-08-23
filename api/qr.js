// Vercel Serverless Function: QR Resolution & Management API
const crypto = require('crypto');

// In-memory / KV store for serverless persistence fallback
let qrStore = [
  {
    id: 'qr_level_05_phys',
    token: '7f9c4b2a8e1d3f509c7a2b4e6d8f01a3',
    destination: '/echo/83',
    status: 'ACTIVE',
    description: 'Level 05 Physical QR (Kitchen/Clock)',
    usedByPuzzle: 'Time Puzzle',
    generationVersion: 1,
    history: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'qr_level_06_phys',
    token: '3c8e1a5f9b2d704e6a8f1c3d5b7e902a',
    destination: '/trace/29',
    status: 'ACTIVE',
    description: 'Level 06 Physical QR (Person Clue)',
    usedByPuzzle: 'Social Puzzle',
    generationVersion: 1,
    history: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;
  const token = url.searchParams.get('token') || (pathname.split('/qr/')[1] || '').split('?')[0];

  // 1. GET /qr/:token -> Server-side Resolution
  if (req.method === 'GET' && token && !url.searchParams.has('api')) {
    const item = qrStore.find(q => q.token === token);

    if (!item) {
      // Inactive or not found error page
      return res.status(404).send(renderErrorPage('Цей слід зник.', 'Такого шляху не існує.'));
    }

    if (item.status !== 'ACTIVE') {
      return res.status(410).send(renderErrorPage('Цей слід уже згас.', 'Цей QR-код більше не активний.'));
    }

    // Active -> Redirect to destination
    return res.redirect(302, item.destination || '/');
  }

  // 2. Admin API: GET /api/qr -> List all QR codes
  if (req.method === 'GET') {
    return res.status(200).json({ success: true, qrs: qrStore });
  }

  // 3. Admin API: POST /api/qr -> Create or Regenerate
  if (req.method === 'POST') {
    const body = req.body || {};
    const action = body.action || 'create';

    if (action === 'regenerate') {
      const qrId = body.id;
      const index = qrStore.findIndex(q => q.id === qrId);

      if (index === -1) {
        return res.status(404).json({ success: false, error: 'QR not found' });
      }

      const oldQr = qrStore[index];
      const oldToken = oldQr.token;
      const newToken = crypto.randomBytes(16).toString('hex');
      const newVersion = (oldQr.generationVersion || 1) + 1;

      // Add to history
      const historyEntry = {
        version: oldQr.generationVersion || 1,
        token: oldToken,
        status: 'INACTIVE',
        deactivatedAt: new Date().toISOString()
      };

      qrStore[index] = {
        ...oldQr,
        token: newToken,
        status: 'ACTIVE',
        generationVersion: newVersion,
        history: [...(oldQr.history || []), historyEntry],
        updatedAt: new Date().toISOString()
      };

      return res.status(200).json({ success: true, qr: qrStore[index], oldTokenDeactivated: oldToken });
    }

    if (action === 'toggle_status') {
      const qrId = body.id;
      const index = qrStore.findIndex(q => q.id === qrId);
      if (index !== -1) {
        qrStore[index].status = qrStore[index].status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
        qrStore[index].updatedAt = new Date().toISOString();
        return res.status(200).json({ success: true, qr: qrStore[index] });
      }
    }

    if (action === 'create') {
      const newQr = {
        id: 'qr_' + Date.now(),
        token: crypto.randomBytes(16).toString('hex'),
        destination: body.destination || '/trace/29',
        status: 'ACTIVE',
        description: body.description || 'Dynamic Clue QR',
        usedByPuzzle: body.usedByPuzzle || 'Custom',
        generationVersion: 1,
        history: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      qrStore.push(newQr);
      return res.status(201).json({ success: true, qr: newQr });
    }
  }

  // 4. DELETE /api/qr
  if (req.method === 'DELETE') {
    const qrId = req.body && req.body.id;
    qrStore = qrStore.filter(q => q.id !== qrId);
    return res.status(200).json({ success: true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
};

function renderErrorPage(title, subtitle) {
  return `<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>...</title>
  <style>
    body { background: #050505; color: #ededeb; font-family: Georgia, serif; min-height: 100vh; display: flex; align-items: center; justify-content: center; text-align: center; margin: 0; padding: 2rem; }
    p { margin: 0 0 0.8rem; }
    .title { font-size: 1.5rem; color: #fff; }
    .sub { color: #888880; font-size: 1rem; }
  </style>
</head>
<body>
  <div>
    <p class="title">${title}</p>
    <p class="sub">${subtitle}</p>
  </div>
</body>
</html>`;
}
