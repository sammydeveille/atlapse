import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE } from '@/atlapse/session';

// Clears the stand-in session and goes back to the landing page.
export function GET(request: NextRequest) {
  const res = NextResponse.redirect(new URL('/', request.url));
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
