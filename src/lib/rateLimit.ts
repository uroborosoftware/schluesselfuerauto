/**
 * Dependency-free sliding-window rate limiter backed by Upstash Redis REST.
 *
 * Works on Vercel serverless/edge without a client library. If the Upstash
 * environment variables are absent it fails OPEN (allows the request) so that
 * a missing config never takes the site down — check `configured` if you need
 * to know whether limiting is actually active.
 *
 * Env vars (Vercel → Storage → Upstash Redis wires these up automatically):
 *   KV_REST_API_URL / UPSTASH_REDIS_REST_URL
 *   KV_REST_API_TOKEN / UPSTASH_REDIS_REST_TOKEN
 */
import { t } from '@/i18n';


// Vercel's Upstash integration may add a prefix (storage_), like Supabase's.
const REST_URL =
  process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || process.env.storage_KV_REST_API_URL || '';
const REST_TOKEN =
  process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || process.env.storage_KV_REST_API_TOKEN || '';

export const rateLimitConfigured = Boolean(REST_URL && REST_TOKEN);

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  limit: number;
  /** True when limiting could not run (no config / upstream error) and we allowed through. */
  degraded: boolean;
}

/**
 * The caller's IP. Cloudflare's own header first: it appends to an
 * X-Forwarded-For the visitor sent, so the first entry there can be made up.
 * Falls back to a constant so a missing header cannot bypass the limiter.
 */
export function getClientIp(request: Request): string {
  const cf = request.headers.get('cf-connecting-ip')?.trim();
  if (cf) return cf;
  const fwd = request.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0]!.trim();
  return request.headers.get('x-real-ip') || 'unknown';
}

async function redis(command: (string | number)[]): Promise<unknown> {
  const res = await fetch(REST_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${REST_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(command),
    cache: 'no-store',
    signal: AbortSignal.timeout(2000),
  });
  if (!res.ok) throw new Error(`Upstash ${res.status}`);
  const json = (await res.json()) as { result?: unknown };
  return json.result;
}

/**
 * Fixed-window counter. `key` should identify both the route and the caller,
 * e.g. `leads:1.2.3.4`. Window is in seconds.
 */
export async function rateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  if (!rateLimitConfigured) {
    return { ok: true, remaining: limit, limit, degraded: true };
  }

  try {
    const bucket = Math.floor(Date.now() / 1000 / windowSeconds);
    const redisKey = `rl:${key}:${bucket}`;

    const count = Number(await redis(['INCR', redisKey]));
    if (count === 1) {
      // First hit in this window — set the TTL so the key cleans itself up.
      await redis(['EXPIRE', redisKey, windowSeconds]);
    }

    return {
      ok: count <= limit,
      remaining: Math.max(0, limit - count),
      limit,
      degraded: false,
    };
  } catch {
    // Upstream problem — allow the request rather than blocking real customers.
    return { ok: true, remaining: limit, limit, degraded: true };
  }
}

/** Standard 429 response with a Retry-After hint. */
export function tooManyRequests(windowSeconds: number): Response {
  return new Response(
    JSON.stringify({ error: t('api.tooMany') }),
    {
      status: 429,
      headers: {
        'Content-Type': 'application/json',
        'Retry-After': String(windowSeconds),
      },
    }
  );
}
