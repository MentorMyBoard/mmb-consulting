/**
 * Signed newsletter unsubscribe links. The token is an HMAC of the email
 * address, so a link only works for the address it was sent to.
 */
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { siteConfig } from '@/content/site';

function secret(): string {
  const configured = process.env.UNSUBSCRIBE_SECRET;
  if (configured) return configured;
  // Fallback so links still work before UNSUBSCRIBE_SECRET is set. Derived
  // from an existing server-only secret; set UNSUBSCRIBE_SECRET to decouple.
  return createHash('sha256').update(`unsubscribe:${process.env.MONGODB_URI ?? 'dev'}`).digest('hex');
}

export function unsubscribeToken(email: string): string {
  return createHmac('sha256', secret()).update(email.trim().toLowerCase()).digest('base64url');
}

export function isValidUnsubscribeToken(email: string, token: string): boolean {
  const expected = Buffer.from(unsubscribeToken(email));
  const given = Buffer.from(token);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** RFC 8058 one-click endpoint for the List-Unsubscribe header (mail apps POST to it). */
export function oneClickUnsubscribeUrl(email: string): string {
  const params = new URLSearchParams({ e: email, t: unsubscribeToken(email) });
  return `${siteConfig.url}/api/newsletter/unsubscribe?${params.toString()}`;
}

/** Page where the subscriber confirms (a plain link click must not unsubscribe on its own — mail scanners follow links). */
export function unsubscribeUrl(email: string): string {
  const params = new URLSearchParams({ e: email, t: unsubscribeToken(email) });
  return `${siteConfig.url}/newsletter/unsubscribe?${params.toString()}`;
}
