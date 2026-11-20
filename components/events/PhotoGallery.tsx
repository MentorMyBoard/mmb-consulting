'use client';

import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { driveImageUrl } from '@/lib/eventUtils';

/**
 * Masonry-style photo grid from Google Drive links with a full-screen
 * lightbox (arrow keys / Esc). Thumbnails are requested at 800px wide and
 * the lightbox at 2000px, so nothing heavier than needed is downloaded.
 */
export function PhotoGallery({ photos, eventTitle }: { photos: string[]; eventTitle: string }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [broken, setBroken] = useState<Set<number>>(() => new Set());

  const visible = photos.map((link, i) => ({ link, i })).filter(({ i }) => !broken.has(i));

  const close = useCallback(() => setOpenIndex(null), []);
  const step = useCallback(
    (dir: 1 | -1) => {
      setOpenIndex((current) => {
        if (current === null) return current;
        const pos = visible.findIndex((p) => p.i === current);
        const next = visible[(pos + dir + visible.length) % visible.length];
        return next ? next.i : current;
      });
    },
    [visible],
  );

  useEffect(() => {
    if (openIndex === null) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
    }
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [openIndex, close, step]);

  if (visible.length === 0) return null;

  const position = openIndex === null ? 0 : visible.findIndex((p) => p.i === openIndex) + 1;

  return (
    <>
      <div className="columns-1 gap-5 sm:columns-2 lg:columns-3 [&>*]:mb-5">
        {visible.map(({ link, i }) => (
          <button
            key={i}
            type="button"
            onClick={() => setOpenIndex(i)}
            className="group facet-sm relative block w-full break-inside-avoid overflow-hidden bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
            aria-label={`Open photo ${visible.findIndex((p) => p.i === i) + 1} of ${visible.length}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={driveImageUrl(link, 800) ?? ''}
              alt={`${eventTitle} — photo ${i + 1}`}
              loading="lazy"
              onError={() => setBroken((prev) => new Set(prev).add(i))}
              className="w-full h-auto transition-transform duration-700 group-hover:scale-[1.04]"
            />
            <span
              className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-primary/50 via-transparent to-secondary/20 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
              aria-hidden="true"
            />
            <span
              className="material-symbols-outlined glass-dark absolute bottom-3 right-3 rounded-full p-2 text-white opacity-0 transition-all duration-500 group-hover:opacity-100"
              aria-hidden="true"
            >
              open_in_full
            </span>
          </button>
        ))}
      </div>

      <AnimatePresence>
        {openIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[300] flex items-center justify-center bg-primary/95 p-4 md:p-12"
            role="dialog"
            aria-modal="true"
            aria-label="Photo viewer"
            onClick={(e) => {
              if (e.target === e.currentTarget) close();
            }}
          >
            <motion.img
              key={openIndex}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              src={driveImageUrl(photos[openIndex], 2000) ?? ''}
              alt={`${eventTitle} — photo ${openIndex + 1}`}
              className="max-h-full max-w-full object-contain shadow-2xl"
            />

            <button
              type="button"
              onClick={close}
              aria-label="Close photo viewer"
              className="glass-dark absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full text-white hover:bg-white/20"
            >
              <span className="material-symbols-outlined" aria-hidden="true">close</span>
            </button>

            {visible.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="Previous photo"
                  className="glass-dark absolute left-3 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full text-white hover:bg-white/20"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">chevron_left</span>
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="Next photo"
                  className="glass-dark absolute right-3 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full text-white hover:bg-white/20"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">chevron_right</span>
                </button>
                <span className="absolute bottom-5 left-1/2 -translate-x-1/2 text-xs uppercase tracking-[0.2em] text-primary-fixed-dim">
                  {position} / {visible.length}
                </span>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
