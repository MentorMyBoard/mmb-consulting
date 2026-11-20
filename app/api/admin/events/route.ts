/**
 * /api/admin/events
 * Protected by proxy.ts Basic Auth (matcher includes /api/admin/:path*).
 *
 * GET  — every event (published + drafts) for the admin table.
 * POST — create an event; its URL slug is generated from the title.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { ZodError } from 'zod';
import { eventSchema } from '@/lib/validations';
import { connectToDatabase } from '@/lib/mongodb';
import { Event } from '@/models/Event';
import { uniqueEventSlug, revalidateEventPages } from '@/lib/events';
import { eventDateFromInput } from '@/lib/eventUtils';
import { errorDetail } from '@/lib/errors';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await connectToDatabase();
    const events = await Event.find().sort({ eventDate: -1 }).lean();
    return NextResponse.json({ ok: true, events }, { status: 200 });
  } catch (err) {
    console.error('[admin/events] failed to list events:', err);
    return NextResponse.json(
      { ok: false, error: `Failed to load events: ${errorDetail(err)}` },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ ok: false, error: 'Invalid payload.' }, { status: 400 });
    }

    const parsed = eventSchema.parse(body);

    await connectToDatabase();
    const event = await Event.create({
      ...parsed,
      slug: await uniqueEventSlug(parsed.title),
      eventDate: eventDateFromInput(parsed.eventDate),
      category: parsed.category || undefined,
      location: parsed.location || undefined,
      coverImage: parsed.coverImage || undefined,
    });

    revalidateEventPages(event.slug);

    return NextResponse.json({ ok: true, event }, { status: 201 });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { ok: false, error: err.issues[0]?.message || 'Invalid event data.' },
        { status: 400 },
      );
    }
    console.error('[admin/events] failed to create event:', err);
    return NextResponse.json(
      { ok: false, error: `Something went wrong: ${errorDetail(err)}` },
      { status: 500 },
    );
  }
}
