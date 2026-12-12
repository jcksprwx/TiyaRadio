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

const AKASHVANI_PAGE_URL = 'https://akashvani.gov.in/radio/live.php';

const ASSAM_CITIES = [
  'Guwahati',
  'Dibrugarh',
  'Silchar',
  'Kokrajhar',
  'Jorhat',
  'Haflong',
  'Diphu',
  'Tezpur',
  'Nagaon',
  'Dhubri',
  'Goalpara',
  'Tinsukia',
  'Barpeta',
  'Karimganj',
  'Lakhimpur',
];

function detectRegionAndCity(name: string): {
  region: string;
  city?: string;
  extraGenres: string[];
} {
  const lower = name.toLowerCase();
  for (const city of ASSAM_CITIES) {
    if (lower.includes(city.toLowerCase())) {
      return {
        region: 'Assam',
        city,
        extraGenres: ['assam', 'assamese'],
      };
    }
  }
  if (lower.includes('assam')) {
    return { region: 'Assam', extraGenres: ['assam', 'assamese'] };
  }
  return { region: 'Akashvani Network', extraGenres: [] };
}

/**
 * Parses official Akashvani channel definitions from akashvani.gov.in/radio/live.php.
 * Skips commented-out `//live_url` lines and normalizes each active channel.
 */
export function parseAkashvaniHtml(html: string): RadioStation[] {
  const stations: RadioStation[] = [];
  const seenIds = new Set<string>();

  // Match each channel block `'123': { ... }`
  const blockRegex = /'(\d+)':\s*\{([^}]+)\}/g;
  let match: RegExpExecArray | null;

  while ((match = blockRegex.exec(html)) !== null) {
    const channelId = match[1];
    const body = match[2];

    const nameMatch = body.match(/name:\s*'([^']+)'/);
    const imageMatch = body.match(/image:\s*'([^']+)'/);
    // Only match uncommented live_url lines
    const urlMatch = body.match(/(?:^|\n)[ \t]*live_url:\s*'([^']+)'/);

    if (!nameMatch || !urlMatch) continue;

    const name = sanitizeText(nameMatch[1], 160);
    const streamUrl = sanitizeExternalUrl(urlMatch[1]);
    if (!name || !streamUrl) continue;

    const id = `ak:${channelId}`;
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    const favicon = imageMatch ? sanitizeArtworkUrl(imageMatch[1]) : undefined;
    const isHls = streamUrl.toLowerCase().includes('.m3u8');
    const { region, city, extraGenres } = detectRegionAndCity(name);

    stations.push({
      id,
      provider: 'akashvani',
      providerStationId: channelId,
      name,
      country: 'India',
      countryCode: 'IN',
      city,
      region,
      language: extraGenres.length > 0 ? ['assamese', 'hindi'] : ['hindi', 'regional'],
      genres: ['akashvani', 'public radio', 'india', ...extraGenres],
      favicon,
      website: AKASHVANI_PAGE_URL,
      homepage: AKASHVANI_PAGE_URL,
      streamUrl,
      streamUrlResolved: streamUrl,
      codec: 'AAC',
      isHls,
      votes: 1000,
      lastCheckOk: true,
    });
  }

  return stations;
}

export class AkashvaniProvider implements IRadioProvider {
  public readonly id = 'akashvani' as const;
  public readonly name = 'Akashvani (All India Radio)';

  private cache: { stations: RadioStation[]; fetchedAt: number } | null = null;
  private readonly cacheTtlMs = 1000 * 60 * 15;

  async getAllStations(signal?: AbortSignal): Promise<RadioStation[]> {
    if (this.cache && Date.now() - this.cache.fetchedAt < this.cacheTtlMs) {
      return this.cache.stations;
    }

    // 1. Try Cloudflare Pages Function endpoint
    try {
      const res = await fetch('/api/radio/akashvani?v=2', {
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
          this.cache = { stations: json.data, fetchedAt: Date.now() };
          return json.data;
        }
      }
    } catch {
      // Fall through to Vite dev proxy
    }

    // 2. Fallback to Vite dev proxy (/akashvani-proxy)
    try {
      const res = await fetch('/akashvani-proxy', { signal });
      if (!res.ok) return [];
      const html = await res.text();
      const parsed = parseAkashvaniHtml(html);
      if (parsed.length > 0) {
        this.cache = { stations: parsed, fetchedAt: Date.now() };
      }
      return parsed;
    } catch {
      return [];
    }
  }

  async searchStations(
    params: StationSearchParams,
    signal?: AbortSignal,
  ): Promise<ProviderSearchResult> {
    const all = await this.getAllStations(signal);
    const q = params.query?.trim().toLowerCase();
    const countryCode = params.countryCode?.trim().toUpperCase();
    const country = params.country?.trim().toLowerCase();

    if (countryCode && countryCode !== 'IN') {
      return { stations: [], total: 0, provider: this.id };
    }
    if (country && country !== 'india') {
      return { stations: [], total: 0, provider: this.id };
    }

    let filtered = all;
    const cityFilter = params.city?.trim().toLowerCase();
    if (cityFilter) {
      filtered = filtered.filter(
        (s) =>
          s.region?.toLowerCase() === cityFilter ||
          s.city?.toLowerCase() === cityFilter,
      );
    }
    if (q) {
      const normalizedQ = q.replace(/\bair\b/g, 'akashvani').trim();
      filtered = filtered.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(normalizedQ) ||
          s.region?.toLowerCase().includes(q) ||
          s.city?.toLowerCase().includes(q) ||
          s.genres?.some((g) => g.includes(q)),
      );
    }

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
    return all.find((s) => s.providerStationId === providerStationId) ?? null;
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
