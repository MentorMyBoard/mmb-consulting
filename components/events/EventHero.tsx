/**
 * Shared hero for the Events pages: a photo under a deep navy fade, gem
 * shards for depth, and an angled bottom edge that cuts into the next
 * section. Server component — the text is visible without JavaScript.
 */
import { CrystalShards } from '@/components/events/CrystalShards';

export function EventHero({
  imageUrl,
  imageAlt = '',
  children,
  size = 'lg',
}: {
  imageUrl: string;
  imageAlt?: string;
  children: React.ReactNode;
  size?: 'lg' | 'md';
}) {
  return (
    <section
      className={`hero-facet-edge relative isolate z-10 flex items-end overflow-hidden bg-primary ${
        size === 'lg' ? 'min-h-[620px] md:min-h-[min(78vh,780px)]' : 'min-h-[560px] md:min-h-[min(70vh,700px)]'
      }`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageUrl}
        alt={imageAlt}
        className="absolute inset-0 -z-20 h-full w-full object-cover"
        fetchPriority="high"
      />
      <div
        className="absolute inset-0 -z-10 bg-gradient-to-t from-primary via-primary/80 to-primary/45"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 -z-10 bg-[radial-gradient(60rem_30rem_at_85%_20%,rgb(var(--md-sys-color-secondary)/0.22),transparent_60%)]"
        aria-hidden="true"
      />
      <CrystalShards tone="dark" />

      <div className="relative w-full max-w-7xl mx-auto px-8 md:px-16 pt-36 pb-28 md:pb-36">{children}</div>
    </section>
  );
}
