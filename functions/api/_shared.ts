import type { Env } from '../_middleware';
import type { RadioStation } from '../../src/types/radio';
import {
  normalizeRadioBrowserStation,
  type RawRadioBrowserStation,
} from '../../src/services/providers/RadioBrowserProvider';

const RADIO_BROWSER_SERVERS = [
  'https://de1.api.radio-browser.info',
  'https://fi1.api.radio-browser.info',
  'https://nl1.api.radio-browser.info',
];

export function jsonOk<T>(
  data: T,
  meta?: Record<string, unknown>,
  cacheSeconds = 0,
): Response {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Cache-Control':
      cacheSeconds > 0
        ? `public, max-age=${cacheSeconds}, s-maxage=${cacheSeconds}`
        : 'no-store',
  };

  return new Response(
    JSON.stringify({
      success: true,
      data,
      ...(meta ? { meta } : {}),
    }),
    { status: 200, headers },
  );
}

export function jsonError(
  status: number,
  code: string,
  message: string,
): Response {
  return new Response(
    JSON.stringify({
      success: false,
      data: null,
      error: { code, message },
    }),
    {
      status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'no-store',
      },
    },
  );
}

export function sanitizeParam(
  value: string | null,
  maxLength = 100,
): string | undefined {
  if (!value) return undefined;
  // eslint-disable-next-line no-control-regex
  const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!cleaned) return undefined;
  return cleaned.slice(0, maxLength);
}

export function parsePositiveInt(
  value: string | null,
  fallback: number,
  min = 1,
  max = 100,
): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

export async function fetchRadioBrowser<T>(
  path: string,
  env: Env,
  timeoutMs = 7000,
): Promise<T> {
  const userAgent =
    env.RADIO_BROWSER_USER_AGENT || 'TiyaRadio/1.0 (+https://tiya-radio.pages.dev)';

  let lastError: unknown;
  for (let i = 0; i < RADIO_BROWSER_SERVERS.length; i++) {
    const base = RADIO_BROWSER_SERVERS[i];
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(`${base}${path}`, {
        headers: {
          Accept: 'application/json',
          'User-Agent': userAgent,
        },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return (await res.json()) as T;
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Radio Browser upstream unavailable');
}

export function normalizeStations(raw: RawRadioBrowserStation[]): RadioStation[] {
  return raw.map(normalizeRadioBrowserStation);
}

export async function withEdgeCache(
  request: Request,
  cacheSeconds: number,
  handler: () => Promise<Response>,
): Promise<Response> {
  const cacheStorage =
    typeof caches !== 'undefined'
      ? (caches as unknown as { default?: Cache }).default
      : undefined;

  if (cacheStorage && request.method === 'GET' && cacheSeconds > 0) {
    const cached = await cacheStorage.match(request);
    if (cached) return cached;
  }

  const response = await handler();

  // Never cache failed responses
  if (
    cacheStorage &&
    request.method === 'GET' &&
    cacheSeconds > 0 &&
    response.ok
  ) {
    await cacheStorage.put(request, response.clone());
  }

  return response;
}
