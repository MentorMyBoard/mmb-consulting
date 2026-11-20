/**
 * Server-side data access for the public Events pages and admin routes.
 */
import { revalidatePath } from 'next/cache';
import type { Types } from 'mongoose';
import { connectToDatabase } from '@/lib/mongodb';
import { Event } from '@/models/Event';
import { EventReview } from '@/models/EventReview';
import { slugify } from '@/lib/eventUtils';
import type { EventCardDTO, EventDTO, EventReviewDTO } from '@/lib/types';

/** Published events for the /events grid, newest first, with each one's review summary. */
export async function getPublishedEvents(): Promise<EventCardDTO[]> {
  try {
    await connectToDatabase();
    const [events, ratings] = await Promise.all([
      Event.find({ published: true })
        .sort({ eventDate: -1 })
        .select('title slug category eventDate location coverImage shortDescription photos')
        .lean(),
      EventReview.aggregate<{ _id: Types.ObjectId; count: number; average: number }>([
        { $group: { _id: '$event', count: { $sum: 1 }, average: { $avg: '$rating' } } },
      ]),
    ]);

    const byEvent = new Map(ratings.map((r) => [String(r._id), r]));
    const cards = events.map((e) => {
      const r = byEvent.get(String(e._id));
      return { ...e, reviewCount: r?.count ?? 0, averageRating: r ? r.average : null };
    });
    return JSON.parse(JSON.stringify(cards)) as EventCardDTO[];
  } catch (err) {
    console.error('[events] failed to load published events:', err);
    return [];
  }
}

/** One published event with its reviews, or null if there is no such published event. */
export async function getEventBySlug(
  slug: string,
): Promise<{ event: EventDTO; reviews: EventReviewDTO[] } | null> {
  await connectToDatabase();
  const event = await Event.findOne({ slug, published: true }).lean();
  if (!event) return null;

  const reviews = await EventReview.find({ event: event._id })
    .sort({ createdAt: -1 })
    .limit(200)
    .select('name rating comment createdAt')
    .lean();

  return JSON.parse(JSON.stringify({ event, reviews }));
}

/** Slug for a title, suffixed -2, -3… if another event already uses it. */
export async function uniqueEventSlug(title: string, excludeId?: string): Promise<string> {
  const base = slugify(title);
  let candidate = base;
  for (let n = 2; ; n++) {
    const clash = await Event.exists({ slug: candidate, ...(excludeId ? { _id: { $ne: excludeId } } : {}) });
    if (!clash) return candidate;
    candidate = `${base}-${n}`;
  }
}

/** Refresh the cached public pages an event change affects. */
export function revalidateEventPages(...slugs: (string | undefined)[]) {
  revalidatePath('/events');
  for (const slug of new Set(slugs)) {
    if (slug) revalidatePath(`/events/${slug}`);
  }
}
