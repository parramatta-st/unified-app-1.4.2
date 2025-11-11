import { NextResponse, NextRequest } from 'next/server';
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith('/api')) return NextResponse.next();
  if (pathname.startsWith('/login')) return NextResponse.next();
  const authed = req.cookies.get('st_auth')?.value === '1';
  if (!authed) {
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    url.searchParams.set('next', pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}
export const config = { matcher: ['/:path*'] };
