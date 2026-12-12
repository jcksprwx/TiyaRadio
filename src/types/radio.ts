export type RadioProviderId =
  | 'radio-browser'
  | 'radio-garden'
  | 'akashvani'
  | 'online-radio-fm';

export interface RadioStation {
  id: string;
  provider: RadioProviderId;
  providerStationId: string;

  name: string;
  country: string;
  countryCode?: string;
  city?: string;
  region?: string;

  latitude?: number;
  longitude?: number;

  language?: string[];
  genres?: string[];

  favicon?: string;
  website?: string;

  streamUrl?: string;
  streamUrlResolved?: string;
  codec?: string;
  bitrate?: number;
  isHls?: boolean;

  homepage?: string;
  votes?: number;
  clickCount?: number;

  lastChecked?: string;
  lastCheckOk?: boolean;
}

export interface CountryInfo {
  name: string;
  code: string;
  stationCount: number;
}

export interface GenreInfo {
  name: string;
  slug: string;
  stationCount: number;
}

export interface LanguageInfo {
  name: string;
  stationCount: number;
}

export interface PlaceInfo {
  id: string;
  title: string;
  country: string;
  latitude: number;
  longitude: number;
  stationCount: number;
}

export type StationSortOption =
  | 'votes'
  | 'name-asc'
  | 'name-desc'
  | 'bitrate'
  | 'recent'
  | 'country';

export interface StationSearchParams {
  query?: string;
  country?: string;
  countryCode?: string;
  city?: string;
  language?: string;
  genre?: string;
  codec?: string;
  minBitrate?: number;
  hasLogo?: boolean;
  onlineOnly?: boolean;
  sort?: StationSortOption;
  page?: number;
  limit?: number;
  latitude?: number;
  longitude?: number;
  radiusKm?: number;
}

export type PlaybackStatus =
  | 'idle'
  | 'loading'
  | 'buffering'
  | 'playing'
  | 'paused'
  | 'error';

export type PlaybackErrorCategory =
  | 'mixed-content'
  | 'unsupported-format'
  | 'network'
  | 'cors-or-blocked'
  | 'timeout'
  | 'unknown';

export type StationHealthStatus =
  | 'online'
  | 'offline'
  | 'unverified'
  | 'unsupported-format'
  | 'connection-error';

export interface StationHealthRecord {
  stationId: string;
  status: StationHealthStatus;
  providerOk?: boolean;
  lastCheckedAt: string;
  errorCategory?: PlaybackErrorCategory;
  note?: string;
}

export interface HistoryEntry {
  stationId: string;
  station: RadioStation;
  playedAt: string;
}

export type SupportedLanguage = 'en' | 'hi' | 'as' | 'bn' | 'es' | 'fr' | 'ar';

export type ColorMode = 'dark' | 'light';

export type ColorTheme =
  | 'midnight-cyan'
  | 'aurora-emerald'
  | 'sunset-amber'
  | 'royal-indigo';

export interface UserSettings {
  language: SupportedLanguage;
  colorMode: ColorMode;
  colorTheme: ColorTheme;
  defaultVolume: number;
  autoRotateGlobe: boolean;
  globeQuality: 'auto' | 'high' | 'low';
  reducedMotion: boolean;
  maxHistoryItems: number;
  enableRadioGarden: boolean;
}
