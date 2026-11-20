/**
 * /api/admin/events/[id]
 * Protected by proxy.ts Basic Auth (matcher includes /api/admin/:path*).
 *
 * PATCH  — partial update (full edits, or a one-click publish/unpublish).
 *          Renaming an event moves it to a new URL slug.
 * DELETE — remove an event and all of its reviews.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { isValidObjectId } from 'mongoose';
import { ZodError } from 'zod';
import { eventUpdateSchema } from '@/lib/validations';
import { connectToDatabase } from '@/lib/mongodb';
import { Event } from '@/models/Event';
import { EventReview } from '@/models/EventReview';
import { uniqueEventSlug, revalidateEventPages } from '@/lib/events';
import { eventDateFromInput } from '@/lib/eventUtils';
import { errorDetail } from '@/lib/errors';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return NextResponse.json({ ok: false, error: 'Invalid event id.' }, { status: 400 });
  }

  try {
    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ ok: false, error: 'Invalid payload.' }, { status: 400 });
    }

    const parsed = eventUpdateSchema.parse(body);

    await connectToDatabase();
    const existing = await Event.findById(id);
    if (!existing) {
      return NextResponse.json({ ok: false, error: 'Event not found.' }, { status: 404 });
    }

    const oldSlug = existing.slug;
    const { eventDate, category, location, coverImage, ...rest } = parsed;

    existing.set(rest);
    if (eventDate !== undefined) existing.eventDate = eventDateFromInput(eventDate);
    if (category !== undefined) existing.category = category || undefined;
    if (location !== undefined) existing.location = location || undefined;
    if (coverImage !== undefined) existing.coverImage = coverImage || undefined;
    if (parsed.title !== undefined && parsed.title !== '' && existing.isModified('title')) {
      existing.slug = await uniqueEventSlug(parsed.title, id);
    }

    const event = await existing.save();

    revalidateEventPages(oldSlug, event.slug);

    return NextResponse.json({ ok: true, event }, { status: 200 });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { ok: false, error: err.issues[0]?.message || 'Invalid event data.' },
        { status: 400 },
      );
    }
    console.error('[admin/events] failed to update event:', err);
    return NextResponse.json(
      { ok: false, error: `Something went wrong: ${errorDetail(err)}` },
      { status: 500 },
    );
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return NextResponse.json({ ok: false, error: 'Invalid event id.' }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const event = await Event.findByIdAndDelete(id);

    if (!event) {
      return NextResponse.json({ ok: false, error: 'Event not found.' }, { status: 404 });
    }

    await EventReview.deleteMany({ event: event._id });
    revalidateEventPages(event.slug);

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    console.error('[admin/events] failed to delete event:', err);
    return NextResponse.json(
      { ok: false, error: `Something went wrong: ${errorDetail(err)}` },
      { status: 500 },
    );
  }
}
