'use client';

import Link from 'next/link';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import { StarDisplay } from '@/components/events/StarDisplay';
import { driveImageUrl, eventDateParts } from '@/lib/eventUtils';
import type { EventCardDTO } from '@/lib/types';

const FALLBACK_COVER = '/events/events-hero.webp';
const MAX_TILT = 9;
const SPRING = { stiffness: 260, damping: 22 };

/**
 * Event card with crystal-faceted corners. On hover it tilts toward the
 * pointer in 3D, a light glare follows the cursor across the glass, the
 * faceted edge lights up in a prism gradient, and the cover photo drifts
 * against the tilt for depth.
 */
export function EventCard({ event }: { event: EventCardDTO }) {
  const reduceMotion = useReducedMotion();

  // Pointer position within the card, 0..1 on each axis (0.5 = centre).
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const hover = useMotionValue(0);

  const rotateX = useSpring(useTransform(py, [0, 1], [MAX_TILT, -MAX_TILT]), SPRING);
  const rotateY = useSpring(useTransform(px, [0, 1], [-MAX_TILT, MAX_TILT]), SPRING);
  const lift = useSpring(useTransform(hover, [0, 1], [0, -8]), SPRING);
  const imageX = useSpring(useTransform(px, [0, 1], [10, -10]), SPRING);
  const imageY = useSpring(useTransform(py, [0, 1], [8, -8]), SPRING);

  const glareX = useTransform(px, (v) => `${v * 100}%`);
  const glareY = useTransform(py, (v) => `${v * 100}%`);
  const glare = useMotionTemplate`radial-gradient(circle at ${glareX} ${glareY}, rgb(255 255 255 / 0.55), transparent 42%)`;
  const prismShift = useTransform(px, (v) => `${v * 100}% 50%`);

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    if (reduceMotion) return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width);
    py.set((e.clientY - r.top) / r.height);
  }

  function handleEnter() {
    if (!reduceMotion) hover.set(1);
  }

  function handleLeave() {
    px.set(0.5);
    py.set(0.5);
    hover.set(0);
  }

  const cover =
    (event.coverImage && driveImageUrl(event.coverImage, 900)) ||
    (event.photos[0] && driveImageUrl(event.photos[0], 900)) ||
    FALLBACK_COVER;
  const date = eventDateParts(event.eventDate);

  return (
    <Link
      href={`/events/${event.slug}`}
      className="group block h-full rounded-sm outline-none [filter:drop-shadow(0_18px_28px_rgb(12_24_58/0.14))] hover:[filter:drop-shadow(0_30px_40px_rgb(12_24_58/0.24))] focus-visible:ring-2 focus-visible:ring-secondary transition-[filter] duration-500"
      aria-label={`${event.title} — read the event story`}
    >
      <motion.div
        onMouseMove={handleMove}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        style={{ rotateX, rotateY, y: lift, transformPerspective: 1000 }}
        className="facet relative h-full p-px bg-gradient-to-br from-white via-outline-variant to-white"
      >
        {/* Prism edge — revealed on hover, shifts hue with the pointer */}
        <motion.div
          className="facet absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-[length:220%_100%] bg-[linear-gradient(115deg,rgb(var(--md-sys-color-secondary)),rgb(129_140_248),rgb(56_189_248),rgb(var(--md-sys-color-secondary)))]"
          style={{ backgroundPosition: prismShift }}
          aria-hidden="true"
        />

        <div className="facet relative flex h-full flex-col overflow-hidden bg-gradient-to-br from-white/[0.97] to-white/[0.9] backdrop-blur-xl shadow-[inset_0_1px_0_white]">
          {/* Cover */}
          <div className="relative aspect-[16/10] overflow-hidden bg-primary">
            <motion.img
              src={cover}
              alt=""
              loading="lazy"
              style={{ x: imageX, y: imageY }}
              className="absolute -inset-3 h-[calc(100%+1.5rem)] w-[calc(100%+1.5rem)] max-w-none object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-primary/70 via-primary/10 to-transparent" aria-hidden="true" />

            {/* Calendar-leaf date badge */}
            <div className="glass-dark facet-sm absolute left-4 top-4 flex flex-col items-center px-3 py-2 text-white leading-none">
              <span className="font-serif text-2xl">{date.day}</span>
              <span className="mt-1 text-[10px] uppercase tracking-[0.2em] text-secondary-fixed">
                {date.month} {date.year}
              </span>
            </div>

            {event.category && (
              <span className="glass-dark absolute right-4 top-4 rounded-full px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-white">
                {event.category}
              </span>
            )}
          </div>

          {/* Body */}
          <div className="relative flex flex-1 flex-col gap-4 p-7">
            <h3 className="font-serif text-2xl leading-snug text-primary group-hover:text-primary/90">{event.title}</h3>
            <p className="line-clamp-3 font-light leading-relaxed text-on-surface-variant">{event.shortDescription}</p>

            <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/70 pt-4 text-sm">
              {event.location ? (
                <span className="flex min-w-0 items-center gap-1.5 text-on-surface-variant">
                  <span className="material-symbols-outlined text-base text-secondary" aria-hidden="true">location_on</span>
                  <span className="truncate">{event.location}</span>
                </span>
              ) : (
                <span />
              )}
              {event.averageRating !== null && (
                <span className="flex items-center gap-1.5 text-on-surface-variant">
                  <StarDisplay rating={event.averageRating} size={14} />
                  <span className="text-xs">({event.reviewCount})</span>
                </span>
              )}
            </div>

            <span className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
              Read the story
              <span className="h-px w-6 bg-secondary transition-all duration-500 group-hover:w-14" aria-hidden="true" />
            </span>
          </div>

          {/* Cursor glare */}
          <motion.div
            className="pointer-events-none absolute inset-0 opacity-0 mix-blend-soft-light transition-opacity duration-300 group-hover:opacity-100"
            style={{ backgroundImage: glare }}
            aria-hidden="true"
          />
        </div>
      </motion.div>
    </Link>
  );
}
