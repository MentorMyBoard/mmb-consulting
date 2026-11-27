'use client';

import { useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Button } from '@/components/ui/Button';
import type { PublicPopupDTO, PopupPosition } from '@/lib/types';

const EASE = [0.16, 1, 0.3, 1] as const;
const DISMISSED_KEY = 'mmb-dismissed-popups';
/** Below Tailwind's `sm` breakpoint only one popup shows at a time. */
const SMALL_SCREEN_QUERY = '(max-width: 639px)';

/** Fire-and-forget — a failed ping should never affect the visitor's experience. */
function trackEvent(type: 'page_view' | 'popup_click', popupId?: string) {
  fetch('/api/analytics/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, popupId }),
    keepalive: true,
  }).catch(() => {});
}

// ---- Popups closed earlier in this browser session ----
// Kept in sessionStorage (keyed by id + version, so an edited popup shows
// again) and read through useSyncExternalStore so the server render and the
// first client render match.
const dismissedListeners = new Set<() => void>();

function subscribeDismissed(listener: () => void) {
  dismissedListeners.add(listener);
  return () => dismissedListeners.delete(listener);
}

function readDismissedRaw(): string {
  try {
    return sessionStorage.getItem(DISMISSED_KEY) ?? '[]';
  } catch {
    return '[]';
  }
}

function rememberDismissed(key: string) {
  try {
    const keys = new Set(JSON.parse(readDismissedRaw()) as string[]);
    keys.add(key);
    sessionStorage.setItem(DISMISSED_KEY, JSON.stringify([...keys]));
    dismissedListeners.forEach((l) => l());
  } catch {
    // Storage blocked — the popup is simply shown again on the next page load.
  }
}

function subscribeSmallScreen(listener: () => void) {
  const mq = window.matchMedia(SMALL_SCREEN_QUERY);
  mq.addEventListener('change', listener);
  return () => mq.removeEventListener('change', listener);
}

function dismissKey(popup: PublicPopupDTO) {
  return `${popup._id}:${popup.updatedAt}`;
}

/** Container layout + slide-in origin per screen position. */
const POSITION_CONFIG: Record<PopupPosition, { containerClass: string; initial: { x?: number; y?: number } }> = {
  'left-top': { containerClass: 'top-24 left-4 items-start', initial: { x: -80 } },
  'left-bottom': { containerClass: 'bottom-4 left-4 items-start', initial: { x: -80 } },
  'right-top': { containerClass: 'top-24 right-4 items-end', initial: { x: 80 } },
  'right-bottom': { containerClass: 'bottom-28 right-4 items-end', initial: { x: 80 } },
  'center-top': { containerClass: 'top-24 left-1/2 -translate-x-1/2 items-center', initial: { y: -80 } },
  'center-bottom': { containerClass: 'bottom-4 left-1/2 -translate-x-1/2 items-center', initial: { y: 80 } },
};

const POSITIONS: PopupPosition[] = [
  'left-top',
  'left-bottom',
  'right-top',
  'right-bottom',
  'center-top',
  'center-bottom',
];

export default function PromoPopup({ initialPopups }: { initialPopups: PublicPopupDTO[] }) {
  // Server-rendered, no client fetch — popups are visible on first paint.
  // Closed in this render tree (covers browsers where sessionStorage is blocked).
  const [closedIds, setClosedIds] = useState<Set<string>>(() => new Set());
  const dismissedRaw = useSyncExternalStore(subscribeDismissed, readDismissedRaw, () => '[]');
  const smallScreen = useSyncExternalStore(
    subscribeSmallScreen,
    () => window.matchMedia(SMALL_SCREEN_QUERY).matches,
    () => false,
  );

  function dismiss(popup: PublicPopupDTO) {
    setClosedIds((prev) => new Set(prev).add(popup._id));
    rememberDismissed(dismissKey(popup));
  }

  let dismissed: Set<string>;
  try {
    dismissed = new Set(JSON.parse(dismissedRaw) as string[]);
  } catch {
    dismissed = new Set();
  }
  const popups = initialPopups.filter((p) => !closedIds.has(p._id) && !dismissed.has(dismissKey(p)));

  // On phones, show only the newest popup so they never stack over the page.
  const visible = smallScreen ? popups.slice(0, 1) : popups;
  if (visible.length === 0) return null;

  return (
    <>
      {POSITIONS.map((position) => {
        const group = visible.filter((p) => p.position === position);
        if (group.length === 0) return null;

        const { containerClass, initial } = POSITION_CONFIG[position];

        return (
          <div
            key={position}
            // z-30: above page content, below the navbar (z-50) and the mobile
            // menu (z-40), so a popup never blocks navigation.
            className={`fixed z-30 flex flex-col gap-4 pointer-events-none max-w-[calc(100vw-2rem)] ${containerClass}`}
          >
            <AnimatePresence>
              {group.map((popup) => (
                <motion.div
                  key={popup._id}
                  initial={{ opacity: 0, ...initial }}
                  animate={{ opacity: 1, x: 0, y: 0 }}
                  exit={{ opacity: 0, ...initial, transition: { duration: 0.3 } }}
                  transition={{ duration: 0.6, ease: EASE }}
                  className="relative pointer-events-auto bg-white shadow-2xl rounded-sm overflow-hidden"
                  // Admin-set size, scaled down proportionally to fit small
                  // screens so the close button is always reachable.
                  style={{
                    width: popup.width,
                    maxWidth: 'calc(100vw - 2rem)',
                    maxHeight: 'calc(100vh - 8rem)',
                    aspectRatio: `${popup.width} / ${popup.height}`,
                  }}
                >
                  <button
                    onClick={() => dismiss(popup)}
                    aria-label="Dismiss popup"
                    className="absolute top-2 right-2 z-20 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center text-sm hover:bg-black/80 transition-colors"
                  >
                    ×
                  </button>

                  <div className="relative w-full h-full flex flex-col">
                    {/* Image doubles as a click-through target — a separate,
                        non-nested anchor from the button below, so visitors
                        have two independent ways to follow the same link. */}
                    {popup.buttonUrl ? (
                      <a
                        href={popup.buttonUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={popup.label}
                        onClick={() => trackEvent('popup_click', popup._id)}
                        className="absolute inset-0"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={popup.imageUrl}
                          alt={popup.label}
                          width={popup.width}
                          height={popup.height}
                          className="w-full h-full object-cover"
                        />
                      </a>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={popup.imageUrl}
                        alt={popup.label}
                        width={popup.width}
                        height={popup.height}
                        className="w-full h-full object-cover absolute inset-0"
                      />
                    )}

                    {popup.buttonText && popup.buttonUrl && (
                      <div className="relative z-10 mt-auto p-3 flex justify-center bg-gradient-to-t from-black/70 to-transparent pt-10">
                        <div className="border-2 border-white">
                          <Button
                            as="a"
                            href={popup.buttonUrl}
                            size="sm"
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => trackEvent('popup_click', popup._id)}
                          >
                            {popup.buttonText}
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        );
      })}
    </>
  );
}
