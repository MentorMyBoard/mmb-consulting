import { cache } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { TiltCard } from '@/components/ui/TiltCard';
import { EventHero } from '@/components/events/EventHero';
import { CrystalShards } from '@/components/events/CrystalShards';
import { PhotoGallery } from '@/components/events/PhotoGallery';
import { YouTubeEmbed } from '@/components/events/YouTubeEmbed';
import { ReviewSection } from '@/components/events/ReviewSection';
import { StarDisplay } from '@/components/events/StarDisplay';
import { getEventBySlug } from '@/lib/events';
import { driveImageUrl, formatEventDate, parseHighlight, youtubeId } from '@/lib/eventUtils';
import { siteConfig } from '@/content/site';

// Cached per event; admin edits and new reviews refresh it immediately
// via revalidatePath. This interval is only a backstop.
export const revalidate = 300;

type PageProps = { params: Promise<{ slug: string }> };

// Shared between generateMetadata and the page so the database is hit once per render.
const loadEvent = cache(getEventBySlug);

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await loadEvent(slug);
  if (!data) return { title: 'Event not found' };

  const { event } = data;
  const image = (event.coverImage && driveImageUrl(event.coverImage, 1200)) || '/og?page=events';
  return {
    title: event.title,
    description: event.shortDescription,
    alternates: { canonical: `/events/${event.slug}` },
    openGraph: {
      type: 'article',
      title: event.title,
      description: event.shortDescription,
      url: `/events/${event.slug}`,
      images: [{ url: image, alt: event.title }],
    },
    twitter: { card: 'summary_large_image', title: event.title, description: event.shortDescription, images: [image] },
  };
}

