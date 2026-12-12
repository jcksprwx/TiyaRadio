import type { RadioStation } from '@/types/radio';

function normalizeStreamKey(url?: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return `${parsed.hostname.toLowerCase()}${parsed.pathname.replace(/\/+$/, '')}`;
  } catch {
    return null;
  }
}

function stationQualityScore(s: RadioStation): number {
  let score = 0;
  if (s.provider === 'radio-browser') score += 50;
  if (s.lastCheckOk) score += 20;
  if (s.favicon) score += 10;
  if (s.latitude !== undefined && s.longitude !== undefined) score += 10;
  if (s.bitrate) score += Math.min(s.bitrate / 32, 10);
  if (s.votes) score += Math.min(s.votes / 100, 10);
  return score;
}

/**
 * Deterministic deduplication of normalized RadioStation items.
 * Never merges two stations merely because their names are similar;
 * requires either an identical provider ID or an identical normalized stream URL
 * within the same country.
 */
export function deduplicateStations(stations: RadioStation[]): RadioStation[] {
  const byId = new Map<string, RadioStation>();
  const byStreamAndCountry = new Map<string, RadioStation>();

  for (const station of stations) {
    const existingById = byId.get(station.id);
    if (existingById) {
      if (stationQualityScore(station) > stationQualityScore(existingById)) {
        byId.set(station.id, station);
      }
      continue;
    }

    const streamKey = normalizeStreamKey(station.streamUrl);
    const countryKey = (station.countryCode || station.country || '').toLowerCase();

    if (streamKey) {
      const composite = `${streamKey}::${countryKey}`;
      const existingByStream = byStreamAndCountry.get(composite);
      if (existingByStream) {
        if (stationQualityScore(station) > stationQualityScore(existingByStream)) {
          byId.delete(existingByStream.id);
          byId.set(station.id, station);
          byStreamAndCountry.set(composite, station);
        }
        continue;
      }
      byStreamAndCountry.set(composite, station);
    }

    byId.set(station.id, station);
  }

  return Array.from(byId.values());
}
