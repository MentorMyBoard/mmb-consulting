'use client';

import { motion } from 'framer-motion';
import { partners } from '@/content/partners';

const track = [...partners, ...partners];

export default function Partners() {
  if (partners.length === 0) return null;

  return (
    <section className="py-20 px-8 md:px-16 bg-surface border-y border-outline-variant overflow-hidden">
      <div className="max-w-7xl mx-auto mb-10 text-center">
        <p className="text-xs uppercase tracking-[0.25em] text-on-surface-variant font-semibold">
          Our Partners &amp; Associations
        </p>
      </div>

      <div className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-y-0 left-0 w-24 z-10 bg-gradient-to-r from-surface to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-24 z-10 bg-gradient-to-l from-surface to-transparent" />

        {/* The strip holds the logo list twice and is sized to its own content
            (w-max), so shifting it by -50% moves exactly one full list and the
            loop restarts seamlessly. Each copy ends with the same right padding
            as the gap between logos so the seam spacing matches. */}
        <motion.div
          className="flex w-max items-center"
          animate={{ x: ['0%', '-50%'] }}
          transition={{
            duration: partners.length * 4,
            ease: 'linear',
            repeat: Infinity,
          }}
        >
          {track.map((partner, i) => (
            <div
              key={`${partner.id}-${i}`}
              className="flex-shrink-0 w-36 h-16 mr-16 flex items-center justify-center opacity-75 hover:opacity-100 transition-all duration-500"
              aria-hidden={i >= partners.length ? true : undefined}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={partner.logoUrl}
                alt={i < partners.length ? partner.name : ''}
                title={partner.name}
                width={144}
                height={64}
                className="max-w-full max-h-full w-auto h-auto object-contain"
                loading="lazy"
                decoding="async"
              />
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
