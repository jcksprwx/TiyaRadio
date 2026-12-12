import type { Env } from '../../_middleware';
import {
  fetchRadioBrowser,
  jsonError,
  jsonOk,
  withEdgeCache,
} from '../_shared';

interface RawCountry {
  name: string;
  iso_3166_1: string;
  stationcount: number;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  return withEdgeCache(request, 21600, async () => {
    try {
      const raw = await fetchRadioBrowser<RawCountry[]>(
        '/json/countries?order=stationcount&reverse=true&hidebroken=true',
        env,
      );
      const countries = raw
        .filter((c) => c.iso_3166_1 && c.stationcount > 0)
        .map((c) => ({
          name: c.name.trim(),
          code: c.iso_3166_1.trim().toUpperCase(),
          stationCount: c.stationcount,
        }));

      return jsonOk(
        countries,
        {
          page: 1,
          limit: countries.length,
          total: countries.length,
          provider: 'radio-browser',
        },
        21600,
      );
    } catch {
      return jsonError(
        502,
        'PROVIDER_UNAVAILABLE',
        'Unable to load country directory.',
      );
    }
  });
};
