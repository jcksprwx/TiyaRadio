import { describe, expect, it, vi, beforeEach } from 'vitest';
import { AudioEngine } from '@/services/audio/audioEngine';
import { SAMPLE_STATIONS } from '../fixtures/stations';

describe('AudioEngine', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('initializes in idle state with default volume', () => {
    const engine = new AudioEngine();
    const state = engine.getState();
    expect(state.status).toBe('idle');
    expect(state.station).toBeNull();
    expect(state.volume).toBeGreaterThanOrEqual(0);
    expect(state.volume).toBeLessThanOrEqual(1);
  });

  it('rejects insecure HTTP streams when running on HTTPS', async () => {
    const originalLocation = window.location;
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...originalLocation, protocol: 'https:' },
    });

    const engine = new AudioEngine();
    await engine.play({
      ...SAMPLE_STATIONS[1],
      streamUrl: 'http://insecure.example.com/radio.mp3',
    });

    const state = engine.getState();
    expect(state.status).toBe('error');
    expect(state.errorCategory).toBe('mixed-content');
    expect(state.errorMessage).toContain('insecure stream');

    Object.defineProperty(window, 'location', {
      configurable: true,
      value: originalLocation,
    });
  });

  it('updates volume and mute state cleanly', () => {
    const engine = new AudioEngine();
    engine.setVolume(0.45);
    expect(engine.getState().volume).toBeCloseTo(0.45);
    engine.toggleMute();
    expect(engine.getState().muted).toBe(true);
    engine.stop();
    expect(engine.getState().status).toBe('idle');
  });
});
