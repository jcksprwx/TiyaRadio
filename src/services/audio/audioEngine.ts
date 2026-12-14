import Hls from 'hls.js';
import type {
  PlaybackErrorCategory,
  PlaybackStatus,
  RadioStation,
} from '@/types/radio';
import { isInsecureHttpUrl } from '@/utils/sanitize';

export interface AudioEngineState {
  station: RadioStation | null;
  status: PlaybackStatus;
  volume: number;
  muted: boolean;
  errorCategory: PlaybackErrorCategory | null;
  errorMessage: string | null;
}

type StateListener = (state: AudioEngineState) => void;

const VOLUME_STORAGE_KEY = 'tiya_radio_volume';
const MUTED_STORAGE_KEY = 'tiya_radio_muted';

function loadSavedVolume(): number {
  try {
    const raw = localStorage.getItem(VOLUME_STORAGE_KEY);
    if (raw !== null) {
      const parsed = Number.parseFloat(raw);
      if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return 0.8;
}

function loadSavedMuted(): boolean {
  try {
    return localStorage.getItem(MUTED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export class AudioEngine {
  private audio: HTMLAudioElement | null = null;
  private hls: Hls | null = null;
  private loadTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private reconnectTimerId: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempts = 0;
  private userPaused = false;
  private listeners = new Set<StateListener>();
  private state: AudioEngineState = {
    station: null,
    status: 'idle',
    volume: loadSavedVolume(),
    muted: loadSavedMuted(),
    errorCategory: null,
    errorMessage: null,
  };

  private getAudioElement(): HTMLAudioElement {
    if (!this.audio) {
      this.audio = new Audio();
      this.audio.preload = 'auto';
      this.audio.setAttribute('playsinline', '');
      this.audio.setAttribute('webkit-playsinline', '');
      this.audio.style.display = 'none';
      this.audio.volume = this.state.volume;
      this.audio.muted = this.state.muted;
      if (typeof document !== 'undefined' && document.body) {
        document.body.appendChild(this.audio);
      }
      this.attachAudioListeners(this.audio);
      this.attachVisibilityListener();
    }
    return this.audio;
  }

  private attachVisibilityListener(): void {
    if (typeof document === 'undefined') return;
    document.addEventListener('visibilitychange', () => {
      if (
        !this.userPaused &&
        this.state.station &&
        this.audio &&
        this.audio.paused &&
        this.state.status !== 'idle' &&
        this.state.status !== 'error'
      ) {
        void this.audio.play().catch(() => {
          if (this.state.station && !this.userPaused) {
            void this.play(this.state.station);
          }
        });
      }
    });
  }

  private attachAudioListeners(el: HTMLAudioElement): void {
    el.addEventListener('playing', () => {
      this.clearLoadTimeout();
      this.clearReconnectTimer();
      this.reconnectAttempts = 0;
      this.updateState({
        status: 'playing',
        errorCategory: null,
        errorMessage: null,
      });
      this.updateDocumentTitle();
      this.updateMediaSessionState('playing');
    });

    el.addEventListener('waiting', () => {
      if (this.state.status === 'playing' || this.state.status === 'loading') {
        this.updateState({ status: 'buffering' });
      }
    });

    el.addEventListener('stalled', () => {
      if (this.state.status === 'playing') {
        this.updateState({ status: 'buffering' });
      }
    });

    el.addEventListener('pause', () => {
      if (this.state.status !== 'idle' && this.state.status !== 'error') {
        this.updateState({ status: 'paused' });
        this.updateDocumentTitle();
        this.updateMediaSessionState('paused');
      }
    });

    el.addEventListener('ended', () => {
      this.clearLoadTimeout();
      if (!this.userPaused && this.state.station && this.reconnectAttempts < 3) {
        this.scheduleReconnect();
        return;
      }
      this.updateState({ status: 'paused' });
      this.updateMediaSessionState('paused');
    });

    el.addEventListener('error', () => {
      // Ignore spurious errors when no src is attached or when HLS.js manages playback
      if (!el.getAttribute('src') && !this.hls) {
        return;
      }
      this.clearLoadTimeout();
      if (
        !this.userPaused &&
        this.state.station &&
        el.error?.code === MediaError.MEDIA_ERR_NETWORK &&
        this.reconnectAttempts < 3
      ) {
        this.scheduleReconnect();
        return;
      }
      this.handlePlaybackFailure(el.error);
    });
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimerId !== null) {
      clearTimeout(this.reconnectTimerId);
      this.reconnectTimerId = null;
    }
  }

  private scheduleReconnect(): void {
    const station = this.state.station;
    if (!station || this.userPaused) return;
    this.reconnectAttempts += 1;
    this.updateState({ status: 'buffering' });
    this.clearReconnectTimer();
    this.reconnectTimerId = setTimeout(() => {
      if (!this.userPaused && this.state.station?.id === station.id) {
        void this.play(station, true);
      }
    }, 1500 * this.reconnectAttempts);
  }

  private handlePlaybackFailure(mediaError: MediaError | null): void {
    let category: PlaybackErrorCategory = 'network';
    let message =
      'Could not connect to this radio stream. The station may be temporarily offline.';

    if (mediaError) {
      switch (mediaError.code) {
        case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
          category = 'unsupported-format';
          message =
            'This stream format is not supported by your browser.';
          break;
        case MediaError.MEDIA_ERR_DECODE:
          category = 'unsupported-format';
          message = 'Unable to decode this audio stream.';
          break;
        case MediaError.MEDIA_ERR_NETWORK:
          category = 'network';
          message = 'Network error interrupted the radio stream.';
          break;
        default:
          category = 'unknown';
      }
    }

    this.updateState({
      status: 'error',
      errorCategory: category,
      errorMessage: message,
    });
    this.updateDocumentTitle();
    this.updateMediaSessionState('none');
  }

  private clearLoadTimeout(): void {
    if (this.loadTimeoutId !== null) {
      clearTimeout(this.loadTimeoutId);
      this.loadTimeoutId = null;
    }
  }

  private destroyHls(): void {
    if (this.hls) {
      this.hls.destroy();
      this.hls = null;
    }
  }

  private updateState(partial: Partial<AudioEngineState>): void {
    this.state = { ...this.state, ...partial };
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  private updateDocumentTitle(): void {
    if (typeof document === 'undefined') return;
    if (this.state.status === 'playing' && this.state.station) {
      document.title = `▶ ${this.state.station.name} — Tiya Radio`;
    } else {
      document.title = 'Tiya Radio — The World Is Playing. Tune In.';
    }
  }

  private updateMediaSessionMetadata(station: RadioStation): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
      return;
    }

    try {
      const locationLabel = [station.city, station.country]
        .filter(Boolean)
        .join(', ');
      navigator.mediaSession.metadata = new MediaMetadata({
        title: station.name,
        artist: locationLabel || 'Live Internet Radio',
        album: 'Tiya Radio',
        artwork: station.favicon
          ? [{ src: station.favicon, sizes: '128x128', type: 'image/png' }]
          : [{ src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }],
      });

      navigator.mediaSession.setActionHandler('play', () => {
        void this.resume();
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        this.pause();
      });
      navigator.mediaSession.setActionHandler('stop', () => {
        this.stop();
      });
    } catch {
      // Ignore MediaSession unsupported errors
    }
  }

  private updateMediaSessionState(
    playbackState: 'none' | 'paused' | 'playing',
  ): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
      return;
    }
    try {
      navigator.mediaSession.playbackState = playbackState;
    } catch {
      // Ignore
    }
  }

  public subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getState(): AudioEngineState {
    return this.state;
  }

  public async play(station: RadioStation, isReconnect = false): Promise<void> {
    this.userPaused = false;
    if (!isReconnect) {
      this.reconnectAttempts = 0;
    }
    this.clearReconnectTimer();
    const streamUrl = station.streamUrlResolved || station.streamUrl;
    if (!streamUrl) {
      this.updateState({
        station,
        status: 'error',
        errorCategory: 'unknown',
        errorMessage: 'No valid stream URL is available for this station.',
      });
      return;
    }

    // Check mixed-content restriction when running on HTTPS
    if (
      typeof window !== 'undefined' &&
      window.location.protocol === 'https:' &&
      isInsecureHttpUrl(streamUrl)
    ) {
      this.stopMediaOnly();
      this.updateState({
        station,
        status: 'error',
        errorCategory: 'mixed-content',
        errorMessage:
          'This station uses an insecure stream that your browser cannot play on this secure website.',
      });
      return;
    }

    this.stopMediaOnly();
    const el = this.getAudioElement();
    el.volume = this.state.volume;
    el.muted = this.state.muted;

    this.updateState({
      station,
      status: 'loading',
      errorCategory: null,
      errorMessage: null,
    });
    this.updateMediaSessionMetadata(station);

    this.clearLoadTimeout();
    this.loadTimeoutId = setTimeout(() => {
      if (this.state.status === 'loading' || this.state.status === 'buffering') {
        this.stopMediaOnly();
        this.updateState({
          status: 'error',
          errorCategory: 'timeout',
          errorMessage:
            'Stream connection timed out. The broadcast server may be unreachable.',
        });
      }
    }, 15_000);

    const isHlsStream =
      station.isHls || streamUrl.toLowerCase().includes('.m3u8');

    if (isHlsStream && Hls.isSupported() && !el.canPlayType('application/vnd.apple.mpegurl')) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        liveDurationInfinity: true,
        fragLoadingMaxRetry: 6,
        manifestLoadingMaxRetry: 4,
        levelLoadingMaxRetry: 4,
      });
      this.hls = hls;
      hls.loadSource(streamUrl);
      hls.attachMedia(el);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        void el.play().catch((err) => {
          this.clearLoadTimeout();
          this.updateState({
            status: 'error',
            errorCategory: 'network',
            errorMessage:
              err instanceof Error ? err.message : 'Unable to start HLS playback.',
          });
        });
      });
      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (data.fatal) {
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR && !this.userPaused && this.reconnectAttempts < 3) {
            this.reconnectAttempts += 1;
            hls.startLoad();
            return;
          }
          if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            hls.recoverMediaError();
            return;
          }
          this.clearLoadTimeout();
          this.destroyHls();
          this.updateState({
            status: 'error',
            errorCategory: 'network',
            errorMessage: 'HLS stream encountered a fatal playback error.',
          });
        }
      });
      return;
    }

    el.src = streamUrl;
    try {
      await el.play();
    } catch (err) {
      // AbortError happens when switching stations quickly; ignore it
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      this.clearLoadTimeout();
      this.updateState({
        status: 'error',
        errorCategory: 'network',
        errorMessage:
          'Playback could not start. Click retry or try another station.',
      });
    }
  }

  public pause(): void {
    this.userPaused = true;
    this.clearReconnectTimer();
    if (this.audio && !this.audio.paused) {
      this.audio.pause();
    }
  }

  public async resume(): Promise<void> {
    this.userPaused = false;
    if (!this.state.station) return;
    if (this.state.status === 'error') {
      await this.play(this.state.station);
      return;
    }
    const el = this.getAudioElement();
    if (!el.src) {
      await this.play(this.state.station);
      return;
    }
    try {
      await el.play();
    } catch {
      await this.play(this.state.station);
    }
  }

  public async togglePlayPause(): Promise<void> {
    if (this.state.status === 'playing' || this.state.status === 'buffering') {
      this.pause();
    } else if (this.state.station) {
      await this.resume();
    }
  }

  private stopMediaOnly(): void {
    this.clearLoadTimeout();
    this.destroyHls();
    if (this.audio) {
      this.audio.pause();
      this.audio.removeAttribute('src');
    }
  }

  public stop(): void {
    this.userPaused = true;
    this.clearReconnectTimer();
    this.stopMediaOnly();
    this.updateState({
      station: null,
      status: 'idle',
      errorCategory: null,
      errorMessage: null,
    });
    this.updateDocumentTitle();
    this.updateMediaSessionState('none');
  }

  public setVolume(volume: number): void {
    const clamped = Math.min(Math.max(volume, 0), 1);
    if (this.audio) {
      this.audio.volume = clamped;
    }
    try {
      localStorage.setItem(VOLUME_STORAGE_KEY, String(clamped));
    } catch {
      // Ignore
    }
    this.updateState({ volume: clamped, muted: clamped === 0 ? true : this.state.muted });
  }

  public setMuted(muted: boolean): void {
    if (this.audio) {
      this.audio.muted = muted;
    }
    try {
      localStorage.setItem(MUTED_STORAGE_KEY, String(muted));
    } catch {
      // Ignore
    }
    this.updateState({ muted });
  }

  public toggleMute(): void {
    this.setMuted(!this.state.muted);
  }
}

export const audioEngine = new AudioEngine();
