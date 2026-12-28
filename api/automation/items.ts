import {
  AutomationStatus,
  deleteAutomationReel,
  getAutomationStorageMode,
  listAutomationReels,
  verifyAutomationApiKey,
} from '../../src/server/automationStore.js';

export default async function handler(req: any, res: any) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  const auth = verifyAutomationApiKey(req);
  if (!auth.authorized) {
    return res.status(401).json({ success: false, error: auth.reason || 'Unauthorized' });
  }

  if (req.method === 'GET') {
    const rawStatus = String(req.query?.status || '').trim();
    const statusFilter: AutomationStatus | undefined =
      rawStatus === 'published' || rawStatus === 'pending_review' ? rawStatus : undefined;
    const items = await listAutomationReels(statusFilter);
    return res.status(200).json({
      success: true,
      items,
      storageMode: getAutomationStorageMode(),
    });
  }

  if (req.method === 'DELETE') {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const id = String(req.query?.id || body?.id || '').trim();
    if (!id) {
      return res.status(400).json({ success: false, error: 'Missing item id.' });
    }
    const deleted = await deleteAutomationReel(id);
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Automation item not found.' });
    }
    return res.status(200).json({ success: true, deletedId: id });
  }

  return res.status(405).json({ success: false, error: 'Method not allowed' });
}
