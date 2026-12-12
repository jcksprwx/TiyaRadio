import type { Env } from '../../_middleware';
import { jsonOk, withEdgeCache } from '../_shared';

interface RadioGardenPlacesPayload {
  data?: {
    list?: Array<{
      id: string;
      title: string;
      country: string;
      geo: [number, number];
      size: number;
    }>;
  };
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  if (env.ENABLE_RADIO_GARDEN === 'false') {
    return jsonOk([], { provider: 'radio-garden', total: 0 }, 300);
  }

  return withEdgeCache(request, 3600, async () => {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      const res = await fetch('https://radio.garden/api/ara/content/places', {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (!res.ok) {
        return jsonOk([], { provider: 'radio-garden', total: 0 }, 60);
      }

      const json = (await res.json()) as RadioGardenPlacesPayload;
      const list = json.data?.list ?? [];
      const places = list
        .filter((p) => Array.isArray(p.geo) && p.geo.length === 2)
        .slice(0, 1000)
        .map((p) => ({
          id: p.id,
          title: p.title,
          country: p.country,
          longitude: p.geo[0],
          latitude: p.geo[1],
          stationCount: p.size ?? 0,
        }));

      return jsonOk(
        places,
        { page: 1, limit: places.length, total: places.length, provider: 'radio-garden' },
        3600,
      );
    } catch {
      return jsonOk([], { provider: 'radio-garden', total: 0 }, 60);
    }
  });
};
