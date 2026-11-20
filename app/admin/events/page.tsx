/**
 * /admin/events — Server Component shell.
 *
 * Auth is enforced by proxy.ts via Basic Auth. Loads every event (published
 * and hidden) plus recent visitor reviews, and hands them to the client-side
 * manager for create/edit/publish/delete and review moderation.
 */
import { connectToDatabase } from '@/lib/mongodb';
import { Event } from '@/models/Event';
import { EventReview } from '@/models/EventReview';
import { EventManager } from '@/components/admin/EventManager';
import { errorDetail } from '@/lib/errors';
import type { AdminEventReviewDTO, EventDTO } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

async function loadData(): Promise<{
  events: EventDTO[];
  reviews: AdminEventReviewDTO[];
  loadError: string | null;
}> {
  try {
    await connectToDatabase();
    const [events, reviews] = await Promise.all([
      Event.find().sort({ eventDate: -1 }).lean(),
      EventReview.find()
        .sort({ createdAt: -1 })
        .limit(500)
        .populate('event', 'title slug')
        .lean(),
    ]);
    return {
      events: JSON.parse(JSON.stringify(events)) as EventDTO[],
      reviews: JSON.parse(JSON.stringify(reviews)) as AdminEventReviewDTO[],
      loadError: null,
    };
  } catch (err) {
    console.error('[admin] failed to load events:', err);
    return { events: [], reviews: [], loadError: errorDetail(err) };
  }
}

export default async function EventsAdminPage() {
  const { events, reviews, loadError } = await loadData();

  return (
    <div className="p-6 md:p-12">
      <div className="max-w-7xl mx-auto">
        <header className="mb-8">
          <h1 className="text-3xl font-serif text-slate-900">Events &amp; Success Stories</h1>
          <p className="text-slate-600 mt-2 text-sm">
            Each published event gets a card on the public Events page and its own page, addressed by its name.
            Changes go live immediately.
          </p>
        </header>

        {loadError && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 text-sm rounded p-3">
            Could not load events from the database: {loadError}
          </div>
        )}

        <EventManager initialEvents={events} initialReviews={reviews} />
      </div>
    </div>
  );
}
