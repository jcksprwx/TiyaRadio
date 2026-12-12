import { describe, expect, it } from 'vitest';
import {
  countryCodeToFlag,
  haversineDistanceKm,
  isValidCoordinate,
  latLonToVector3,
} from '@/utils/geo';
import {
  isInsecureHttpUrl,
  normalizeTagList,
  sanitizeExternalUrl,
  sanitizeText,
} from '@/utils/sanitize';

describe('Geo & Sanitize utilities', () => {
  it('validates coordinates and rejects (0,0) and out-of-range values', () => {
    expect(isValidCoordinate(28.61, 77.2)).toBe(true);
    expect(isValidCoordinate(0, 0)).toBe(false);
    expect(isValidCoordinate(95, 10)).toBe(false);
    expect(isValidCoordinate(undefined, 10)).toBe(false);
  });

  it('converts lat/lon to 3D vector on unit sphere', () => {
    const [x, y, z] = latLonToVector3(0, 0, 1);
    const len = Math.sqrt(x * x + y * y + z * z);
    expect(len).toBeCloseTo(1, 5);
  });

  it('computes haversine distance accurately', () => {
    const dist = haversineDistanceKm(28.6139, 77.209, 19.076, 72.8777); // Delhi to Mumbai
    expect(dist).toBeGreaterThan(1100);
    expect(dist).toBeLessThan(1200);
  });

  it('converts country code to flag emoji', () => {
    expect(countryCodeToFlag('IN')).toBe('🇮🇳');
    expect(countryCodeToFlag('invalid')).toBe('🌐');
  });

  it('sanitizes URLs and text', () => {
    expect(sanitizeExternalUrl('javascript:alert(1)')).toBeUndefined();
    expect(sanitizeExternalUrl('https://tiya.radio/stream')).toBe(
      'https://tiya.radio/stream',
    );
    expect(isInsecureHttpUrl('http://example.com/a.mp3')).toBe(true);
    expect(isInsecureHttpUrl('https://example.com/a.mp3')).toBe(false);
    expect(sanitizeText('Hello\u0000  World')).toBe('Hello World');
    expect(normalizeTagList('Pop, Rock, pop,  Jazz ')).toEqual([
      'pop',
      'rock',
      'jazz',
    ]);
  });
});
