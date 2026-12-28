import { bulkIngestReels, verifyAutomationApiKey } from '../../src/server/automationStore.js';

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
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const rawItems = Array.isArray(body)
      ? body
      : Array.isArray(body?.items)
      ? body.items
      : Array.isArray(body?.reels)
      ? body.reels
      : null;

    if (!rawItems) {
      return res.status(400).json({
        success: false,
        error: 'Request body must be an array or contain an "items" array (max 100 items).',
      });
    }

    if (rawItems.length > 100) {
      return res.status(400).json({
        success: false,
        error: `Batch limit exceeded (${rawItems.length}/100). Send at most 100 items per request.`,
      });
    }

    const result = await bulkIngestReels(rawItems);
    return res.status(result.success ? 200 : 400).json(result);
  } catch (error: any) {
    console.error('Serverless /api/automation/bulk-ingest error:', error?.message || error);
    return res.status(400).json({
      success: false,
      error: 'Invalid JSON payload.',
    });
  }
}
