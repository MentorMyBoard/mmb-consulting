import type { Metadata } from 'next';
import { siteConfig } from '@/content/site';

/** Share-image variants served by app/og/route.tsx. */
export type OgPage = 'home' | 'ipo' | 'events';

/**
 * Canonical URL plus complete Open Graph / Twitter blocks for one page.
 *
 * Next.js replaces (rather than merges) `openGraph` when a page sets it, so
 * each page needs the full block — a page that only set `openGraph.url`
 * would lose its title, description and image.
 */
export function pageMetadata({
  path,
  title,
  description = siteConfig.description,
  og,
}: {
  path: string;
  /** Page title as shown in search results; omit for the homepage default. */
  title?: string;
  description?: string;
  og: OgPage;
}): Metadata {
  const shareTitle = title ? `${title} | ${siteConfig.name}` : `${siteConfig.name} — ${siteConfig.tagline}`;
  const image = `/og?page=${og}`;

  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      locale: 'en_IN',
      url: path,
      siteName: siteConfig.name,
      title: shareTitle,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: shareTitle }],
    },
    twitter: { card: 'summary_large_image', title: shareTitle, description, images: [image] },
  };
}
