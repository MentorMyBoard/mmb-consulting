export type Partner = {
  id: string;
  /** Full organisation name — also the logo's alt text for screen readers. */
  name: string;
  logoUrl: string;
};

/**
 * Partner / association logos shown in the auto-scrolling ticker above the Contact form.
 * Save logo images to public/partners/ and reference them here.
 * Recommended: WebP or SVG, about 288px wide (2x the 144px display size), under 20 KB.
 * Minimum 4 partners recommended so the scroller loops smoothly.
 */
export const partners: Partner[] = [
  { id: 'i-spark', name: 'MSSU i-Spark Foundation', logoUrl: '/partners/i-spark.webp' },
  { id: 'procs', name: 'ProCS', logoUrl: '/partners/procs.webp' },
  { id: 'pantomath', name: 'Pantomath Financial Services Group', logoUrl: '/partners/pantomath.webp' },
  { id: 'pillai', name: 'Pillai Group of Institutions', logoUrl: '/partners/pillai.webp' },
  { id: 'rtp', name: 'RTP', logoUrl: '/partners/rtp.webp' },
  { id: 'equations', name: 'Equations Family Business Advisors', logoUrl: '/partners/equations.webp' },
  { id: 'sepentia', name: 'Sapientia Family Office Solutions', logoUrl: '/partners/sepentia.webp' },
  { id: 'ba', name: 'Bloggers Alliance', logoUrl: '/partners/ba.webp' },
  { id: 'relligio', name: 'Relligio', logoUrl: '/partners/relligio.webp' },
  { id: 'optimist', name: 'Optimist Brand Design LLP', logoUrl: '/partners/optimist.webp' },
  { id: 'mentor', name: 'Mentor Corporate Services Pvt. Ltd.', logoUrl: '/partners/mentor.webp' },
  { id: 'ila', name: 'International Legal Alliance', logoUrl: '/partners/ila.webp' },
  { id: 'zenesse', name: 'Zenesse', logoUrl: '/partners/zenesse.webp' },
  { id: 'impact', name: 'ImpactTree', logoUrl: '/partners/impact.webp' },
  { id: 'shunya', name: 'Shunyatattva Management Consultants', logoUrl: '/partners/shunya.webp' },
  { id: 'p4g', name: 'Partners 4 Growth', logoUrl: '/partners/p4g.webp' },
  { id: 'samsara', name: 'Samsara Public Relations', logoUrl: '/partners/samsara.webp' },
  { id: 'amazin', name: 'Amazin', logoUrl: '/partners/amazin.webp' },
  { id: 'terrapledge', name: 'TerraPledge', logoUrl: '/partners/terrapledge.webp' },
  { id: 'legal', name: 'AP2 Legal Consulting LLP', logoUrl: '/partners/legal.webp' },
  { id: 'ouriken', name: 'Ouriken', logoUrl: '/partners/ouriken.webp' },
  { id: 'rhyyns', name: 'Rhhyns Academy', logoUrl: '/partners/rhyyns.webp' },
  { id: 'cloud', name: 'CloudBiz Consultant', logoUrl: '/partners/cloud.webp' },
  { id: 'esg', name: 'N99 ESG Ratings', logoUrl: '/partners/esg.webp' },
  { id: 'prudent', name: 'PrudentCFO', logoUrl: '/partners/prudent.webp' },
  { id: 'mg', name: 'MG Consulting', logoUrl: '/partners/mg.webp' },
  { id: 'mentor-finance', name: 'Mentoring Finance', logoUrl: '/partners/mentor-finance.webp' },
  { id: 'share-india', name: 'Share India', logoUrl: '/partners/share-india.webp' },
];
