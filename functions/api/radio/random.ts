import type { Env } from '../../_middleware';
import type { RawRadioBrowserStation } from '../../../src/services/providers/RadioBrowserProvider';
import {
  fetchRadioBrowser,
  jsonError,
  jsonOk,
  normalizeStations,
} from '../_shared';

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  try {
    const raw = await fetchRadioBrowser<RawRadioBrowserStation[]>(
      '/json/stations/search?order=votes&reverse=true&hidebroken=true&has_geo_info=true&limit=100',
      env,
    );
    const stations = normalizeStations(raw).filter(
      (s) =>
        s.streamUrl?.startsWith('https://') && s.lastCheckOk !== false,
    );

    if (!stations.length) {
      return jsonError(404, 'NO_STATIONS', 'No random station available right now.');
    }

    const chosen = stations[Math.floor(Math.random() * stations.length)];
    return jsonOk(chosen, { page: 1, limit: 1, total: 1, provider: 'radio-browser' }, 0);
  } catch {
    return jsonError(
      502,
      'PROVIDER_UNAVAILABLE',
      'Unable to pick a random station right now.',
    );
  }
};
