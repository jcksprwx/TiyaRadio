import type { Env } from '../../_middleware';
import type { RawRadioBrowserStation } from '../../../src/services/providers/RadioBrowserProvider';
import {
  fetchRadioBrowser,
  jsonError,
  jsonOk,
  normalizeStations,
  sanitizeParam,
} from '../_shared';

/**
 * Returns provider-reported health metadata for a station ID.
 * Never acts as an open proxy to arbitrary user-supplied URLs.
 */
export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url);
  const id = sanitizeParam(url.searchParams.get('id'), 80);

  if (!id) {
    return jsonError(400, 'MISSING_ID', 'Station id parameter is required.');
  }

  const uuid = id.startsWith('rb:') ? id.slice(3) : id;
  if (!/^[a-zA-Z0-9-]+$/.test(uuid)) {
    return jsonError(400, 'INVALID_ID', 'Invalid station identifier.');
  }

  try {
    const raw = await fetchRadioBrowser<RawRadioBrowserStation[]>(
      `/json/stations/byuuid/${encodeURIComponent(uuid)}`,
      env,
    );
    if (!raw.length) {
      return jsonError(404, 'NOT_FOUND', 'Station not found.');
    }
    const station = normalizeStations(raw)[0];
    return jsonOk({
      stationId: station.id,
      status: station.lastCheckOk ? 'online' : 'offline',
      providerOk: Boolean(station.lastCheckOk),
      lastCheckedAt: station.lastChecked || new Date().toISOString(),
    });
  } catch {
    return jsonError(
      502,
      'PROVIDER_UNAVAILABLE',
      'Could not verify station health with directory.',
    );
  }
};
