import type { Env } from '../../_middleware';
import type { RawRadioBrowserStation } from '../../../src/services/providers/RadioBrowserProvider';
import {
  fetchRadioBrowser,
  jsonError,
  jsonOk,
  normalizeStations,
  parsePositiveInt,
  sanitizeParam,
  withEdgeCache,
} from '../_shared';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  return withEdgeCache(request, 300, async () => {
    const url = new URL(request.url);
    const id = sanitizeParam(url.searchParams.get('id'), 80);
    const geoOnly = url.searchParams.get('geo') === 'true';
    const limit = parsePositiveInt(url.searchParams.get('limit'), 30, 1, 500);

    try {
      if (id) {
        const uuid = id.startsWith('rb:') ? id.slice(3) : id;
        if (!/^[a-zA-Z0-9-]+$/.test(uuid)) {
          return jsonError(400, 'INVALID_ID', 'Invalid station identifier.');
        }
        const raw = await fetchRadioBrowser<RawRadioBrowserStation[]>(
          `/json/stations/byuuid/${encodeURIComponent(uuid)}`,
          env,
        );
        if (!raw.length) {
          return jsonError(404, 'NOT_FOUND', 'Station not found.');
        }
        return jsonOk(
          normalizeStations(raw)[0],
          { page: 1, limit: 1, total: 1, provider: 'radio-browser' },
          300,
        );
      }

      const fetchLimit = geoOnly ? Math.min(limit * 2, 500) : limit;
      const raw = await fetchRadioBrowser<RawRadioBrowserStation[]>(
        `/json/stations/search?order=votes&reverse=true&hidebroken=true&limit=${fetchLimit}${geoOnly ? '&has_geo_info=true' : ''}`,
        env,
      );
      let stations = normalizeStations(raw);
      if (geoOnly) {
        stations = stations
          .filter(
            (s) =>
              s.latitude !== undefined &&
              s.longitude !== undefined &&
              s.streamUrl?.startsWith('https://'),
          )
          .slice(0, limit);
      }

      return jsonOk(
        stations,
        {
          page: 1,
          limit,
          total: stations.length,
          provider: 'radio-browser',
        },
        300,
      );
    } catch {
      return jsonError(
        502,
        'PROVIDER_UNAVAILABLE',
        'Unable to load stations right now.',
      );
    }
  });
};
