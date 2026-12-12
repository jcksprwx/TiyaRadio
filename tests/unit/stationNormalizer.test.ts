import { describe, expect, it } from 'vitest';
import { normalizeRadioBrowserStation } from '@/services/providers/RadioBrowserProvider';
import { deduplicateStations } from '@/services/radio/stationNormalizer';
import { RAW_RB_STATIONS, SAMPLE_STATIONS } from '../fixtures/stations';

describe('RadioBrowser normalization & deduplication', () => {
  it('normalizes valid station metadata and sanitizes dangerous URLs', () => {
    const first = normalizeRadioBrowserStation(RAW_RB_STATIONS[0]);
    expect(first.id).toBe('rb:11111111-1111-1111-1111-111111111111');
    expect(first.countryCode).toBe('IN');
    expect(first.latitude).toBeCloseTo(28.6139);
    expect(first.isHls).toBe(true);
    expect(first.genres).toContain('bollywood');

    // Second station has javascript: favicon and (0,0) null-island coords
    const second = normalizeRadioBrowserStation(RAW_RB_STATIONS[1]);
    expect(second.favicon).toBeUndefined();
    expect(second.latitude).toBeUndefined();
    expect(second.longitude).toBeUndefined();
  });

  it('deduplicates identical IDs and identical stream+country without merging different stations by name', () => {
    const dupById = { ...SAMPLE_STATIONS[0], bitrate: 64 };
    const sameNameDiffStream = {
      ...SAMPLE_STATIONS[0],
      id: 'rb:9999',
      providerStationId: '9999',
      streamUrl: 'https://other.example.com/live.mp3',
    };

    const result = deduplicateStations([
      dupById,
      SAMPLE_STATIONS[0],
      sameNameDiffStream,
      SAMPLE_STATIONS[1],
    ]);

    expect(result).toHaveLength(3);
    const primary = result.find((s) => s.id === SAMPLE_STATIONS[0].id);
    expect(primary?.bitrate).toBe(128);
  });
});
