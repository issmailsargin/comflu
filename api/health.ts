import { getServerGenAI } from '../src/server/visualIntelligence.js';

export default function handler(req: any, res: any) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  return res.status(200).json({
    status: 'ok',
    service: 'Comflu Intelligence Engine',
    geminiConfigured: Boolean(getServerGenAI()),
    timestamp: new Date().toISOString(),
  });
}
