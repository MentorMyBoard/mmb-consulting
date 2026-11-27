/**
 * Site-wide configuration.
 * Edit this file to update branding, navigation, and contact details
 * across the entire website without touching component code.
 */

export const siteConfig = {
  name: 'MentorMyBoard',
  shortName: 'MMB',
  tagline: 'Strategic Governance Excellence',
  description:
    'MentorMyBoard delivers strategic governance, board advisory, investment banking, and legal & compliance solutions for modern enterprises.',
  // This site's own address — used for canonical tags, the sitemap, robots.txt
  // and social-share links. Must be the consulting subdomain, not the main
  // mentormyboard.com site, or search engines index the wrong site.
  url: (process.env.NEXT_PUBLIC_SITE_URL || 'https://consulting.mentormyboard.com').replace(/\/+$/, ''),
  mainSiteUrl: 'https://mentormyboard.com',

  founded: 2018,
  copyrightYear: new Date().getFullYear(),

  contact: {
    email: 'info@mentormyboard.com',
    phoneDisplay: '+91 73041 45928',
    address: 'Office No.207, Building 3, Sector III, MBP Road, Millenium Business Park, Mahape, Navi Mumbai, Maharashtra 400710',
    whatsappNumber: '917304145928',
    whatsappMessage: "Hello MentorMyBoard, I'd like to discuss a board advisory mandate.",
  },

  social: {
    linkedin: 'https://www.linkedin.com/company/mentormyboard',
    twitter: 'https://twitter.com/mentormyboard',
  },

  // Note: these point at section IDs on the homepage. Navbar/Footer are now
  // shared across multiple pages (e.g. /go-for-ipo), so they're prefixed
  // with "/" — "/#about" navigates to the homepage and scrolls there from
  // any page, and still just scrolls when already on the homepage.
  navigation: [
    { label: 'About', href: '/#about' },
    { label: 'Services', href: '/#services' },
    { label: 'Leadership', href: '/#leadership' },
    { label: 'Advisory', href: '/#advisory' },
    { label: 'Contact', href: '/#contact' },
    { label: 'Go for IPO', href: '/go-for-ipo' },
    { label: 'Events', href: '/events' },
    { label: 'Explore MMB', href: '/#explore-mmb' },
  ],

  footer: {
    privacyPolicy: 'https://mentormyboard.com/privacy-policy',
    services: [
      { label: 'Board Advisory', href: '/#services' },
      { label: 'IPO Readiness', href: '/#services' },
      { label: 'ESG Compliance', href: '/#services' },
    ],
    company: [
      { label: 'About MMB', href: 'https://mentormyboard.com' },
      { label: 'Leadership', href: '/#leadership' },
      { label: 'Contact', href: '/#contact' },
      { label: 'Privacy Policy', href: 'https://mentormyboard.com/privacy-policy' },
      { label: 'Terms & Conditions', href: 'https://mentormyboard.com/terms-and-condition' },
    ],
  },
} as const;

export type SiteConfig = typeof siteConfig;
