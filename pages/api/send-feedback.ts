import type { NextApiRequest, NextApiResponse } from 'next';
import nodemailer from 'nodemailer';

export default async function handler(req:NextApiRequest, res:NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();
  const { toEmail, toName, subject, message } = req.body || {};
  const user = process.env.MAIL_USER;
  const pass = process.env.MAIL_PASS;
  if (!user || !pass) return res.status(500).json({ ok:false, error:'MAIL_USER/PASS missing' });

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user, pass }
  });

  const html = (message || '').replace(/\n/g, '<br>');
  await transporter.sendMail({
    from: user,
    to: toEmail,
    subject: subject || 'Lesson Feedback',
    html
  });

  res.json({ ok:true });
}
