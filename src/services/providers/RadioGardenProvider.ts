import type {
  CountryInfo,
  GenreInfo,
  LanguageInfo,
  PlaceInfo,
  RadioStation,
  StationSearchParams,
} from '@/types/radio';
import { isValidCoordinate } from '../../utils/geo';
import { sanitizeExternalUrl, sanitizeText } from '../../utils/sanitize';
import type { IRadioProvider, ProviderSearchResult } from './types';

interface RadioGardenPlacesResponse {
  data?: {
    list?: Array<{
      id: string;
      title: string;
      country: string;
      geo: [number, number]; // [lon, lat]
      size: number;
    }>;
  };
}

export interface RadioGardenSearchResponse {
  hits?: {
    hits?: Array<{
      _source?: {
        type?: string;
        code?: string;
        title?: string;
        subtitle?: string;
        url?: string;
        page?: {
          url?: string;
          type?: string;
          title?: string;
          subtitle?: string;
          country?: { title?: string };
          place?: { title?: string };
        };
      };
    }>;
  };
}

interface RadioGardenChannelResponse {
  data?: {
    id: string;
    title: string;
    url?: string;
    website?: string;
    country?: { title?: string };
    place?: { title?: string };
  };
}

const RADIO_GARDEN_BASE = 'https://radio.garden';

export function parseRadioGardenSearch(
  json: RadioGardenSearchResponse | null | undefined,
  limit = 20,
): RadioStation[] {
  const hits = json?.hits?.hits;
  if (!Array.isArray(hits)) return [];

  const stations: RadioStation[] = [];
  for (const hit of hits) {
    const src = hit._source;
    const itemType = src?.type || src?.page?.type;
    if (!src || itemType !== 'channel') continue;

    const rawUrl = src.page?.url || src.url;
    const urlParts = rawUrl?.split('/').filter(Boolean) ?? [];
    const channelId = urlParts[urlParts.length - 1];
    if (!channelId) continue;

    const title = sanitizeText(src.page?.title || src.title, 160);
    if (!title) continue;

    const subtitle = src.page?.subtitle || src.subtitle || '';
    const subtitleParts = subtitle.split(',').map((s) => s.trim());
    const city =
      sanitizeText(src.page?.place?.title || subtitleParts[0], 100) ||
      undefined;
    const country =
      sanitizeText(src.page?.country?.title || subtitleParts[1], 100) ||
      'Unknown';
    const countryCode = sanitizeText(src.code, 4).toUpperCase() || undefined;

    stations.push({
      id: `rg:${channelId}`,
      provider: 'radio-garden',
      providerStationId: sanitizeText(channelId, 64),
      name: title,
      country,
      countryCode,
      city,
      streamUrl: `${RADIO_GARDEN_BASE}/api/ara/content/listen/${encodeURIComponent(channelId)}/channel.mp3`,
      codec: 'MP3',
    });

    if (stations.length >= limit) break;
  }

  return stations;
}

/**
 * Optional, isolated secondary provider for Radio Garden.
 * Radio Garden endpoints are undocumented and may be rate-limited or blocked by CORS
 * in browser environments. All methods fail gracefully and never break Tiya Radio.
 */
export class RadioGardenProvider implements IRadioProvider {
  public readonly id = 'radio-garden' as const;
  public readonly name = 'Radio Garden';

  private readonly timeoutMs: number;
  private readonly enabled: boolean;

  constructor(options: { timeoutMs?: number; enabled?: boolean } = {}) {
    this.timeoutMs = options.timeoutMs ?? 4000;
    this.enabled = options.enabled ?? true;
  }

  private async fetchJson<T>(path: string, signal?: AbortSignal): Promise<T | null> {
    if (!this.enabled) return null;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);
    const onParentAbort = () => controller.abort();

    if (signal) {
      if (signal.aborted) {
        clearTimeout(timeoutId);
        return null;
      }
      signal.addEventListener('abort', onParentAbort, { once: true });
    }

    try {
      const res = await fetch(`${RADIO_GARDEN_BASE}${path}`, {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (signal) signal.removeEventListener('abort', onParentAbort);
      if (!res.ok) return null;
      return (await res.json()) as T;
    } catch {
      clearTimeout(timeoutId);
      if (signal) signal.removeEventListener('abort', onParentAbort);
      return null;
    }
  }

  async getPlaces(signal?: AbortSignal): Promise<PlaceInfo[]> {
    const json = await this.fetchJson<RadioGardenPlacesResponse>(
      '/api/ara/content/places',
      signal,
    );
    const list = json?.data?.list;
    if (!Array.isArray(list)) return [];

    return list
      .filter((p) => Array.isArray(p.geo) && isValidCoordinate(p.geo[1], p.geo[0]))
      .map((p) => ({
        id: sanitizeText(p.id, 64),
        title: sanitizeText(p.title, 120),
        country: sanitizeText(p.country, 100),
        longitude: p.geo[0],
        latitude: p.geo[1],
        stationCount: typeof p.size === 'number' ? p.size : 0,
      }));
  }

  async searchStations(
    params: StationSearchParams,
    signal?: AbortSignal,
  ): Promise<ProviderSearchResult> {
    const q = params.query?.trim();
    if (!q) {
      return { stations: [], total: 0, provider: this.id };
    }

    const json = await this.fetchJson<RadioGardenSearchResponse>(
      `/api/search?q=${encodeURIComponent(q)}`,
      signal,
    );
    const stations = parseRadioGardenSearch(json, params.limit ?? 20);

    return {
      stations,
      total: stations.length,
      provider: this.id,
    };
  }

  async getPopularStations(): Promise<RadioStation[]> {
    return [];
  }

  async getRecentlyChangedStations(): Promise<RadioStation[]> {
    return [];
  }

  async getStationById(
    providerStationId: string,
    signal?: AbortSignal,
  ): Promise<RadioStation | null> {
    const json = await this.fetchJson<RadioGardenChannelResponse>(
      `/api/ara/content/channel/${encodeURIComponent(providerStationId)}`,
      signal,
    );
    const d = json?.data;
    if (!d?.id) return null;

    return {
      id: `rg:${d.id}`,
      provider: 'radio-garden',
      providerStationId: sanitizeText(d.id, 64),
      name: sanitizeText(d.title, 160),
      country: sanitizeText(d.country?.title, 100) || 'Unknown',
      city: sanitizeText(d.place?.title, 100) || undefined,
      website: sanitizeExternalUrl(d.website),
      streamUrl: `${RADIO_GARDEN_BASE}/api/ara/content/listen/${encodeURIComponent(d.id)}/channel.mp3`,
      codec: 'MP3',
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
