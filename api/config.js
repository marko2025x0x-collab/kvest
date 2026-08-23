const { applyCors, getConfig, setConfig, requireAuth } = require('./_store');
module.exports = async (req, res) => {
  applyCors(res, 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'GET') {
      if (!requireAuth(req, res)) return;
      const key = new URL(req.url, `https://${req.headers.host}`).searchParams.get('key');
      const config = await getConfig();
      return res.status(200).json(key ? { success: true, data: config[key] } : { success: true, config });
    }
    if (req.method === 'POST') {
      if (!requireAuth(req, res)) return;
      const { key, data } = req.body || {};
      if (!key || !data) return res.status(400).json({ error: 'Missing key or data' });
      const config = await getConfig();
      config[key] = { ...config[key], ...data };
      await setConfig(config);
      return res.status(200).json({ success: true, data: config[key] });
    }
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) { return res.status(500).json({ error: 'Configuration service unavailable' }); }
};
