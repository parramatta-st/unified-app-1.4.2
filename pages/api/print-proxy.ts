import type { NextApiRequest, NextApiResponse } from 'next';

const BASE = process.env.PRINT_API_URL || '';
const TOKEN = process.env.PRINT_API_TOKEN || '';
const TIMEOUT = parseInt(process.env.PRINT_PROXY_TIMEOUT_MS || '15000', 10);

async function fwd(path:string, init?:RequestInit) {
  const controller = new AbortController();
  const id = setTimeout(()=>controller.abort(), TIMEOUT);
  try {
    const r = await fetch(BASE + path, {
      ...init,
      headers: { 'X-PRINT-TOKEN': TOKEN, 'Content-Type': 'application/json', ...(init?.headers || {}) },
      signal: controller.signal
    });
    const text = await r.text();
    let json:any = null;
    try { json = JSON.parse(text); } catch {}
    return { status: r.status, json, text };
  } finally {
    clearTimeout(id);
  }
}

export default async function handler(req:NextApiRequest, res:NextApiResponse) {
  const a = String(req.query.action || 'health');
  if (!BASE) return res.status(500).json({ ok:false, error: 'PRINT_API_URL missing' });

  try {
    if (a === 'health') {
      const r = await fwd('/api/health');
      const ok = r.status===200 && r.json?.ok;
      return res.status(ok?200:502).json(r.json || { ok:false });
    }
    if (a === 'catalog') {
      const r = await fwd('/api/catalog');
      if (r.status!==200 || !r.json) return res.status(502).json({ items:[] });
      return res.json(r.json);
    }
    if (a === 'print') {
      const r = await fwd('/api/print', { method:'POST', body: JSON.stringify(req.body || {}) });
      return res.status(r.status).json(r.json || { ok:false });
    }
    if (a === 'print-topic') {
      const r = await fwd('/api/print-topic', { method:'POST', body: JSON.stringify(req.body || {}) });
      return res.status(r.status).json(r.json || { ok:false });
    }
    return res.status(400).json({ ok:false, error:'bad action' });
  } catch (e:any) {
    return res.status(502).json({ ok:false, error: e?.message || 'proxy failed' });
  }
}
