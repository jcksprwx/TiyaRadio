import type { Env } from '../../_middleware';
import { fetchRadioBrowser, jsonOk, withEdgeCache } from '../_shared';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  return withEdgeCache(request, 60, async () => {
    const checkedAt = new Date().toISOString();

    let rbAvailable = false;
    let rbLatency = 0;
    try {
      const start = Date.now();
      await fetchRadioBrowser('/json/stats', env, 4000);
      rbLatency = Date.now() - start;
      rbAvailable = true;
    } catch {
      rbAvailable = false;
    }

    const rgEnabled = env.ENABLE_RADIO_GARDEN !== 'false';
    let rgAvailable = false;
    let rgLatency = 0;
    if (rgEnabled) {
      try {
        const start = Date.now();
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3500);
        const res = await fetch('https://radio.garden/api/ara/content/places', {
          signal: controller.signal,
        });
        clearTimeout(timer);
        rgLatency = Date.now() - start;
        rgAvailable = res.ok;
      } catch {
        rgAvailable = false;
      }
    }

    return jsonOk(
      [
        {
          id: 'radio-browser',
          name: 'Radio Browser',
          available: rbAvailable,
          latencyMs: rbLatency,
          checkedAt,
        },
        {
          id: 'radio-garden',
          name: 'Radio Garden',
          available: rgAvailable,
          latencyMs: rgLatency,
          message: rgEnabled ? undefined : 'Disabled by configuration',
          checkedAt,
        },
      ],
      { provider: 'system' },
      60,
    );
  });
};
