import type { NextApiRequest, NextApiResponse } from 'next';
export default async function handler(req:NextApiRequest, res:NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();
  const url = process.env.PRINT_LOG_WEBHOOK_URL;
  if (!url) return res.json({ ok:true, skipped:true });
  const r = await fetch(url, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(req.body || {}) });
  const text = await r.text();
  let json:any = null; try { json = JSON.parse(text); } catch {}
  res.status(200).json({ ok:true, status:r.status, result: json || text });
}