export default async function EventPage({ params }: PageProps) {
  const { slug } = await params;
  const data = await loadEvent(slug);
  if (!data) notFound();

  const { event, reviews } = data;
  const cover =
    (event.coverImage && driveImageUrl(event.coverImage, 2000)) ||
    (event.photos[0] && driveImageUrl(event.photos[0], 2000)) ||
    '/events/events-hero.webp';
  const paragraphs = event.overview.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const highlights = event.highlights.map(parseHighlight);
  const videoIds = event.videos.map(youtubeId).filter((id): id is string => id !== null);
  const averageRating = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : null;

  const glance: { label: string; value: React.ReactNode }[] = [
    { label: 'Date', value: formatEventDate(event.eventDate) },
    ...(event.location ? [{ label: 'Location', value: event.location }] : []),
    ...(event.category ? [{ label: 'Format', value: event.category }] : []),
    ...(event.photos.length ? [{ label: 'Photos', value: event.photos.length }] : []),
    ...(videoIds.length ? [{ label: 'Videos', value: videoIds.length }] : []),
    ...(averageRating !== null
      ? [
          {
            label: 'Attendee rating',
            value: (
              <span className="inline-flex items-center gap-2">
                <StarDisplay rating={averageRating} size={15} />
                <span className="tabular-nums">{averageRating.toFixed(1)}</span>
              </span>
            ),
          },
        ]
      : []),
  ];

  // In-page sections, each linkable as /events/<slug>#<id>.
  const sections = [
    { id: 'story', label: 'The story' },
    ...(highlights.length ? [{ id: 'achievements', label: 'Achievements' }] : []),
    ...(event.photos.length ? [{ id: 'gallery', label: 'Gallery' }] : []),
    ...(videoIds.length ? [{ id: 'videos', label: 'Videos' }] : []),
    { id: 'yourvoice', label: 'Your voice' },
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: event.title,
    description: event.shortDescription,
    startDate: event.eventDate,
    eventStatus: 'https://schema.org/EventScheduled',
    image: [cover.startsWith('http') ? cover : `${siteConfig.url}${cover}`],
    ...(event.location ? { location: { '@type': 'Place', name: event.location, address: event.location } } : {}),
    organizer: { '@type': 'Organization', name: siteConfig.name, url: siteConfig.url },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Navbar />

      <main>
        {/* Hero */}
        <EventHero imageUrl={cover} imageAlt={event.title} size="md">
          <div className="max-w-4xl animate-fade-in-up">
            <nav aria-label="Breadcrumb" className="mb-8 text-xs uppercase tracking-[0.2em] text-primary-fixed-dim">
              <Link href="/events" className="transition-colors hover:text-secondary">
                Events
              </Link>
              <span className="mx-3 text-secondary" aria-hidden="true">/</span>
              <span className="text-on-primary/80" aria-current="page">{event.title}</span>
            </nav>

            <div className="mb-6 flex flex-wrap gap-3">
              {event.category && (
                <span className="rounded-full bg-secondary px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
                  {event.category}
                </span>
              )}
              <span className="glass-dark flex items-center gap-2 rounded-full px-4 py-1.5 text-[11px] uppercase tracking-[0.18em] text-white">
                <span className="material-symbols-outlined text-sm" aria-hidden="true">calendar_month</span>
                {formatEventDate(event.eventDate)}
              </span>
              {event.location && (
                <span className="glass-dark flex items-center gap-2 rounded-full px-4 py-1.5 text-[11px] uppercase tracking-[0.18em] text-white">
                  <span className="material-symbols-outlined text-sm" aria-hidden="true">location_on</span>
                  {event.location}
                </span>
              )}
            </div>

            <h1 className="mb-6 font-serif text-4xl leading-[1.1] tracking-tight text-on-primary md:text-6xl">
              {event.title}
            </h1>
            <p className="max-w-2xl text-lg font-light leading-relaxed text-primary-fixed-dim md:text-xl">
              {event.shortDescription}
            </p>

            <nav aria-label="On this page" className="mt-10">
              <ul className="flex flex-wrap gap-3">
                {sections.map((s) => (
                  <li key={s.id}>
                    <a
                      href={`#${s.id}`}
                      className="glass-dark group flex items-center gap-2 rounded-full px-4 py-2 text-[11px] uppercase tracking-[0.18em] text-white transition-colors duration-300 hover:bg-secondary hover:text-primary"
                    >
                      <span className="text-secondary transition-colors group-hover:text-primary" aria-hidden="true">#</span>
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </EventHero>

        {/* What we did */}
        <section id="story" className="crystal-mesh relative isolate -mt-24 overflow-hidden px-8 pb-28 pt-36 md:px-16">
          <CrystalShards />
          <div className="mx-auto grid max-w-7xl gap-14 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.25em] text-secondary-ink">The story</p>
              <h2 className="mb-8 font-serif text-4xl text-primary md:text-5xl">What we did</h2>
              <div className="space-y-6 text-lg font-light leading-relaxed text-on-surface-variant">
                {paragraphs.map((p, i) => (
                  <p key={i} className="whitespace-pre-line">
                    {p}
                  </p>
                ))}
              </div>
            </div>

            <aside className="lg:col-span-5">
              <div className="glass facet p-8 md:p-10 lg:sticky lg:top-28">
                <h3 className="mb-6 font-serif text-2xl text-primary">At a glance</h3>
                <dl className="divide-y divide-outline-variant/70">
                  {glance.map((row) => (
                    <div key={row.label} className="flex items-baseline justify-between gap-6 py-3.5">
                      <dt className="text-xs uppercase tracking-[0.18em] text-on-surface-variant">{row.label}</dt>
                      <dd className="text-right font-medium text-primary">{row.value}</dd>
                    </div>
                  ))}
                </dl>
                <Link
                  href="/#contact"
                  className="group mt-8 flex items-center justify-center gap-3 bg-primary px-6 py-4 text-xs uppercase tracking-[0.2em] text-on-primary transition-all duration-300 hover:bg-secondary hover:text-primary"
                >
                  Plan a similar event with us
                  <span className="material-symbols-outlined text-sm transition-transform group-hover:translate-x-1.5" aria-hidden="true">
                    arrow_forward
                  </span>
                </Link>
              </div>
            </aside>
          </div>
        </section>

        {/* Success story highlights */}
        {highlights.length > 0 && (
          <section id="achievements" className="crystal-deep relative isolate scroll-mt-20 overflow-hidden px-8 py-28 md:px-16">
            <CrystalShards tone="dark" />
            <div className="mx-auto max-w-7xl">
              <div className="mb-14 max-w-2xl">
                <p className="mb-4 text-xs font-semibold uppercase tracking-[0.25em] text-secondary">Achievements</p>
                <h2 className="font-serif text-4xl text-on-primary md:text-5xl">Success story highlights</h2>
              </div>
              <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {highlights.map((h, i) => (
                  <li key={i}>
                    <TiltCard
                      maxDeg={10}
                      className="glass-dark facet group relative flex flex-col gap-4 overflow-hidden p-8 transition-colors duration-500 hover:bg-white/[0.14]"
                    >
                      <span
                        className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-secondary/20 blur-2xl transition-opacity duration-500 group-hover:opacity-100 opacity-40"
                        aria-hidden="true"
                      />
                      {h.value ? (
                        <span className="font-serif text-5xl leading-none text-secondary">{h.value}</span>
                      ) : (
                        <span className="crystal-shard h-8 w-7 bg-gradient-to-br from-secondary to-amber-200" aria-hidden="true" />
                      )}
                      <p className="relative text-lg font-light leading-relaxed text-primary-fixed">{h.label}</p>
                    </TiltCard>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* Photos */}
        {event.photos.length > 0 && (
          <section id="gallery" className="scroll-mt-20 bg-surface px-8 py-28 md:px-16">
            <div className="mx-auto max-w-7xl">
              <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="mb-4 text-xs font-semibold uppercase tracking-[0.25em] text-secondary-ink">Gallery</p>
                  <h2 className="font-serif text-4xl text-primary md:text-5xl">Moments from the event</h2>
                </div>
                <p className="text-sm text-on-surface-variant">
                  {event.photos.length} {event.photos.length === 1 ? 'photo' : 'photos'} · tap to enlarge
                </p>
              </div>
              <PhotoGallery photos={event.photos} eventTitle={event.title} />
            </div>
          </section>
        )}

        {/* Videos */}
        {videoIds.length > 0 && (
          <section id="videos" className="scroll-mt-20 bg-surface-container-low px-8 py-28 md:px-16">
            <div className="mx-auto max-w-7xl">
              <div className="mb-12">
                <p className="mb-4 text-xs font-semibold uppercase tracking-[0.25em] text-secondary-ink">Watch</p>
                <h2 className="font-serif text-4xl text-primary md:text-5xl">Event videos</h2>
              </div>
              <div className={`grid gap-8 ${videoIds.length > 1 ? 'md:grid-cols-2' : 'mx-auto max-w-4xl'}`}>
                {videoIds.map((id, i) => (
                  <YouTubeEmbed key={id + i} videoId={id} title={`${event.title} — video ${i + 1}`} />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Experiences */}
        <section id="yourvoice" className="crystal-mesh relative isolate scroll-mt-20 overflow-hidden px-8 py-28 md:px-16">
          <CrystalShards />
          <div className="mx-auto max-w-7xl">
            <div className="mb-12 max-w-2xl">
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.25em] text-secondary-ink">Your voice</p>
              <h2 className="mb-4 font-serif text-4xl text-primary md:text-5xl">Attendee experiences</h2>
              <p className="text-lg font-light text-on-surface-variant">
                Were you there? Rate the event and tell others what you took away from it.
              </p>
            </div>
            <ReviewSection slug={event.slug} initialReviews={reviews} />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
