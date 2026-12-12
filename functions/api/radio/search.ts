import type { Env } from '../../_middleware';
import type { RawRadioBrowserStation } from '../../../src/services/providers/RadioBrowserProvider';
import {
  parseRadioGardenSearch,
  type RadioGardenSearchResponse,
} from '../../../src/services/providers/RadioGardenProvider';
import type { RadioStation } from '../../../src/types/radio';
import {
  fetchRadioBrowser,
  jsonError,
  jsonOk,
  normalizeStations,
  parsePositiveInt,
  sanitizeParam,
  withEdgeCache,
} from '../_shared';

async function searchRadioGardenServer(
  query: string,
  limit = 12,
): Promise<RadioStation[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(
      `https://radio.garden/api/search?q=${encodeURIComponent(query)}`,
      {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'TiyaRadio/1.0 (+https://tiya-radio.pages.dev)',
        },
        signal: controller.signal,
      },
    );
    clearTimeout(timer);
    if (!res.ok) return [];
    const json = (await res.json()) as RadioGardenSearchResponse;
    return parseRadioGardenSearch(json, limit);
  } catch {
    clearTimeout(timer);
    return [];
  }
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  return withEdgeCache(request, 180, async () => {
    const url = new URL(request.url);
    const sp = url.searchParams;

    const q = sanitizeParam(sp.get('q'), 100);
    const country = sanitizeParam(sp.get('country'), 80);
    const countryCode = sanitizeParam(sp.get('countryCode'), 4)?.toUpperCase();
    const city = sanitizeParam(sp.get('city'), 80);
    const language = sanitizeParam(sp.get('language'), 50)?.toLowerCase();
    const genre = sanitizeParam(sp.get('genre'), 60)?.toLowerCase();
    const codec = sanitizeParam(sp.get('codec'), 20)?.toUpperCase();
    const sort = sanitizeParam(sp.get('sort'), 20) || 'votes';
    const hasLogo = sp.get('hasLogo') === 'true';
    const onlineOnly = sp.get('onlineOnly') === 'true';
    const minBitrate = parsePositiveInt(sp.get('minBitrate'), 0, 0, 1000);
    const page = parsePositiveInt(sp.get('page'), 1, 1, 200);
    const limit = parsePositiveInt(sp.get('limit'), 30, 1, 100);
    const offset = (page - 1) * limit;

    const rbParams = new URLSearchParams();
    rbParams.set('limit', String(limit));
    rbParams.set('offset', String(offset));
    rbParams.set('hidebroken', 'true');

    if (q) rbParams.set('name', q);
    if (countryCode) rbParams.set('countrycode', countryCode);
    else if (country) rbParams.set('country', country);
    if (city) rbParams.set('state', city);
    if (language) rbParams.set('language', language);
    if (genre) rbParams.set('tag', genre);
    if (codec) rbParams.set('codec', codec);
    if (minBitrate > 0) rbParams.set('bitrateMin', String(minBitrate));

    switch (sort) {
      case 'name-asc':
        rbParams.set('order', 'name');
        rbParams.set('reverse', 'false');
        break;
      case 'name-desc':
        rbParams.set('order', 'name');
        rbParams.set('reverse', 'true');
        break;
      case 'bitrate':
        rbParams.set('order', 'bitrate');
        rbParams.set('reverse', 'true');
        break;
      case 'recent':
        rbParams.set('order', 'changetimestamp');
        rbParams.set('reverse', 'true');
        break;
      case 'country':
        rbParams.set('order', 'country');
        rbParams.set('reverse', 'false');
        break;
      default:
        rbParams.set('order', 'votes');
        rbParams.set('reverse', 'true');
        break;
    }

    try {
      const rgPromise =
        q && env.ENABLE_RADIO_GARDEN !== 'false' && page === 1
          ? searchRadioGardenServer(q, 12)
          : Promise.resolve<RadioStation[]>([]);

      const [raw, rgStations] = await Promise.all([
        fetchRadioBrowser<RawRadioBrowserStation[]>(
          `/json/stations/search?${rbParams.toString()}`,
          env,
        ),
        rgPromise,
      ]);

      let stations = [...normalizeStations(raw), ...rgStations];
      if (countryCode) {
        stations = stations.filter(
          (s) => !s.countryCode || s.countryCode === countryCode,
        );
      }
      if (hasLogo) stations = stations.filter((s) => Boolean(s.favicon));
      if (onlineOnly) {
        stations = stations.filter(
          (s) => s.provider === 'radio-garden' || s.lastCheckOk,
        );
      }

      return jsonOk(
        stations,
        {
          page,
          limit,
          total:
            stations.length >= limit
              ? offset + limit + 1
              : offset + stations.length,
          provider: 'radio-browser',
        },
        180,
      );
    } catch {
      return jsonError(
        502,
        'PROVIDER_UNAVAILABLE',
        'Radio directory is temporarily unavailable. Please try again.',
      );
    }
  });
};
