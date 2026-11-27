/**
 * POST /api/newsletter/unsubscribe?e=<email>&t=<token>
 * Used by the confirm button on /newsletter/unsubscribe and by mail apps'
 * one-click unsubscribe (RFC 8058 List-Unsubscribe-Post). The signed token
 * means a link only works for the address it was sent to.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { unsubscribeEmail } from '@/lib/newsletter';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const email = req.nextUrl.searchParams.get('e') ?? '';
  const token = req.nextUrl.searchParams.get('t') ?? '';

  try {
    const ok = await unsubscribeEmail(email, token);
    if (!ok) return NextResponse.json({ ok: false, error: 'This unsubscribe link is not valid.' }, { status: 400 });
  } catch (err) {
    console.error('[newsletter] unsubscribe failed:', err);
    return NextResponse.json({ ok: false, error: 'Something went wrong. Please try again.' }, { status: 500 });
  }

  // Browser form submissions go back to the page with a confirmation.
  if (req.headers.get('accept')?.includes('text/html')) {
    const done = new URL('/newsletter/unsubscribe', req.url);
    done.searchParams.set('done', '1');
    return NextResponse.redirect(done, 303);
  }
  return NextResponse.json({ ok: true }, { status: 200 });
}
