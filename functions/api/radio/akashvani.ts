import type { Env } from '../../_middleware';
import { parseAkashvaniHtml } from '../../../src/services/providers/AkashvaniProvider';
import { jsonError, jsonOk, withEdgeCache } from '../_shared';

export const onRequestGet: PagesFunction<Env> = async ({ request }) => {
  return withEdgeCache(request, 21600, async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    try {
      const res = await fetch('https://akashvani.gov.in/radio/live.php', {
        headers: {
          'User-Agent': 'TiyaRadio/1.0 (+https://tiya-radio.pages.dev)',
        },
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (!res.ok) {
        return jsonError(502, 'PROVIDER_UNAVAILABLE', 'Akashvani directory unavailable.');
      }

      const html = await res.text();
      const stations = parseAkashvaniHtml(html);

      return jsonOk(
        stations,
        {
          page: 1,
          limit: stations.length,
          total: stations.length,
          provider: 'akashvani',
        },
        21600,
      );
    } catch {
      clearTimeout(timer);
      return jsonError(502, 'PROVIDER_UNAVAILABLE', 'Unable to reach Akashvani directory.');
    }
  });
};
