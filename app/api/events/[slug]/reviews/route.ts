/**
 * POST /api/events/[slug]/reviews
 * Public — a visitor posts their experience of an event (1–5 stars plus a
 * comment). Honeypot + rate limit like the other public write routes.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { ZodError } from 'zod';
import { eventReviewSchema } from '@/lib/validations';
import { sanitizeText, sanitizeMultiline } from '@/lib/sanitize';
import { rateLimit, getClientIp } from '@/lib/rate-limit';
import { connectToDatabase } from '@/lib/mongodb';
import { Event } from '@/models/Event';
import { EventReview } from '@/models/EventReview';
import { revalidateEventPages } from '@/lib/events';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ip = getClientIp(req);

  try {
    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ ok: false, error: 'Invalid payload.' }, { status: 400 });
    }

    const parsed = eventReviewSchema.parse(body);

    if (parsed.website && parsed.website.length > 0) {
      return NextResponse.json({ ok: true }, { status: 200 });
    }

    const rl = await rateLimit(`event-review:${ip}`);
    if (!rl.success) {
      return NextResponse.json(
        { ok: false, error: 'Too many reviews from your network. Please try again in a few minutes.' },
        { status: 429 },
      );
    }

    await connectToDatabase();
    const event = await Event.findOne({ slug, published: true }).select('_id slug').lean();
    if (!event) {
      return NextResponse.json({ ok: false, error: 'This event no longer exists.' }, { status: 404 });
    }

    const review = await EventReview.create({
      event: event._id,
      name: sanitizeText(parsed.name),
      rating: parsed.rating,
      comment: sanitizeMultiline(parsed.comment),
    });

    revalidateEventPages(event.slug);

    return NextResponse.json(
      {
        ok: true,
        review: {
          _id: String(review._id),
          name: review.name,
          rating: review.rating,
          comment: review.comment,
          createdAt: review.createdAt.toISOString(),
        },
      },
      { status: 201 },
    );
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { ok: false, error: err.issues[0]?.message || 'Please check the form and try again.' },
        { status: 400 },
      );
    }
    console.error('[event-review] failed to save review:', err);
    return NextResponse.json({ ok: false, error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
