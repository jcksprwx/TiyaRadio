import type { ApiResponse } from '@/types/api';
import type {
  CountryInfo,
  GenreInfo,
  LanguageInfo,
  RadioStation,
  StationSearchParams,
} from '@/types/radio';
import { storageService } from '@/services/cache/indexedDb';
import { AkashvaniProvider } from '@/services/providers/AkashvaniProvider';
import { OnlineRadioFmProvider } from '@/services/providers/OnlineRadioFmProvider';
import { RadioBrowserProvider } from '@/services/providers/RadioBrowserProvider';
import { RadioGardenProvider } from '@/services/providers/RadioGardenProvider';
import type { ProviderSearchResult } from '@/services/providers/types';
import { deduplicateStations } from './stationNormalizer';

const radioBrowser = new RadioBrowserProvider({
  baseUrl: import.meta.env.VITE_RADIO_BROWSER_BASE_URL,
});

const radioGarden = new RadioGardenProvider({
  enabled: import.meta.env.VITE_ENABLE_RADIO_GARDEN !== 'false',
});

const akashvani = new AkashvaniProvider();
const onlineRadioFm = new OnlineRadioFmProvider();

async function tryPagesApi<T>(
  path: string,
  signal?: AbortSignal,
): Promise<ApiResponse<T> | null> {
  try {
    const res = await fetch(path, {
      headers: { Accept: 'application/json' },
      signal,
    });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      return null;
    }
    const json = (await res.json()) as ApiResponse<T>;
    if (!json.success) return null;
    return json;
  } catch {
    return null;
  }
}

