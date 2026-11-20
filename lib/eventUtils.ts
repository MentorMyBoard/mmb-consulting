/**
 * Pure helpers for the Events feature — safe to import from both client
 * and server code (no database or Node-only imports here).
 *
 * Media is never uploaded to our own storage: photos are Google Drive file
 * links and videos are YouTube links, so pages stay light and the database
 * only ever stores short URLs.
 */

const IST_TIME_ZONE = 'Asia/Kolkata';

// ---- Slugs ----

/** "Board Summit 2026 — Mumbai" → "board-summit-2026-mumbai". Used as the event page URL. */
export function slugify(input: string): string {
  const slug = input
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '');
  return slug || 'event';
}

// ---- Google Drive photos ----

const DRIVE_HOSTS = ['drive.google.com', 'docs.google.com', 'lh3.googleusercontent.com'];

/**
 * File id from any common Google Drive share link:
 *   https://drive.google.com/file/d/<id>/view?usp=sharing
 *   https://drive.google.com/open?id=<id>
 *   https://drive.google.com/uc?id=<id>&export=view
 *   https://lh3.googleusercontent.com/d/<id>
 * Folder links return null — each photo needs its own file link.
 */
export function driveFileId(link: string): string | null {
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    return null;
  }
  if (!DRIVE_HOSTS.includes(url.hostname)) return null;
  if (url.pathname.includes('/folders/')) return null;

  const fromPath = url.pathname.match(/\/d\/([\w-]{10,})/);
  if (fromPath) return fromPath[1];

  const fromQuery = url.searchParams.get('id');
  if (fromQuery && /^[\w-]{10,}$/.test(fromQuery)) return fromQuery;

  return null;
}

/** Drive's resized-thumbnail endpoint — serves a compressed image at the requested width. */
export function driveImageUrl(link: string, width = 1600): string | null {
  const id = driveFileId(link);
  return id ? `https://drive.google.com/thumbnail?id=${id}&sz=w${width}` : null;
}

export function isDriveFolderLink(link: string): boolean {
  return /drive\.google\.com\/.*\/folders\//.test(link);
}

// ---- YouTube videos ----

const YOUTUBE_HOSTS = [
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'www.youtube-nocookie.com',
  'youtube-nocookie.com',
];

/** Video id from watch, youtu.be, shorts, live and embed links. */
export function youtubeId(link: string): string | null {
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    return null;
  }
  if (!YOUTUBE_HOSTS.includes(url.hostname)) return null;

  const fromQuery = url.searchParams.get('v');
  if (fromQuery && /^[\w-]{11}$/.test(fromQuery)) return fromQuery;

  const fromPath =
    url.hostname === 'youtu.be'
      ? url.pathname.match(/^\/([\w-]{11})/)
      : url.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]{11})/);
  return fromPath ? fromPath[1] : null;
}

export function youtubeThumbnailUrl(id: string): string {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

export function youtubeEmbedUrl(id: string): string {
  return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`;
}

// ---- Highlights ----

/**
 * A highlight line is either plain text ("Launched the governance charter")
 * or "value | label" ("120+ | Directors and CXOs attended"), which renders
 * as a stat card.
 */
export function parseHighlight(line: string): { value?: string; label: string } {
  const pipe = line.indexOf('|');
  if (pipe === -1) return { label: line.trim() };
  const value = line.slice(0, pipe).trim();
  const label = line.slice(pipe + 1).trim();
  return value && label ? { value, label } : { label: (value || label).trim() };
}

// ---- Dates ----

/** 'YYYY-MM-DD' (an IST calendar day) → Date at IST midnight. */
export function eventDateFromInput(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00.000+05:30`);
}

/** Date or ISO string → 'YYYY-MM-DD' in IST, for <input type="date">. */
export function eventDateToInput(value: Date | string): string {
  return new Date(value).toLocaleDateString('en-CA', { timeZone: IST_TIME_ZONE });
}

export function formatEventDate(value: Date | string): string {
  return new Date(value).toLocaleDateString('en-IN', {
    timeZone: IST_TIME_ZONE,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/** Calendar-leaf parts for the date badge on event cards. */
export function eventDateParts(value: Date | string): { day: string; month: string; year: string } {
  const d = new Date(value);
  const opts = { timeZone: IST_TIME_ZONE } as const;
  return {
    day: d.toLocaleDateString('en-IN', { ...opts, day: '2-digit' }),
    month: d.toLocaleDateString('en-IN', { ...opts, month: 'short' }),
    year: d.toLocaleDateString('en-IN', { ...opts, year: 'numeric' }),
  };
}
