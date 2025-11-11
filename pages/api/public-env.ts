import type { NextApiRequest, NextApiResponse } from 'next';
export default function handler(req:NextApiRequest, res:NextApiResponse) {
  res.json({
    PRINT_API_URL: process.env.PRINT_API_URL,
    PRINT_API_TOKEN: !!process.env.PRINT_API_TOKEN,
    NEXT_PUBLIC_CAMPUS_NAME: process.env.NEXT_PUBLIC_CAMPUS_NAME
  });
}
