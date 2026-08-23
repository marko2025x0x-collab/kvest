const crypto = require('crypto');
const { applyCors, getQrs, setQrs, requireAuth } = require('./_store');
module.exports = async (req, res) => {
  applyCors(res, 'GET, POST, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    const token = new URL(req.url, `https://${req.headers.host}`).searchParams.get('token');
    if (req.method === 'GET' && token) {
      const item = (await getQrs()).find((qr) => qr.token === token);
      if (!item) return res.status(404).send(renderErrorPage('Цей слід зник.', 'Такого шляху не існує.'));
      if (item.status !== 'ACTIVE') return res.status(410).send(renderErrorPage('Цей слід уже згас.', 'Цей QR-код більше не активний.'));
      return res.redirect(302, item.destination || '/article');
    }
    if (!requireAuth(req, res)) return;
    let qrs = await getQrs();
    if (req.method === 'GET') return res.status(200).json({ success: true, qrs });
    if (req.method === 'POST') {
      const body = req.body || {};
      if (body.action === 'regenerate') {
        const index = qrs.findIndex((qr) => qr.id === body.id);
        if (index < 0) return res.status(404).json({ success: false, error: 'QR not found' });
        const old = qrs[index];
        qrs[index] = { ...old, token: crypto.randomBytes(16).toString('hex'), status: 'ACTIVE', generationVersion: (old.generationVersion || 1) + 1, history: [...(old.history || []), { version: old.generationVersion || 1, token: old.token, status: 'INACTIVE', deactivatedAt: new Date().toISOString() }], updatedAt: new Date().toISOString() };
        await setQrs(qrs); return res.status(200).json({ success: true, qr: qrs[index] });
      }
      if (body.action === 'toggle_status') { const item = qrs.find((qr) => qr.id === body.id); if (!item) return res.status(404).json({ success: false, error: 'QR not found' }); item.status = item.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'; item.updatedAt = new Date().toISOString(); await setQrs(qrs); return res.status(200).json({ success: true, qr: item }); }
      if (body.action === 'create') { const now = new Date().toISOString(); const item = { id: `qr_${Date.now()}`, token: crypto.randomBytes(16).toString('hex'), destination: body.destination || '/trace/29', status: 'ACTIVE', description: body.description || 'Dynamic Clue QR', usedByPuzzle: body.usedByPuzzle || 'Custom', generationVersion: 1, history: [], createdAt: now, updatedAt: now }; qrs.push(item); await setQrs(qrs); return res.status(201).json({ success: true, qr: item }); }
      return res.status(400).json({ error: 'Unknown action' });
    }
    if (req.method === 'DELETE') { const original = qrs.length; qrs = qrs.filter((qr) => qr.id !== (req.body || {}).id); if (qrs.length === original) return res.status(404).json({ success: false, error: 'QR not found' }); await setQrs(qrs); return res.status(200).json({ success: true }); }
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) { return res.status(500).json({ error: 'QR service unavailable' }); }
};
function renderErrorPage(title, subtitle) { return `<!doctype html><html lang="uk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Квест</title></head><body><main><h1>${title}</h1><p>${subtitle}</p></main></body></html>`; }
