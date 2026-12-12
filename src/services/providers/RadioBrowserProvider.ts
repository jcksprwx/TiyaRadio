import type {
  CountryInfo,
  GenreInfo,
  LanguageInfo,
  RadioStation,
  StationSearchParams,
} from '@/types/radio';
import { isValidCoordinate } from '../../utils/geo';
import {
  normalizeTagList,
  sanitizeArtworkUrl,
  sanitizeExternalUrl,
  sanitizeText,
} from '../../utils/sanitize';
import type { IRadioProvider, ProviderSearchResult } from './types';

export interface RawRadioBrowserStation {
  stationuuid: string;
  name: string;
  url: string;
  url_resolved?: string;
  homepage?: string;
  favicon?: string;
  tags?: string;
  country?: string;
  countrycode?: string;
  state?: string;
  language?: string;
  votes?: number;
  clickcount?: number;
  codec?: string;
  bitrate?: number;
  hls?: number;
  lastcheckok?: number;
  lastchecktime_iso8601?: string;
  geo_lat?: number | null;
  geo_long?: number | null;
}

interface RawRadioBrowserCountry {
  name: string;
  iso_3166_1: string;
  stationcount: number;
}

interface RawRadioBrowserTag {
  name: string;
  stationcount: number;
}

interface RawRadioBrowserLanguage {
  name: string;
  stationcount: number;
}

const DEFAULT_SERVERS = [
  'https://de1.api.radio-browser.info',
  'https://fi1.api.radio-browser.info',
  'https://nl1.api.radio-browser.info',
];

export interface RadioBrowserOptions {
  baseUrl?: string;
  userAgent?: string;
  timeoutMs?: number;
  maxRetries?: number;
  isServerRuntime?: boolean;
}

export function normalizeRadioBrowserStation(
  raw: RawRadioBrowserStation,
): RadioStation {
  const lat =
    typeof raw.geo_lat === 'number' && Number.isFinite(raw.geo_lat)
      ? raw.geo_lat
      : undefined;
  const lon =
    typeof raw.geo_long === 'number' && Number.isFinite(raw.geo_long)
      ? raw.geo_long
      : undefined;
  const hasCoords = isValidCoordinate(lat, lon);

  const streamUrl = sanitizeExternalUrl(raw.url_resolved || raw.url);
  const homepage = sanitizeExternalUrl(raw.homepage);
  const codec = sanitizeText(raw.codec, 24).toUpperCase() || undefined;
  const isHls = raw.hls === 1 || codec === 'HLS' || Boolean(streamUrl?.includes('.m3u8'));

  return {
    id: `rb:${raw.stationuuid}`,
    provider: 'radio-browser',
    providerStationId: sanitizeText(raw.stationuuid, 64),
    name: sanitizeText(raw.name, 160) || 'Untitled Station',
    country: sanitizeText(raw.country, 100) || 'Unknown',
    countryCode: sanitizeText(raw.countrycode, 4).toUpperCase() || undefined,
    region: sanitizeText(raw.state, 100) || undefined,
    latitude: hasCoords ? lat : undefined,
    longitude: hasCoords ? lon : undefined,
    language: normalizeTagList(raw.language, 5),
    genres: normalizeTagList(raw.tags, 8),
    favicon: sanitizeArtworkUrl(raw.favicon),
    website: homepage,
    homepage,
    streamUrl,
    streamUrlResolved: sanitizeExternalUrl(raw.url_resolved),
    codec,
    bitrate:
      typeof raw.bitrate === 'number' && raw.bitrate > 0 ? raw.bitrate : undefined,
    isHls,
    votes: typeof raw.votes === 'number' ? raw.votes : 0,
    clickCount: typeof raw.clickcount === 'number' ? raw.clickcount : 0,
    lastChecked: raw.lastchecktime_iso8601 || undefined,
    lastCheckOk: raw.lastcheckok === 1,
  };
}

export class RadioBrowserProvider implements IRadioProvider {
  public readonly id = 'radio-browser' as const;
  public readonly name = 'Radio Browser';

  private readonly servers: string[];
  private readonly userAgent: string;
  private readonly timeoutMs: number;
  private readonly maxRetries: number;
  private readonly isServerRuntime: boolean;
  private serverIndex = 0;

  constructor(options: RadioBrowserOptions = {}) {
    const configured = options.baseUrl?.trim();
    this.servers = configured
      ? [configured.replace(/\/+$/, ''), ...DEFAULT_SERVERS]
      : [...DEFAULT_SERVERS];
    this.userAgent =
      options.userAgent || 'TiyaRadio/1.0 (+https://tiya-radio.pages.dev)';
    this.timeoutMs = options.timeoutMs ?? 8000;
    this.maxRetries = options.maxRetries ?? 2;
    this.isServerRuntime = options.isServerRuntime ?? false;
  }

