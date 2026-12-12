/**
 * Security utilities for validating and sanitizing untrusted third-party
 * radio station metadata (names, URLs, artwork, tags).
 */

const ALLOWED_WEB_PROTOCOLS = new Set(['http:', 'https:']);

export function sanitizeText(value: unknown, maxLength = 240): string {
  if (typeof value !== 'string') return '';
  // Strip control characters and collapse excessive whitespace
  const cleaned = value
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length > maxLength ? cleaned.slice(0, maxLength) : cleaned;
}

export function sanitizeExternalUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;

  try {
    const parsed = new URL(trimmed);
    if (!ALLOWED_WEB_PROTOCOLS.has(parsed.protocol)) {
      return undefined;
    }
    return parsed.toString();
  } catch {
    return undefined;
  }
}

export function sanitizeArtworkUrl(value: unknown): string | undefined {
  const url = sanitizeExternalUrl(value);
  if (!url) return undefined;
  // Block data: or javascript: (already blocked by ALLOWED_WEB_PROTOCOLS)
  return url;
}

export function isInsecureHttpUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function normalizeTagList(input: unknown, maxItems = 8): string[] {
  if (!input) return [];
  const rawList = Array.isArray(input)
    ? input
    : typeof input === 'string'
      ? input.split(',')
      : [];

  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of rawList) {
    const cleaned = sanitizeText(item, 48).toLowerCase();
    if (cleaned && !seen.has(cleaned)) {
      seen.add(cleaned);
      result.push(cleaned);
      if (result.length >= maxItems) break;
    }
  }
  return result;
}
