/**
 * DELETE /api/admin/event-reviews/[id]
 * Protected by proxy.ts Basic Auth (matcher includes /api/admin/:path*).
 * Removes one visitor review from an event page.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { isValidObjectId } from 'mongoose';
import { connectToDatabase } from '@/lib/mongodb';
import { Event } from '@/models/Event';
import { EventReview } from '@/models/EventReview';
import { revalidateEventPages } from '@/lib/events';
import { errorDetail } from '@/lib/errors';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return NextResponse.json({ ok: false, error: 'Invalid review id.' }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const review = await EventReview.findByIdAndDelete(id);

    if (!review) {
      return NextResponse.json({ ok: false, error: 'Review not found.' }, { status: 404 });
    }

    const event = await Event.findById(review.event).select('slug').lean();
    revalidateEventPages(event?.slug);

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    console.error('[admin/event-reviews] failed to delete review:', err);
    return NextResponse.json(
      { ok: false, error: `Something went wrong: ${errorDetail(err)}` },
      { status: 500 },
    );
  }
}
