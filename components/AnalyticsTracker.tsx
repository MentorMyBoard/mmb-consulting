'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Pings once per page load, tagged with the current path. No visitor identity
 * stored. Admin pages are skipped so the team's own use isn't counted as traffic.
 */
export default function AnalyticsTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname.startsWith('/admin')) return;
    fetch('/api/analytics/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'page_view', path: pathname }),
      keepalive: true,
    }).catch(() => {});
  }, [pathname]);

  return null;
}
