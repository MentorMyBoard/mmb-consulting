/**
 * Rate limiting for API endpoints and the admin login.
 *
 * Preferred backend: Upstash Redis (shared across every serverless instance).
 * Fallback: in-memory sliding window. On Vercel each instance has its own
 * memory and instances come and go, so the fallback barely slows a bot down —
 * set UPSTASH_REDIS_REST_URL / _TOKEN in production.
 *
 * Public API:
 *   await rateLimit(identifier, policy?)   — count one request, report whether it is allowed
 *   await isRateLimited(identifier, policy) — check without counting (for login lockout)
 */
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

type RateLimitResult = {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number; // ms epoch
};

/** A named limit: `limit` requests per `windowSeconds` per identifier. */
export type RateLimitPolicy = { name: string; limit: number; windowSeconds: number };

/** Form submissions (contact, newsletter, IPO lead, event review): 5 per 10 minutes. */
export const FORM_POLICY: RateLimitPolicy = { name: 'form', limit: 5, windowSeconds: 600 };

/**
 * Analytics pings (page views, popup clicks): generous, because a whole
 * office can share one IP address and a visitor may open many pages.
 */
export const ANALYTICS_POLICY: RateLimitPolicy = { name: 'analytics', limit: 120, windowSeconds: 600 };

/** Failed admin logins: 10 per 15 minutes before the IP is locked out. */
export const ADMIN_LOGIN_POLICY: RateLimitPolicy = { name: 'admin-login', limit: 10, windowSeconds: 900 };

const UPSTASH_URL = process.env.UPSTASH_REDIS_REST_URL;
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;

const redis = UPSTASH_URL && UPSTASH_TOKEN ? new Redis({ url: UPSTASH_URL, token: UPSTASH_TOKEN }) : null;

if (!redis && process.env.NODE_ENV === 'production') {
  console.warn('[rate-limit] Upstash is not configured — falling back to per-instance memory limits.');
}

const upstashLimiters = new Map<string, Ratelimit>();

function upstashLimiter(policy: RateLimitPolicy): Ratelimit | null {
  if (!redis) return null;
  let limiter = upstashLimiters.get(policy.name);
  if (!limiter) {
    limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(policy.limit, `${policy.windowSeconds} s`),
      analytics: true,
      prefix: `mmb:${policy.name}`,
    });
    upstashLimiters.set(policy.name, limiter);
  }
  return limiter;
}

// ---- In-memory fallback ----
type Bucket = { count: number; resetAt: number };
const memoryStore = new Map<string, Bucket>();

function memoryBucket(key: string, policy: RateLimitPolicy, now: number): Bucket | undefined {
  const bucket = memoryStore.get(key);
  if (!bucket || bucket.resetAt < now) return undefined;
  return bucket;
}

function memoryRateLimit(identifier: string, policy: RateLimitPolicy): RateLimitResult {
  const now = Date.now();
  const key = `${policy.name}:${identifier}`;
  const bucket = memoryBucket(key, policy, now) ?? { count: 0, resetAt: now + policy.windowSeconds * 1000 };
  bucket.count += 1;
  memoryStore.set(key, bucket);
  return {
    success: bucket.count <= policy.limit,
    limit: policy.limit,
    remaining: Math.max(0, policy.limit - bucket.count),
    reset: bucket.resetAt,
  };
}

// Cleanup expired in-memory buckets every 5 minutes to avoid leaks.
if (typeof setInterval !== 'undefined' && !redis) {
  setInterval(() => {
    const now = Date.now();
    for (const [k, v] of memoryStore.entries()) {
      if (v.resetAt < now) memoryStore.delete(k);
    }
  }, 5 * 60 * 1000).unref?.();
}

/** Count one request against `policy` and report whether it is allowed. */
export async function rateLimit(identifier: string, policy: RateLimitPolicy = FORM_POLICY): Promise<RateLimitResult> {
  const limiter = upstashLimiter(policy);
  if (limiter) {
    try {
      const r = await limiter.limit(identifier);
      return { success: r.success, limit: r.limit, remaining: r.remaining, reset: r.reset };
    } catch (err) {
      // A Redis outage must not take the forms down with it.
      console.error('[rate-limit] Upstash error, using memory fallback:', err);
    }
  }
  return memoryRateLimit(identifier, policy);
}

/** True when `identifier` has used up `policy` — checks without counting a request. */
export async function isRateLimited(identifier: string, policy: RateLimitPolicy): Promise<boolean> {
  const limiter = upstashLimiter(policy);
  if (limiter) {
    try {
      const { remaining } = await limiter.getRemaining(identifier);
      return remaining <= 0;
    } catch (err) {
      console.error('[rate-limit] Upstash error, using memory fallback:', err);
    }
  }
  const bucket = memoryBucket(`${policy.name}:${identifier}`, policy, Date.now());
  return !!bucket && bucket.count >= policy.limit;
}

/** Extract client IP from a Next.js request — works behind Vercel proxy. */
export function getClientIp(req: Request): string {
  const real = req.headers.get('x-real-ip');
  if (real) return real.trim();
  const xff = req.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0]!.trim();
  return 'anonymous';
}
