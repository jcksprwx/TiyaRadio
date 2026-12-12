import type { Env } from '../../_middleware';
import {
  fetchRadioBrowser,
  jsonError,
  jsonOk,
  parsePositiveInt,
  withEdgeCache,
} from '../_shared';

interface RawTag {
  name: string;
  stationcount: number;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  return withEdgeCache(request, 21600, async () => {
    const url = new URL(request.url);
    const limit = parsePositiveInt(url.searchParams.get('limit'), 80, 1, 200);

    try {
      const raw = await fetchRadioBrowser<RawTag[]>(
        `/json/tags?order=stationcount&reverse=true&hidebroken=true&limit=${limit}`,
        env,
      );
      const genres = raw
        .filter((t) => t.name && t.stationcount > 0)
        .map((t) => ({
          name: t.name.trim(),
          slug: t.name.trim().toLowerCase(),
          stationCount: t.stationcount,
        }));

      return jsonOk(
        genres,
        {
          page: 1,
          limit,
          total: genres.length,
          provider: 'radio-browser',
        },
        21600,
      );
    } catch {
      return jsonError(
        502,
        'PROVIDER_UNAVAILABLE',
        'Unable to load genres.',
      );
    }
  });
};
