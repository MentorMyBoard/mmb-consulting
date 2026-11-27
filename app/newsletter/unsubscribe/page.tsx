/**
 * /newsletter/unsubscribe?e=<email>&t=<token>
 * Confirmation page for the link in newsletter emails. Unsubscribing takes a
 * button press (a POST), because mail security scanners open every link in
 * an email and would otherwise unsubscribe people by accident.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { isValidUnsubscribeToken } from '@/lib/unsubscribe';

export const metadata: Metadata = {
  title: 'Unsubscribe',
  robots: { index: false, follow: false },
};

type PageProps = { searchParams: Promise<{ e?: string; t?: string; done?: string }> };

export default async function UnsubscribePage({ searchParams }: PageProps) {
  const { e = '', t = '', done } = await searchParams;
  const valid = !!e && !!t && isValidUnsubscribeToken(e, t);
  const action = `/api/newsletter/unsubscribe?${new URLSearchParams({ e, t }).toString()}`;

  return (
    <div className="min-h-screen bg-primary text-on-primary flex items-center justify-center px-8">
      <div className="text-center max-w-xl">
        <p className="text-xs uppercase tracking-[0.3em] text-secondary mb-6">Strategic Brief — Quarterly</p>

        {done ? (
          <>
            <h1 className="font-serif text-4xl md:text-5xl mb-6">You&rsquo;re unsubscribed.</h1>
            <p className="text-primary-fixed-dim mb-10 leading-relaxed">
              You won&rsquo;t receive the newsletter any more. You can subscribe again at any time from the site
              footer.
            </p>
          </>
        ) : valid ? (
          <>
            <h1 className="font-serif text-4xl md:text-5xl mb-6">Unsubscribe from the newsletter?</h1>
            <p className="text-primary-fixed-dim mb-10 leading-relaxed">
              <span className="text-on-primary">{e}</span> will stop receiving the MentorMyBoard Strategic Brief.
            </p>
            <form method="post" action={action} className="mb-6">
              <button
                type="submit"
                className="bg-secondary text-primary px-10 py-4 text-sm uppercase tracking-[0.15em] font-semibold hover:bg-white transition-all duration-300"
              >
                Unsubscribe
              </button>
            </form>
          </>
        ) : (
          <>
            <h1 className="font-serif text-4xl md:text-5xl mb-6">This link isn&rsquo;t valid.</h1>
            <p className="text-primary-fixed-dim mb-10 leading-relaxed">
              Please use the unsubscribe link from your most recent email, or write to us at info@mentormyboard.com
              and we&rsquo;ll remove you.
            </p>
          </>
        )}

        <Link href="/" className="text-sm uppercase tracking-[0.15em] text-secondary hover:text-white transition-colors">
          Return home
        </Link>
      </div>
    </div>
  );
}
