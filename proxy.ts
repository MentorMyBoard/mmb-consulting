/**
 * Proxy — HTTP Basic Auth for everything under /admin and /api/admin.
 *
 * A single ADMIN_USERNAME + ADMIN_PASSWORD pair stored in env vars, with:
 *   - lockout: 10 failed logins per IP in 15 minutes → 429 until the window passes
 *   - constant-time credential comparison
 *   - cross-site request protection: admin API writes must come from this
 *     site with a JSON body, so a malicious page open in the same browser
 *     can't use the admin's saved login to change anything
 *
 * For multi-user / role-based access, swap this for Auth.js or Clerk.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { ADMIN_LOGIN_POLICY, getClientIp, isRateLimited, rateLimit } from '@/lib/rate-limit';

const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const BODY_METHODS = new Set(['POST', 'PUT', 'PATCH']);

/** Compare two strings in time independent of where they first differ. */
function safeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  const len = Math.max(x.length, y.length);
  for (let i = 0; i < len; i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

function unauthorized(message: string) {
  return new NextResponse(message, {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="Admin", charset="UTF-8"' },
  });
}

/** True when a browser tells us this request came from another site. */
function isCrossSite(req: NextRequest): boolean {
  const fetchSite = req.headers.get('sec-fetch-site');
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') return true;

  const origin = req.headers.get('origin');
  if (origin) {
    try {
      return new URL(origin).host !== req.headers.get('host');
    } catch {
      return true;
    }
  }
  return false;
}

export async function proxy(req: NextRequest) {
  const expectedUser = process.env.ADMIN_USERNAME;
  const expectedPass = process.env.ADMIN_PASSWORD;

  if (!expectedUser || !expectedPass) {
    return new NextResponse('Admin disabled — set ADMIN_USERNAME and ADMIN_PASSWORD env vars.', { status: 503 });
  }

  const ip = getClientIp(req);
  if (await isRateLimited(ip, ADMIN_LOGIN_POLICY)) {
    return new NextResponse('Too many failed sign-in attempts. Try again in 15 minutes.', {
      status: 429,
      headers: { 'Retry-After': String(ADMIN_LOGIN_POLICY.windowSeconds) },
    });
  }

  const auth = req.headers.get('authorization');
  if (!auth || !auth.startsWith('Basic ')) {
    return unauthorized('Authentication required.');
  }

  let valid = false;
  try {
    const decoded = atob(auth.slice(6));
    const sep = decoded.indexOf(':');
    const user = sep === -1 ? decoded : decoded.slice(0, sep);
    const pass = sep === -1 ? '' : decoded.slice(sep + 1);
    // Evaluate both so the response time doesn't reveal which one was wrong.
    const userOk = safeEqual(user, expectedUser);
    const passOk = safeEqual(pass, expectedPass);
    valid = userOk && passOk;
  } catch {
    valid = false;
  }

  if (!valid) {
    await rateLimit(ip, ADMIN_LOGIN_POLICY);
    return unauthorized('Invalid credentials.');
  }

  if (req.nextUrl.pathname.startsWith('/api/admin') && WRITE_METHODS.has(req.method)) {
    if (isCrossSite(req)) {
      return NextResponse.json({ ok: false, error: 'Cross-site request blocked.' }, { status: 403 });
    }
    const contentType = req.headers.get('content-type') ?? '';
    if (BODY_METHODS.has(req.method) && !contentType.toLowerCase().startsWith('application/json')) {
      return NextResponse.json({ ok: false, error: 'Expected a JSON request body.' }, { status: 415 });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
};
