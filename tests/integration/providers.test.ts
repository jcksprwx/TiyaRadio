import { describe, expect, it, vi, beforeEach } from 'vitest';
import { RadioBrowserProvider } from '@/services/providers/RadioBrowserProvider';
import {
  parseRadioGardenSearch,
  RadioGardenProvider,
} from '@/services/providers/RadioGardenProvider';
import { RAW_RB_STATIONS } from '../fixtures/stations';

describe('Provider integrations (mocked)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('RadioBrowserProvider searches and normalizes stations', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify(RAW_RB_STATIONS), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const provider = new RadioBrowserProvider({ maxRetries: 0 });
    const res = await provider.searchStations({ countryCode: 'IN', limit: 10 });

    expect(res.provider).toBe('radio-browser');
    expect(res.stations).toHaveLength(2);
    expect(res.stations[0].name).toBe('All India Radio FM Gold');
  });

  it('RadioGardenProvider fails gracefully when upstream is unreachable', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('CORS blocked'));

    const provider = new RadioGardenProvider({ timeoutMs: 500 });
    const res = await provider.searchStations({ query: 'Delhi' });

    expect(res.stations).toEqual([]);
    expect(res.total).toBe(0);
  });

  it('parseRadioGardenSearch parses Radio Garden page-wrapped channel hits', () => {
    const stations = parseRadioGardenSearch({
      hits: {
        hits: [
          {
            _source: {
              type: 'channel',
              code: 'IN',
              page: {
                url: '/listen/radio-gup-shup-94-3-fm/61Hvvmu0',
                type: 'channel',
                title: 'Radio Gup-Shup 94.3 FM',
                place: { title: 'Guwahati' },
                country: { title: 'India' },
              },
            },
          },
        ],
      },
    });

    expect(stations).toHaveLength(1);
    expect(stations[0].id).toBe('rg:61Hvvmu0');
    expect(stations[0].name).toBe('Radio Gup-Shup 94.3 FM');
    expect(stations[0].city).toBe('Guwahati');
    expect(stations[0].countryCode).toBe('IN');
  });
});
