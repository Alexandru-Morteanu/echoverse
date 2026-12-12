import { NextResponse, type NextRequest } from 'next/server';

/**
 * Route guard (PLAN.md §11 B1-2). Next 16 renamed middleware → proxy.
 * Logged-out users hitting an app route go to /login. The role check (artist/label/organizer)
 * happens in each role layout (src/lib/auth/guard.ts), which also validates the cookie signature.
 * When Supabase lands, refresh the Supabase session here.
 */
export const SESSION_COOKIE = 'sb_session';

export function proxy(request: NextRequest) {
  if (!request.cookies.get(SESSION_COOKIE)?.value) {
    const url = new URL('/login', request.url);
    url.searchParams.set('next', request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/artist/:path*', '/label/:path*', '/organizer/:path*', '/inbox/:path*'],
};
