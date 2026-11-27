/**
 * POST /api/ipo-lead
 * Public — captures a lead from the "Go for IPO" page when a visitor unlocks
 * the quiz. Honeypot + rate limit like other public writes.
 *
 * The same email within 24 hours is treated as the same lead (no duplicate
 * row, no second alert). New leads are emailed to the team and pushed to
 * Zoho CRM after the response.
 */
import { NextResponse, after, type NextRequest } from 'next/server';
import { ZodError } from 'zod';
import { ipoLeadSchema } from '@/lib/validations';
import { sanitizeText } from '@/lib/sanitize';
import { rateLimit, getClientIp } from '@/lib/rate-limit';
import { connectToDatabase } from '@/lib/mongodb';
import { IpoLead } from '@/models/IpoLead';
import { sendIpoLeadNotification } from '@/lib/email';
import { pushIpoLeadToZoho } from '@/lib/zoho';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const DEDUPE_WINDOW_MS = 24 * 60 * 60 * 1000;

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);

  try {
    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ ok: false, error: 'Invalid payload.' }, { status: 400 });
    }

    const parsed = ipoLeadSchema.parse(body);

    // Honeypot — answer as if it worked so bots don't learn about the trap.
    if (parsed.website && parsed.website.length > 0) {
      return NextResponse.json({ ok: true }, { status: 201 });
    }

    const rl = await rateLimit(`ipo-lead:${ip}`);
    if (!rl.success) {
      return NextResponse.json(
        { ok: false, error: 'Too many requests. Please try again shortly.' },
        { status: 429 },
      );
    }

    const lead = {
      name: sanitizeText(parsed.name),
      email: parsed.email,
      phone: sanitizeText(parsed.phone),
      company: parsed.company ? sanitizeText(parsed.company) : undefined,
      role: parsed.role ? sanitizeText(parsed.role) : undefined,
    };

    await connectToDatabase();
    const recent = await IpoLead.exists({
      email: lead.email,
      createdAt: { $gte: new Date(Date.now() - DEDUPE_WINDOW_MS) },
    });
    if (recent) {
      return NextResponse.json({ ok: true }, { status: 200 });
    }

    await IpoLead.create(lead);

    after(async () => {
      await Promise.all([
        sendIpoLeadNotification(lead),
        pushIpoLeadToZoho(lead).catch((e) => console.error('[ipo-lead] Zoho push error:', e)),
      ]);
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { ok: false, error: err.issues[0]?.message || 'Please check the form and try again.' },
        { status: 400 },
      );
    }
    console.error('[ipo-lead] failed to save lead:', err);
    return NextResponse.json({ ok: false, error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
