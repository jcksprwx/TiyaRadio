import type { RadioStation, StationHealthRecord } from '@/types/radio';
import { storageService } from '@/services/cache/indexedDb';
import { isInsecureHttpUrl } from '@/utils/sanitize';

/**
 * Lightweight, user-initiated stream health check.
 * Never downloads entire streams and respects mixed-content & CORS boundaries.
 */
export async function checkStationHealth(
  station: RadioStation,
): Promise<StationHealthRecord> {
  const now = new Date().toISOString();
  const streamUrl = station.streamUrlResolved || station.streamUrl;

  if (!streamUrl) {
    const rec: StationHealthRecord = {
      stationId: station.id,
      status: 'offline',
      providerOk: station.lastCheckOk,
      lastCheckedAt: now,
      note: 'No stream URL provided by directory.',
    };
    await storageService.saveHealthRecord(rec);
    return rec;
  }

  if (
    typeof window !== 'undefined' &&
    window.location.protocol === 'https:' &&
    isInsecureHttpUrl(streamUrl)
  ) {
    const rec: StationHealthRecord = {
      stationId: station.id,
      status: 'connection-error',
      providerOk: station.lastCheckOk,
      lastCheckedAt: now,
      errorCategory: 'mixed-content',
      note: 'Insecure HTTP stream blocked on HTTPS.',
    };
    await storageService.saveHealthRecord(rec);
    return rec;
  }

  // First try server-side directory health endpoint if available
  try {
    const res = await fetch(
      `/api/radio/health?id=${encodeURIComponent(station.id)}`,
      { headers: { Accept: 'application/json' } },
    );
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      const json = (await res.json()) as {
        success: boolean;
        data?: StationHealthRecord;
      };
      if (json.success && json.data) {
        await storageService.saveHealthRecord(json.data);
        return json.data;
      }
    }
  } catch {
    // Fall through to lightweight client HEAD/range probe
  }

  // Lightweight client-side HEAD probe with short timeout
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(streamUrl, {
      method: 'HEAD',
      mode: 'cors',
      signal: controller.signal,
    });
    clearTimeout(timer);
    const rec: StationHealthRecord = {
      stationId: station.id,
      status: res.ok ? 'online' : 'offline',
      providerOk: station.lastCheckOk,
      lastCheckedAt: now,
      note: res.ok ? 'Stream server responded.' : `HTTP ${res.status}`,
    };
    await storageService.saveHealthRecord(rec);
    return rec;
  } catch {
    clearTimeout(timer);
    // A failed CORS request does not automatically mean the station is offline
    const rec: StationHealthRecord = {
      stationId: station.id,
      status: station.lastCheckOk ? 'online' : 'unverified',
      providerOk: station.lastCheckOk,
      lastCheckedAt: now,
      note: 'CORS prevents direct browser probe; relying on directory status.',
    };
    await storageService.saveHealthRecord(rec);
    return rec;
  }
}
