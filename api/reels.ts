import { getPublishedAutomationReels } from '../src/server/automationStore.js';

export default async function handler(req: any, res: any) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const automationReels = await getPublishedAutomationReels();
  return res.status(200).json({
    success: true,
    automationReels,
  });
}
