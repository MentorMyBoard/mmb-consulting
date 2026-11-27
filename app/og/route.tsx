/**
 * GET /og?page=home|ipo|events
 * 1200×630 social-share image (LinkedIn, WhatsApp, X). Only the fixed page
 * variants below are accepted, so the endpoint can't be used to render
 * arbitrary text. Responses are cached at the CDN for a day.
 */
import { ImageResponse } from 'next/og';
import type { NextRequest } from 'next/server';
import { siteConfig } from '@/content/site';
import type { OgPage } from '@/lib/seo';

const VARIANTS: Record<OgPage, { eyebrow: string; title: string; subtitle: string }> = {
  home: {
    eyebrow: siteConfig.tagline,
    title: 'Building Future-Ready Boards & Businesses',
    subtitle: 'Governance · Advisory · Investment Banking · Legal & Compliance',
  },
  ipo: {
    eyebrow: 'Go for IPO',
    title: 'What Is an IPO? A 5-minute interactive primer',
    subtitle: 'How listings work in India, who regulates them, and a quiz to test yourself',
  },
  events: {
    eyebrow: 'Events & Success Stories',
    title: 'Where boardroom ideas become outcomes',
    subtitle: 'Summits, roundtables and workshops hosted by MentorMyBoard',
  },
};

const NAVY = '#0C183A';
const AMBER = '#F99F1B';

export async function GET(req: NextRequest) {
  const requested = req.nextUrl.searchParams.get('page') as OgPage | null;
  const variant = VARIANTS[requested && requested in VARIANTS ? requested : 'home'];

  const logo = await fetch(new URL('/logo.png', req.url))
    .then((r) => (r.ok ? r.arrayBuffer() : null))
    .catch(() => null);
  const logoSrc = logo ? `data:image/png;base64,${Buffer.from(logo).toString('base64')}` : null;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background: `radial-gradient(900px 500px at 90% 0%, rgba(249,159,27,0.28), transparent 60%), linear-gradient(135deg, ${NAVY} 0%, #1E1B5E 100%)`,
          color: 'white',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          {logoSrc ? (
            // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
            <img src={logoSrc} width={250} height={110} style={{ objectFit: 'contain' }} />
          ) : (
            <div style={{ fontSize: 40, fontWeight: 700 }}>{siteConfig.name}</div>
          )}
          <div style={{ fontSize: 22, color: '#B8C4DC', letterSpacing: 2 }}>consulting.mentormyboard.com</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, fontSize: 24, color: AMBER, letterSpacing: 6, textTransform: 'uppercase' }}>
            <div style={{ width: 56, height: 3, background: AMBER }} />
            {variant.eyebrow}
          </div>
          <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.08, maxWidth: 1000 }}>{variant.title}</div>
          <div style={{ fontSize: 28, color: '#B8C4DC', maxWidth: 1000 }}>{variant.subtitle}</div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400' },
    },
  );
}
