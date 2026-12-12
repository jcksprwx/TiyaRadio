import type { Env } from '../../_middleware';
import {
  parseOnlineRadioFmIndex,
  parseOnlineRadioFmStream,
} from '../../../src/services/providers/OnlineRadioFmProvider';
import { jsonError, jsonOk, sanitizeParam, withEdgeCache } from '../_shared';

export const onRequestGet: PagesFunction<Env> = async ({ request }) => {
  const url = new URL(request.url);
  const slug = sanitizeParam(url.searchParams.get('slug'), 80);

  if (slug) {
    if (!/^[a-zA-Z0-9_-]+$/.test(slug)) {
      return jsonError(400, 'INVALID_SLUG', 'Invalid station slug.');
    }

    return withEdgeCache(request, 3600, async () => {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 7000);
        const res = await fetch(
          `https://onlineradiofm.in/stations/${encodeURIComponent(slug)}`,
          {
            headers: {
              'User-Agent': 'TiyaRadio/1.0 (+https://tiya-radio.pages.dev)',
            },
            signal: controller.signal,
          },
        );
        clearTimeout(timer);
        if (!res.ok) {
          return jsonError(404, 'NOT_FOUND', 'Station not found.');
        }
        const html = await res.text();
        const streamUrl = parseOnlineRadioFmStream(html);
        if (!streamUrl) {
          return jsonError(404, 'NO_STREAM', 'Stream URL not found.');
        }
        return jsonOk({ slug, streamUrl }, { provider: 'online-radio-fm' }, 3600);
      } catch {
        return jsonError(502, 'PROVIDER_UNAVAILABLE', 'Upstream unavailable.');
      }
    });
  }

  return withEdgeCache(request, 21600, async () => {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      const res = await fetch('https://onlineradiofm.in/', {
        headers: {
          'User-Agent': 'TiyaRadio/1.0 (+https://tiya-radio.pages.dev)',
        },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) {
        return jsonError(502, 'PROVIDER_UNAVAILABLE', 'Directory unavailable.');
      }
      const html = await res.text();
      const stations = parseOnlineRadioFmIndex(html);
      return jsonOk(
        stations,
        {
          page: 1,
          limit: stations.length,
          total: stations.length,
          provider: 'online-radio-fm',
        },
        21600,
      );
    } catch {
      return jsonError(502, 'PROVIDER_UNAVAILABLE', 'Upstream unavailable.');
    }
  });
};