export const radioService = {
  async searchStations(
    params: StationSearchParams,
    signal?: AbortSignal,
  ): Promise<ProviderSearchResult> {
    const sp = new URLSearchParams();
    if (params.query) sp.set('q', params.query);
    if (params.country) sp.set('country', params.country);
    if (params.countryCode) sp.set('countryCode', params.countryCode);
    if (params.city) sp.set('city', params.city);
    if (params.language) sp.set('language', params.language);
    if (params.genre) sp.set('genre', params.genre);
    if (params.codec) sp.set('codec', params.codec);
    if (params.minBitrate) sp.set('minBitrate', String(params.minBitrate));
    if (params.hasLogo) sp.set('hasLogo', 'true');
    if (params.onlineOnly) sp.set('onlineOnly', 'true');
    if (params.sort) sp.set('sort', params.sort);
    if (params.page) sp.set('page', String(params.page));
    if (params.limit) sp.set('limit', String(params.limit));

    const shouldIncludeIndiaProviders =
      params.countryCode?.toUpperCase() === 'IN' ||
      params.country?.toLowerCase() === 'india' ||
      Boolean(params.query?.trim());

    const akashvaniPromise = shouldIncludeIndiaProviders
      ? akashvani
          .searchStations(params, signal)
          .catch(() => ({ stations: [], total: 0, provider: 'akashvani' as const }))
      : Promise.resolve({ stations: [], total: 0, provider: 'akashvani' as const });

    const orfPromise = shouldIncludeIndiaProviders
      ? onlineRadioFm
          .searchStations(params, signal)
          .catch(() => ({ stations: [], total: 0, provider: 'online-radio-fm' as const }))
      : Promise.resolve({ stations: [], total: 0, provider: 'online-radio-fm' as const });

    const apiRes = await tryPagesApi<RadioStation[]>(
      `/api/radio/search?${sp.toString()}`,
      signal,
    );
    if (apiRes) {
      const [akRes, orfRes] = await Promise.all([akashvaniPromise, orfPromise]);
      const merged = deduplicateStations([
        ...akRes.stations,
        ...orfRes.stations,
        ...apiRes.data,
      ]);
      void storageService.cacheStations(merged);
      return {
        stations: merged,
        total: (apiRes.meta?.total ?? apiRes.data.length) + akRes.total + orfRes.total,
        provider: 'radio-browser',
      };
    }

    // Fallback to direct Radio Browser API (useful in pure Vite dev mode)
    const [primary, akRes, orfRes] = await Promise.all([
      radioBrowser.searchStations(params, signal),
      akashvaniPromise,
      orfPromise,
    ]);
    let combined = deduplicateStations([
      ...akRes.stations,
      ...orfRes.stations,
      ...primary.stations,
    ]);

    // Optionally enrich text searches with Radio Garden if enabled & needed
    if (params.query && combined.length < 10) {
      const secondary = await radioGarden
        .searchStations(params, signal)
        .catch(() => ({ stations: [], total: 0, provider: 'radio-garden' as const }));
      combined = deduplicateStations([...combined, ...secondary.stations]);
    }

    void storageService.cacheStations(combined);
    return {
      stations: combined,
      total: primary.total + akRes.total + orfRes.total,
      provider: 'radio-browser',
    };
  },

  async getGlobeStations(
    limit = 350,
    signal?: AbortSignal,
  ): Promise<RadioStation[]> {
    const apiRes = await tryPagesApi<RadioStation[]>(
      `/api/radio/stations?geo=true&limit=${limit}`,
      signal,
    );
    if (apiRes) {
      const httpsOnly =
        typeof window !== 'undefined' && window.location.protocol === 'https:'
          ? apiRes.data.filter((s) => s.streamUrl?.startsWith('https://'))
          : apiRes.data;
      void storageService.cacheStations(httpsOnly);
      return httpsOnly;
    }

    // Direct Radio Browser fallback: fetch top voted stations with coordinates
    const popular = await radioBrowser.getPopularStations(
      Math.min(limit, 100),
      signal,
    );
    const isHttps =
      typeof window !== 'undefined' && window.location.protocol === 'https:';
    const geoOnly = popular.filter(
      (s) =>
        s.latitude !== undefined &&
        s.longitude !== undefined &&
        (!isHttps || s.streamUrl?.startsWith('https://')),
    );
    void storageService.cacheStations(geoOnly);
    return geoOnly;
  },

  async getPopularStations(
    limit = 24,
    signal?: AbortSignal,
  ): Promise<RadioStation[]> {
    const apiRes = await tryPagesApi<RadioStation[]>(
      `/api/radio/stations?sort=votes&limit=${limit}`,
      signal,
    );
    if (apiRes) {
      void storageService.cacheStations(apiRes.data);
      return apiRes.data;
    }

    const stations = await radioBrowser.getPopularStations(limit, signal);
    void storageService.cacheStations(stations);
    return stations;
  },

  async getStationById(
    id: string,
    signal?: AbortSignal,
  ): Promise<RadioStation | null> {
    const cached = await storageService.getCachedStation(id);

    const apiRes = await tryPagesApi<RadioStation>(
      `/api/radio/stations?id=${encodeURIComponent(id)}`,
      signal,
    );
    if (apiRes?.data) {
      void storageService.cacheStations([apiRes.data]);
      return apiRes.data;
    }

    if (id.startsWith('orf:')) {
      const station = await onlineRadioFm.getStationById(id.slice(4), signal);
      if (station) {
        void storageService.cacheStations([station]);
        return station;
      }
      return cached;
    }

    if (id.startsWith('ak:')) {
      const station = await akashvani.getStationById(id.slice(3), signal);
      if (station) {
        void storageService.cacheStations([station]);
        return station;
      }
      return cached;
    }

    if (id.startsWith('rg:')) {
      const station = await radioGarden.getStationById(id.slice(3), signal);
      if (station) {
        void storageService.cacheStations([station]);
        return station;
      }
      return cached;
    }

    const uuid = id.startsWith('rb:') ? id.slice(3) : id;
    const station = await radioBrowser.getStationById(uuid, signal).catch(() => null);
    if (station) {
      void storageService.cacheStations([station]);
      return station;
    }
    return cached;
  },

  async getCountries(signal?: AbortSignal): Promise<CountryInfo[]> {
    const apiRes = await tryPagesApi<CountryInfo[]>(
      '/api/radio/countries',
      signal,
    );
    if (apiRes) return apiRes.data;
    return radioBrowser.getCountries(signal);
  },

  async getGenres(limit = 80, signal?: AbortSignal): Promise<GenreInfo[]> {
    const apiRes = await tryPagesApi<GenreInfo[]>(
      `/api/radio/genres?limit=${limit}`,
      signal,
    );
    if (apiRes) return apiRes.data;
    return radioBrowser.getGenres(limit, signal);
  },

  async getLanguages(limit = 60, signal?: AbortSignal): Promise<LanguageInfo[]> {
    return radioBrowser.getLanguages(limit, signal);
  },

  async getRandomStation(
    excludeIds: Set<string> = new Set(),
    signal?: AbortSignal,
  ): Promise<RadioStation | null> {
    const apiRes = await tryPagesApi<RadioStation>('/api/radio/random', signal);
    if (apiRes?.data && !excludeIds.has(apiRes.data.id)) {
      void storageService.cacheStations([apiRes.data]);
      return apiRes.data;
    }

    // Fallback: pick from top 100 stations with valid coords and ok status
    const pool = await radioBrowser.getPopularStations(100, signal);
    const isHttps =
      typeof window !== 'undefined' && window.location.protocol === 'https:';
    const candidates = pool.filter(
      (s) =>
        !excludeIds.has(s.id) &&
        s.streamUrl &&
        (!isHttps || s.streamUrl.startsWith('https://')) &&
        s.lastCheckOk !== false,
    );
    const list = candidates.length > 0 ? candidates : pool;
    if (list.length === 0) return null;
    const chosen = list[Math.floor(Math.random() * list.length)];
    void storageService.cacheStations([chosen]);
    return chosen;
  },

  async getAlternativeHttpsStation(
    failedStation: RadioStation,
  ): Promise<RadioStation | null> {
    if (failedStation.countryCode) {
      const res = await this.searchStations({
        countryCode: failedStation.countryCode,
        limit: 30,
        sort: 'votes',
      }).catch(() => null);
      const match = res?.stations.find(
        (s) =>
          s.id !== failedStation.id &&
          s.streamUrl?.startsWith('https://') &&
          s.lastCheckOk !== false,
      );
      if (match) return match;
    }

    return this.getRandomStation(new Set([failedStation.id]));
  },

  async reportClick(station: RadioStation): Promise<void> {
    if (station.provider === 'radio-browser') {
      await radioBrowser.reportClick(station.providerStationId);
    }
  },
};
