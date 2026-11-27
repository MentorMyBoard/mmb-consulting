import { pageMetadata } from '@/lib/seo';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { EventHero } from '@/components/events/EventHero';
import { EventGrid } from '@/components/events/EventGrid';
import { CrystalShards } from '@/components/events/CrystalShards';
import { getPublishedEvents } from '@/lib/events';

export const metadata = pageMetadata({
  path: '/events',
  title: 'Events & Success Stories',
  description:
    'Board summits, governance roundtables and leadership workshops hosted by MentorMyBoard — what we did, what was achieved, and what attendees said.',
  og: 'events',
});

// Cached and refreshed whenever an admin creates, edits or deletes an event
// (revalidatePath in the admin routes); this interval is only a backstop.
export const revalidate = 300;

export default async function EventsPage() {
  const events = await getPublishedEvents();
  const reviewTotal = events.reduce((sum, e) => sum + e.reviewCount, 0);

  return (
    <>
      <Navbar />

      <main>
        <EventHero imageUrl="/events/events-hero.webp" imageAlt="Audience at a MentorMyBoard corporate event">
          <div className="max-w-3xl animate-fade-in-up">
            <p className="mb-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.3em] text-secondary">
              <span className="h-px w-10 bg-secondary" aria-hidden="true" />
              Events &amp; Success Stories
            </p>
            <h1 className="mb-6 font-serif text-5xl leading-[1.08] tracking-tight text-on-primary md:text-7xl">
              Where boardroom ideas <span className="italic text-secondary">become outcomes</span>
            </h1>
            <p className="max-w-2xl text-lg font-light leading-relaxed text-primary-fixed-dim md:text-xl">
              Summits, roundtables and workshops we have hosted, with what each one set out to do and what it
              achieved.
            </p>

            {events.length > 0 && (
              <dl className="glass-dark facet-sm mt-10 inline-flex flex-wrap gap-x-10 gap-y-4 px-7 py-5">
                <div>
                  <dt className="text-[10px] uppercase tracking-[0.2em] text-primary-fixed-dim">Events hosted</dt>
                  <dd className="font-serif text-3xl text-on-primary tabular-nums">{events.length}</dd>
                </div>
                {reviewTotal > 0 && (
                  <div>
                    <dt className="text-[10px] uppercase tracking-[0.2em] text-primary-fixed-dim">Experiences shared</dt>
                    <dd className="font-serif text-3xl text-on-primary tabular-nums">{reviewTotal}</dd>
                  </div>
                )}
              </dl>
            )}
          </div>
        </EventHero>

        <section id="all-events" className="crystal-mesh relative isolate -mt-24 overflow-hidden px-8 pb-32 pt-36 md:px-16">
          <CrystalShards />
          <div className="mx-auto max-w-7xl">
            <div className="mb-16 max-w-2xl border-l-4 border-secondary pl-8">
              <h2 className="mb-4 font-serif text-4xl text-primary md:text-5xl">Every event, and what it achieved</h2>
              <p className="text-xl font-light text-on-surface-variant">
                Open any event for the full story, photos, videos and attendee experiences.
              </p>
            </div>

            {events.length > 0 ? (
              <EventGrid events={events} />
            ) : (
              <div className="glass facet mx-auto max-w-xl p-12 text-center">
                <span className="material-symbols-outlined mb-4 text-5xl text-secondary" aria-hidden="true">
                  event_upcoming
                </span>
                <h3 className="mb-3 font-serif text-2xl text-primary">Event stories are on their way</h3>
                <p className="font-light text-on-surface-variant">
                  We are putting together the stories from our recent events. Check back soon.
                </p>
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
