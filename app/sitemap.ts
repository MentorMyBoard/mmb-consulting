import type { MetadataRoute } from 'next';
import { siteConfig } from '@/content/site';
import { getPublishedEvents } from '@/lib/events';

export const revalidate = 3600;

// Real pages only. Homepage sections (/#about etc.) are not listed: search
// engines drop everything after "#", so they would all just be the homepage.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteConfig.url;
  const now = new Date();
  const events = await getPublishedEvents();

  return [
    { url: base, lastModified: now, changeFrequency: 'monthly', priority: 1 },
    { url: `${base}/go-for-ipo`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${base}/events`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    ...events.map((event) => ({
      url: `${base}/events/${event.slug}`,
      lastModified: new Date(event.eventDate),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
  ];
}
