/**
 * Content-Security-Policy — which outside hosts the site may load from.
 * Sent in REPORT-ONLY mode: browsers log violations in the console but block
 * nothing. Once a week of browsing shows no violations, rename the header to
 * `Content-Security-Policy` to enforce it. Add any new outside service here.
 */
const csp = [
  "default-src 'self'",
  // Next.js inline bootstrap scripts, the Go for IPO widget, JSON-LD, Turnstile
  "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  // Event photos (Google Drive thumbnails redirect to googleusercontent), YouTube thumbnails
  "img-src 'self' data: blob: https://drive.google.com https://*.googleusercontent.com https://i.ytimg.com",
  "frame-src https://challenges.cloudflare.com https://www.youtube-nocookie.com",
  "connect-src 'self' https://challenges.cloudflare.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,

  // The site serves its own pre-sized WebP files with plain <img> tags and
  // doesn't use next/image, so no outside hosts are allowed through Next's
  // image optimiser (that endpoint has had several security advisories).
  images: {
    remotePatterns: [],
  },

  experimental: {
    optimizePackageImports: ['framer-motion'],
  },

  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-DNS-Prefetch-Control', value: 'on' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Content-Security-Policy-Report-Only', value: csp },
        ],
      },
      {
        // Static images: cache in the browser for a week instead of
        // re-checking on every visit.
        source: '/:dir(images|partners|advisory|events)/:file*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=86400' }],
      },
      {
        source: '/:file(logo.png|divya-momaya.webp|neha-shah.webp|favicon.png|favicon.svg)',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=86400' }],
      },
      {
        source: '/api/(.*)',
        headers: [
          { key: 'Cache-Control', value: 'no-store, max-age=0' },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
