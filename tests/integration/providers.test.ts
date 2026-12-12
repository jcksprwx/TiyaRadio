import { describe, expect, it, vi, beforeEach } from 'vitest';
import { RadioBrowserProvider } from '@/services/providers/RadioBrowserProvider';
import { RadioGardenProvider } from '@/services/providers/RadioGardenProvider';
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
});
