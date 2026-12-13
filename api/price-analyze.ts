import { runPriceQueryAnalysis } from '../src/server/visualIntelligence.js';

export default async function handler(req: any, res: any) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const outcome = await runPriceQueryAnalysis(body.query || '');
    return res.status(outcome.status).json(outcome.body);
  } catch (error: any) {
    console.error('Serverless /api/price-analyze error:', error?.message || error);
    return res.status(500).json({
      success: false,
      error: 'Price comparison could not be completed right now.',
    });
  }
}
