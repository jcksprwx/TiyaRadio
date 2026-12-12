import type {
  CountryInfo,
  GenreInfo,
  LanguageInfo,
  RadioStation,
  StationSearchParams,
} from '@/types/radio';
import {
  sanitizeArtworkUrl,
  sanitizeExternalUrl,
  sanitizeText,
} from '../../utils/sanitize';
import type { IRadioProvider, ProviderSearchResult } from './types';

const BASE_URL = 'https://onlineradiofm.in';

export function parseOnlineRadioFmIndex(html: string): RadioStation[] {
  const stations: RadioStation[] = [];
  const seen = new Set<string>();

  const cardRegex =
    /<a\s+href="(?:\/)?stations\/([a-zA-Z0-9_-]+)"\s+title="([^"]+)"[^>]*>[\s\S]*?<img\s+src="([^"]+)"/gi;
  let match: RegExpExecArray | null;

  while ((match = cardRegex.exec(html)) !== null) {
    const slug = sanitizeText(match[1], 80);
    const name = sanitizeText(match[2], 160);
    const imgPath = match[3]?.trim();

    if (!slug || !name || seen.has(slug)) continue;
    seen.add(slug);

    const faviconUrl = imgPath
      ? imgPath.startsWith('http')
        ? sanitizeArtworkUrl(imgPath)
        : sanitizeArtworkUrl(`${BASE_URL}/${imgPath.replace(/^\/+/, '')}`)
      : undefined;

    stations.push({
      id: `orf:${slug}`,
      provider: 'online-radio-fm',
      providerStationId: slug,
      name,
      country: 'India',
      countryCode: 'IN',
      region: 'India FM',
      genres: ['indian', 'fm'],
      favicon: faviconUrl,
      website: `${BASE_URL}/stations/${slug}`,
      homepage: `${BASE_URL}/stations/${slug}`,
      votes: 500,
    });
  }

  return stations;
}

export function parseOnlineRadioFmStream(html: string): string | undefined {
  const fileMatch = html.match(/var\s+FILE\s*=\s*["']([^"']+)["']/i);
  if (fileMatch?.[1]) {
    return sanitizeExternalUrl(fileMatch[1]);
  }
  const sourceMatch = html.match(/<source[^>]+src=["']([^"']+)["']/i);
  if (sourceMatch?.[1]) {
    return sanitizeExternalUrl(sourceMatch[1]);
  }
  return undefined;
}

export class OnlineRadioFmProvider implements IRadioProvider {
  public readonly id = 'online-radio-fm' as const;
  public readonly name = 'OnlineRadioFM.in';

  private indexCache: { stations: RadioStation[]; fetchedAt: number } | null = null;
  private streamCache = new Map<string, string>();
  private readonly cacheTtlMs = 1000 * 60 * 30;

  async getAllStations(signal?: AbortSignal): Promise<RadioStation[]> {
    if (
      this.indexCache &&
      Date.now() - this.indexCache.fetchedAt < this.cacheTtlMs
    ) {
      return this.indexCache.stations;
    }

    // 1. Try Cloudflare Pages Function
    try {
      const res = await fetch('/api/radio/onlineradiofm', {
        headers: { Accept: 'application/json' },
        signal,
      });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const json = (await res.json()) as {
          success: boolean;
          data?: RadioStation[];
        };
        if (json.success && Array.isArray(json.data)) {
          this.indexCache = { stations: json.data, fetchedAt: Date.now() };
          return json.data;
        }
      }
    } catch {
      // Fall through to Vite dev proxy
    }

    // 2. Fallback to Vite dev proxy
    try {
      const res = await fetch('/onlineradiofm-proxy/', { signal });
      if (!res.ok) return [];
      const html = await res.text();
      const parsed = parseOnlineRadioFmIndex(html);
      if (parsed.length > 0) {
        this.indexCache = { stations: parsed, fetchedAt: Date.now() };
      }
      return parsed;
    } catch {
      return [];
    }
  }

  async resolveStreamUrl(
    slug: string,
    signal?: AbortSignal,
  ): Promise<string | undefined> {
    const cached = this.streamCache.get(slug);
    if (cached) return cached;

    // 1. Try Cloudflare Pages Function
    try {
      const res = await fetch(
        `/api/radio/onlineradiofm?slug=${encodeURIComponent(slug)}`,
        { headers: { Accept: 'application/json' }, signal },
      );
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const json = (await res.json()) as {
          success: boolean;
          data?: { streamUrl?: string };
        };
        if (json.success && json.data?.streamUrl) {
          this.streamCache.set(slug, json.data.streamUrl);
          return json.data.streamUrl;
        }
      }
    } catch {
      // Fall through
    }

    // 2. Vite dev proxy fallback
    try {
      const res = await fetch(
        `/onlineradiofm-proxy/stations/${encodeURIComponent(slug)}`,
        { signal },
      );
      if (!res.ok) return undefined;
      const html = await res.text();
      const streamUrl = parseOnlineRadioFmStream(html);
      if (streamUrl) {
        this.streamCache.set(slug, streamUrl);
      }
      return streamUrl;
    } catch {
      return undefined;
    }
  }

  async searchStations(
    params: StationSearchParams,
    signal?: AbortSignal,
  ): Promise<ProviderSearchResult> {
    const countryCode = params.countryCode?.trim().toUpperCase();
    const country = params.country?.trim().toLowerCase();
    if (countryCode && countryCode !== 'IN') {
      return { stations: [], total: 0, provider: this.id };
    }
    if (country && country !== 'india') {
      return { stations: [], total: 0, provider: this.id };
    }

    const all = await this.getAllStations(signal);
    const q = params.query?.trim().toLowerCase();
    const filtered = q
      ? all.filter((s) => s.name.toLowerCase().includes(q))
      : all;

    const limit = params.limit ?? 30;
    const page = params.page ?? 1;
    const offset = (page - 1) * limit;

    return {
      stations: filtered.slice(offset, offset + limit),
      total: filtered.length,
      provider: this.id,
    };
  }

  async getPopularStations(
    limit = 30,
    signal?: AbortSignal,
  ): Promise<RadioStation[]> {
    const all = await this.getAllStations(signal);
    return all.slice(0, limit);
  }

  async getRecentlyChangedStations(): Promise<RadioStation[]> {
    return [];
  }

  async getStationById(
    providerStationId: string,
    signal?: AbortSignal,
  ): Promise<RadioStation | null> {
    const all = await this.getAllStations(signal);
    const base = all.find((s) => s.providerStationId === providerStationId);
    const streamUrl = await this.resolveStreamUrl(providerStationId, signal);
    if (!base && !streamUrl) return null;

    const isHls = Boolean(streamUrl?.toLowerCase().includes('.m3u8'));
    return {
      id: `orf:${providerStationId}`,
      provider: 'online-radio-fm',
      providerStationId,
      name: base?.name ?? providerStationId,
      country: 'India',
      countryCode: 'IN',
      region: 'India FM',
      favicon: base?.favicon,
      website: `${BASE_URL}/stations/${providerStationId}`,
      homepage: `${BASE_URL}/stations/${providerStationId}`,
      streamUrl,
      streamUrlResolved: streamUrl,
      isHls,
      lastCheckOk: Boolean(streamUrl),
    };
  }

  async getCountries(): Promise<CountryInfo[]> {
    return [];
  }

  async getGenres(): Promise<GenreInfo[]> {
    return [];
  }

  async getLanguages(): Promise<LanguageInfo[]> {
    return [];
  }
}