  private async fetchJson<T>(
    path: string,
    signal?: AbortSignal,
  ): Promise<T> {
    let lastError: unknown;

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      const base = this.servers[(this.serverIndex + attempt) % this.servers.length];
      const url = `${base}${path}`;

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);

      const onParentAbort = () => controller.abort();
      if (signal) {
        if (signal.aborted) {
          clearTimeout(timeoutId);
          throw new DOMException('Aborted', 'AbortError');
        }
        signal.addEventListener('abort', onParentAbort, { once: true });
      }

      try {
        const headers: Record<string, string> = {
          Accept: 'application/json',
        };
        if (this.isServerRuntime) {
          headers['User-Agent'] = this.userAgent;
        }

        const response = await fetch(url, {
          headers,
          signal: controller.signal,
        });

        clearTimeout(timeoutId);
        if (signal) signal.removeEventListener('abort', onParentAbort);

        if (!response.ok) {
          throw new Error(`Radio Browser HTTP ${response.status}`);
        }

        const data = (await response.json()) as T;
        this.serverIndex = (this.serverIndex + attempt) % this.servers.length;
        return data;
      } catch (err) {
        clearTimeout(timeoutId);
        if (signal) signal.removeEventListener('abort', onParentAbort);
        lastError = err;

        if (signal?.aborted) {
          throw err;
        }

        if (attempt < this.maxRetries) {
          const backoffMs = 250 * Math.pow(2, attempt);
          await new Promise((r) => setTimeout(r, backoffMs));
        }
      }
    }

    throw lastError instanceof Error
      ? lastError
      : new Error('Radio Browser request failed');
  }

  async searchStations(
    params: StationSearchParams,
    signal?: AbortSignal,
  ): Promise<ProviderSearchResult> {
    const limit = Math.min(Math.max(params.limit ?? 30, 1), 100);
    const page = Math.max(params.page ?? 1, 1);
    const offset = (page - 1) * limit;

    const sp = new URLSearchParams();
    sp.set('limit', String(limit));
    sp.set('offset', String(offset));
    sp.set('hidebroken', 'true');

    if (params.query?.trim()) {
      sp.set('name', params.query.trim());
    }
    if (params.countryCode?.trim()) {
      sp.set('countrycode', params.countryCode.trim().toUpperCase());
    } else if (params.country?.trim()) {
      sp.set('country', params.country.trim());
    }
    if (params.city?.trim()) {
      sp.set('state', params.city.trim());
    }
    if (params.language?.trim()) {
      sp.set('language', params.language.trim().toLowerCase());
    }
    if (params.genre?.trim()) {
      sp.set('tag', params.genre.trim().toLowerCase());
    }
    if (params.codec?.trim()) {
      sp.set('codec', params.codec.trim().toUpperCase());
    }
    if (params.minBitrate && params.minBitrate > 0) {
      sp.set('bitrateMin', String(params.minBitrate));
    }

    // Sort mapping
    switch (params.sort) {
      case 'name-asc':
        sp.set('order', 'name');
        sp.set('reverse', 'false');
        break;
      case 'name-desc':
        sp.set('order', 'name');
        sp.set('reverse', 'true');
        break;
      case 'bitrate':
        sp.set('order', 'bitrate');
        sp.set('reverse', 'true');
        break;
      case 'recent':
        sp.set('order', 'changetimestamp');
        sp.set('reverse', 'true');
        break;
      case 'country':
        sp.set('order', 'country');
        sp.set('reverse', 'false');
        break;
      case 'votes':
      default:
        sp.set('order', 'votes');
        sp.set('reverse', 'true');
        break;
    }

    const raw = await this.fetchJson<RawRadioBrowserStation[]>(
      `/json/stations/search?${sp.toString()}`,
      signal,
    );

    let stations = raw.map(normalizeRadioBrowserStation);

    if (params.hasLogo) {
      stations = stations.filter((s) => Boolean(s.favicon));
    }
    if (params.onlineOnly) {
      stations = stations.filter((s) => s.lastCheckOk);
    }

    return {
      stations,
      total: stations.length === limit ? offset + limit + 1 : offset + stations.length,
      provider: this.id,
    };
  }

  async getPopularStations(
    limit = 30,
    signal?: AbortSignal,
  ): Promise<RadioStation[]> {
    const safeLimit = Math.min(Math.max(limit, 1), 100);
    const raw = await this.fetchJson<RawRadioBrowserStation[]>(
      `/json/stations/search?order=votes&reverse=true&hidebroken=true&limit=${safeLimit}`,
      signal,
    );
    return raw.map(normalizeRadioBrowserStation);
  }

  async getRecentlyChangedStations(
    limit = 30,
    signal?: AbortSignal,
  ): Promise<RadioStation[]> {
    const safeLimit = Math.min(Math.max(limit, 1), 100);
    const raw = await this.fetchJson<RawRadioBrowserStation[]>(
      `/json/stations/lastchange/${safeLimit}`,
      signal,
    );
    return raw.map(normalizeRadioBrowserStation);
  }

  async getByCountryCode(
    countryCode: string,
    limit = 40,
    offset = 0,
    signal?: AbortSignal,
  ): Promise<RadioStation[]> {
    const code = encodeURIComponent(countryCode.trim().toUpperCase());
    const raw = await this.fetchJson<RawRadioBrowserStation[]>(
      `/json/stations/bycountrycodeexact/${code}?limit=${limit}&offset=${offset}&hidebroken=true&order=votes&reverse=true`,
      signal,
    );
    return raw.map(normalizeRadioBrowserStation);
  }

  async getByLanguage(
    language: string,
    limit = 40,
    offset = 0,
    signal?: AbortSignal,
  ): Promise<RadioStation[]> {
    const lang = encodeURIComponent(language.trim().toLowerCase());
    const raw = await this.fetchJson<RawRadioBrowserStation[]>(
      `/json/stations/bylanguage/${lang}?limit=${limit}&offset=${offset}&hidebroken=true&order=votes&reverse=true`,
      signal,
    );
    return raw.map(normalizeRadioBrowserStation);
  }

  async getByTag(
    tag: string,
    limit = 40,
    offset = 0,
    signal?: AbortSignal,
  ): Promise<RadioStation[]> {
    const safeTag = encodeURIComponent(tag.trim().toLowerCase());
    const raw = await this.fetchJson<RawRadioBrowserStation[]>(
      `/json/stations/bytag/${safeTag}?limit=${limit}&offset=${offset}&hidebroken=true&order=votes&reverse=true`,
      signal,
    );
    return raw.map(normalizeRadioBrowserStation);
  }

  async getStationById(
    providerStationId: string,
    signal?: AbortSignal,
  ): Promise<RadioStation | null> {
    const uuid = encodeURIComponent(providerStationId.trim());
    const raw = await this.fetchJson<RawRadioBrowserStation[]>(
      `/json/stations/byuuid/${uuid}`,
      signal,
    );
    if (!Array.isArray(raw) || raw.length === 0) return null;
    return normalizeRadioBrowserStation(raw[0]);
  }

  async getCountries(signal?: AbortSignal): Promise<CountryInfo[]> {
    const raw = await this.fetchJson<RawRadioBrowserCountry[]>(
      '/json/countries?order=stationcount&reverse=true&hidebroken=true',
      signal,
    );
    return raw
      .filter((c) => c.iso_3166_1 && c.stationcount > 0)
      .map((c) => ({
        name: sanitizeText(c.name, 100),
        code: sanitizeText(c.iso_3166_1, 4).toUpperCase(),
        stationCount: c.stationcount,
      }));
  }

  async getGenres(limit = 80, signal?: AbortSignal): Promise<GenreInfo[]> {
    const safeLimit = Math.min(Math.max(limit, 1), 200);
    const raw = await this.fetchJson<RawRadioBrowserTag[]>(
      `/json/tags?order=stationcount&reverse=true&hidebroken=true&limit=${safeLimit}`,
      signal,
    );
    return raw
      .filter((t) => t.name && t.stationcount > 0)
      .map((t) => {
        const clean = sanitizeText(t.name, 60);
        return {
          name: clean,
          slug: clean.toLowerCase(),
          stationCount: t.stationcount,
        };
      });
  }

  async getLanguages(limit = 60, signal?: AbortSignal): Promise<LanguageInfo[]> {
    const safeLimit = Math.min(Math.max(limit, 1), 150);
    const raw = await this.fetchJson<RawRadioBrowserLanguage[]>(
      `/json/languages?order=stationcount&reverse=true&hidebroken=true&limit=${safeLimit}`,
      signal,
    );
    return raw
      .filter((l) => l.name && l.stationcount > 0)
      .map((l) => ({
        name: sanitizeText(l.name, 60),
        stationCount: l.stationcount,
      }));
  }

  async reportClick(providerStationId: string): Promise<void> {
    if (!providerStationId) return;
    try {
      await this.fetchJson<unknown>(
        `/json/url/${encodeURIComponent(providerStationId)}`,
      );
    } catch {
      // Non-critical telemetry; ignore errors
    }
  }
}
