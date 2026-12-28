import { publishAutomationReels, verifyAutomationApiKey } from '../../src/server/automationStore.js';

export default async function handler(req: any, res: any) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const auth = verifyAutomationApiKey(req);
  if (!auth.authorized) {
    return res.status(401).json({ success: false, error: auth.reason || 'Unauthorized' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const publishAll = Boolean(body?.publishAll);
    const ids = Array.isArray(body?.ids)
      ? body.ids.map((id: unknown) => String(id).trim()).filter(Boolean)
      : body?.id
      ? [String(body.id).trim()]
      : [];

    if (!publishAll && ids.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Provide "id", "ids", or "publishAll: true".',
      });
    }

    const result = await publishAutomationReels({ publishAll, ids });
    return res.status(200).json({
      success: true,
      updatedCount: result.updatedCount,
      items: result.items,
    });
  } catch {
    return res.status(400).json({ success: false, error: 'Invalid JSON payload.' });
  }
}
