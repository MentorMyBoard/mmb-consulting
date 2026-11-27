/**
 * Shared shell for /admin/* pages — just a small nav bar tying the internal
 * tools together. Auth is enforced by proxy.ts.
 */
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Admin',
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <nav className="bg-slate-900 text-slate-200">
        <div className="max-w-7xl mx-auto px-6 md:px-12 py-4 flex flex-wrap items-center gap-x-6 gap-y-2">
          <span className="text-sm font-serif tracking-wide text-white">MentorMyBoard Admin</span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <Link href="/admin/submissions" className="hover:text-white transition-colors">
              Submissions
            </Link>
            <Link href="/admin/popups" className="hover:text-white transition-colors">
              Popups
            </Link>
            <Link href="/admin/analytics" className="hover:text-white transition-colors">
              Analytics
            </Link>
            <Link href="/admin/ipo-leads" className="hover:text-white transition-colors">
              Go for IPO Leads
            </Link>
            <Link href="/admin/events" className="hover:text-white transition-colors">
              Events
            </Link>
          </div>
        </div>
      </nav>
      {children}
    </div>
  );
}
