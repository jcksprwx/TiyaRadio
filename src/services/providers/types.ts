import type {
  CountryInfo,
  GenreInfo,
  LanguageInfo,
  PlaceInfo,
  RadioProviderId,
  RadioStation,
  StationSearchParams,
} from '@/types/radio';

export interface ProviderSearchResult {
  stations: RadioStation[];
  total: number;
  provider: RadioProviderId;
}

export interface IRadioProvider {
  readonly id: RadioProviderId;
  readonly name: string;

  searchStations(
    params: StationSearchParams,
    signal?: AbortSignal,
  ): Promise<ProviderSearchResult>;

  getPopularStations(
    limit?: number,
    signal?: AbortSignal,
  ): Promise<RadioStation[]>;

  getRecentlyChangedStations(
    limit?: number,
    signal?: AbortSignal,
  ): Promise<RadioStation[]>;

  getStationById(
    providerStationId: string,
    signal?: AbortSignal,
  ): Promise<RadioStation | null>;

  getCountries(signal?: AbortSignal): Promise<CountryInfo[]>;
  getGenres(limit?: number, signal?: AbortSignal): Promise<GenreInfo[]>;
  getLanguages(limit?: number, signal?: AbortSignal): Promise<LanguageInfo[]>;
  getPlaces?(signal?: AbortSignal): Promise<PlaceInfo[]>;
  reportClick?(providerStationId: string): Promise<void>;
}
