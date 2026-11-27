/**
 * POST /api/contact
 *
 * Pipeline:
 *   1. Parse JSON body
 *   2. Honeypot + Zod validation (early reject malformed/spam)
 *   3. Rate limit by client IP (Upstash → memory fallback)
 *   4. Turnstile CAPTCHA verification (when configured)
 *   5. Sanitize all text fields
 *   6. Persist to MongoDB
 *   7. Respond to the visitor
 *   8. After the response: notification + confirmation emails, Zoho CRM,
 *      and the email-delivery flags on the saved record
 *
 * Step 8 runs via `after()` so the visitor isn't kept waiting on Brevo and
 * Zoho. If the database save fails the emails still go out, so an enquiry is
 * never lost entirely.
 */
import { NextResponse, after, type NextRequest } from 'next/server';
import { ZodError } from 'zod';
import { contactFormSchema } from '@/lib/validations';
import { sanitizeText, sanitizeMultiline } from '@/lib/sanitize';
import { rateLimit, getClientIp } from '@/lib/rate-limit';
import { verifyTurnstile } from '@/lib/turnstile';
import { connectToDatabase } from '@/lib/mongodb';
import { Contact, type IContact } from '@/models/Contact';
import { AnalyticsEvent } from '@/models/AnalyticsEvent';
import { sendContactEmails } from '@/lib/email';
import { pushContactToZoho } from '@/lib/zoho';

export const runtime = 'nodejs'; // Mongoose needs Node, not Edge
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);

  try {
    // 1. Parse JSON
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ ok: false, error: 'Invalid JSON payload.' }, { status: 400 });
    }

    // 2. Validate shape
    const parsed = contactFormSchema.parse(body);

    // 3. Honeypot
    if (parsed.website && parsed.website.length > 0) {
      // Silently 200 so bots don't probe for the trap
      return NextResponse.json({ ok: true, message: 'Thank you.' }, { status: 200 });
    }

    // 4. Rate limit
    const rl = await rateLimit(`contact:${ip}`);
    if (!rl.success) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Too many requests. Please try again in a few minutes.',
        },
        {
          status: 429,
          headers: {
            'Retry-After': String(Math.ceil((rl.reset - Date.now()) / 1000)),
            'X-RateLimit-Limit': String(rl.limit),
            'X-RateLimit-Remaining': String(rl.remaining),
          },
        },
      );
    }

    // 5. CAPTCHA (no-op if Turnstile not configured)
    const captchaOk = await verifyTurnstile(parsed.turnstileToken, ip);
    if (!captchaOk) {
      return NextResponse.json(
        { ok: false, error: 'CAPTCHA verification failed. Please refresh and try again.' },
        { status: 400 },
      );
    }

    // 6. Sanitize
    const clean = {
      name: sanitizeText(parsed.name),
      email: parsed.email, // Zod already lowercased & validated
      company: sanitizeText(parsed.company),
      phone: sanitizeText(parsed.phone),
      requirement: sanitizeText(parsed.requirement),
      message: sanitizeMultiline(parsed.message),
    };

    // 7. Persist (best-effort — DB failure must not block email dispatch)
    let saved: IContact | null = null;
    try {
      await connectToDatabase();
      saved = await Contact.create({
        ...clean,
        ipAddress: ip,
        userAgent: req.headers.get('user-agent')?.slice(0, 500),
      });
    } catch (dbErr) {
      console.error('[contact] DB save failed (non-fatal, proceeding with email):', dbErr);
    }
    const submissionId = saved ? String(saved._id) : null;

    // 8. Everything slow happens after the visitor has their answer.
    after(async () => {
      if (saved) {
        // A genuine (non-honeypot, validated, stored) submission.
        await AnalyticsEvent.create({ type: 'form_submit' }).catch((e) =>
          console.error('[contact] analytics track failed:', e),
        );
      }

      const [emailResults] = await Promise.all([
        sendContactEmails({
          id: submissionId ?? `ref-${Date.now()}`,
          ...clean,
          submittedAt: saved?.createdAt ?? new Date(),
        }),
        pushContactToZoho(clean).catch((e) => console.error('[contact] Zoho push error:', e)),
      ]);

      if (saved) {
        try {
          await Contact.updateOne(
            { _id: saved._id },
            {
              $set: {
                emailNotificationSent: emailResults.notification.ok,
                emailConfirmationSent: emailResults.confirmation.ok,
              },
            },
          );
        } catch (e) {
          console.error('[contact] flag update failed (non-fatal):', e);
        }
      }
    });

    return NextResponse.json(
      {
        ok: true,
        message: "We've received your inquiry. A member of our advisory team will respond within one business day.",
        referenceId: submissionId ?? undefined,
      },
      { status: 201 },
    );
  } catch (err) {
    if (err instanceof ZodError) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of err.issues) {
        const key = issue.path.join('.') || 'form';
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      return NextResponse.json(
        { ok: false, error: 'Please correct the highlighted fields.', fieldErrors },
        { status: 400 },
      );
    }

    console.error('[contact] unexpected error:', err);
    return NextResponse.json(
      { ok: false, error: 'Something went wrong on our end. Please try again shortly.' },
      { status: 500 },
    );
  }
}

// Reject other methods explicitly so we don't leak the route's existence
export async function GET() {
  return NextResponse.json({ ok: false, error: 'Method not allowed.' }, { status: 405 });
}
