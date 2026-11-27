import type { Metadata, Viewport } from 'next';
import { Inter, Playfair_Display } from 'next/font/google';
import { Toaster } from 'sonner';
import { siteConfig } from '@/content/site';
import MotionProvider from '@/components/MotionProvider';
import ScrollProgress from '@/components/ScrollProgress';
import AnalyticsTracker from '@/components/AnalyticsTracker';
import './globals.css';

/** Every Material Symbols icon used on the site, alphabetical. */
const MATERIAL_ICONS = [
  'account_balance', 'arrow_forward', 'calendar_month', 'call', 'chevron_left', 'chevron_right',
  'close', 'diversity_3', 'domain', 'eco', 'event_upcoming', 'expand_more', 'family_restroom',
  'format_quote', 'gavel', 'grid_view', 'handshake', 'home', 'location_on', 'mail', 'menu',
  'monetization_on', 'open_in_full', 'play_arrow', 'public', 'rocket_launch', 'school', 'share',
  'trending_up',
].sort();

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#0C183A',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name} — ${siteConfig.tagline}`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  authors: [{ name: siteConfig.name, url: siteConfig.url }],
  generator: 'Next.js',
  keywords: [
    'board advisory',
    'corporate governance',
    'investment banking',
    'M&A advisory',
    'IPO readiness',
    'ESG compliance',
    'independent director',
    'corporate restructuring',
    'company secretary',
    'India',
    'Mumbai',
  ],
  referrer: 'origin-when-cross-origin',
  formatDetection: {
    telephone: true,
    address: false,
    email: true,
  },
  // Each page sets its own canonical URL and og:url — a canonical here would
  // be inherited by every page and point them all at the homepage.
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description,
    siteName: siteConfig.name,
    images: [
      {
        url: '/og?page=home',
        width: 1200,
        height: 630,
        alt: `${siteConfig.name} — ${siteConfig.tagline}`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description,
    images: ['/og?page=home'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  icons: {
    icon: [
      { url: '/favicon.png', type: 'image/png' },
    ],
    shortcut: '/favicon.png',
    apple: '/favicon.png',
  },
  category: 'business',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`}>
      <head>
        {/* Material Symbols — preconnect for faster icon font load. `icon_names`
            limits the font to the icons the site uses (the full set is ~1 MB).
            Google requires the list in alphabetical order. When you add an
            icon anywhere on the site, add its name to MATERIAL_ICONS. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href={`https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,300,0,0&icon_names=${MATERIAL_ICONS.join(',')}&display=block`}
        />
        {/* Structured data — Organization */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'ProfessionalService',
              name: siteConfig.name,
              description: siteConfig.description,
              url: siteConfig.url,
              email: siteConfig.contact.email,
              address: {
                '@type': 'PostalAddress',
                addressLocality: 'Mumbai',
                addressCountry: 'IN',
              },
              sameAs: [siteConfig.social.linkedin, siteConfig.social.twitter],
            }),
          }}
        />
      </head>
      <body className="font-sans antialiased">
        <MotionProvider>
          <ScrollProgress />
          {children}
        </MotionProvider>
        <AnalyticsTracker />
        <Toaster
          position="top-right"
          richColors
          closeButton
          toastOptions={{
            style: {
              fontFamily: 'var(--font-inter)',
              letterSpacing: '0.01em',
            },
          }}
        />
      </body>
    </html>
  );
}
