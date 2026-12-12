import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { PageLoader } from '@/components/ui/PageLoader';

const HomePage = lazy(() =>
  import('@/features/discovery/HomePage').then((m) => ({ default: m.HomePage })),
);
const ExplorePage = lazy(() =>
  import('@/features/discovery/ExplorePage').then((m) => ({
    default: m.ExplorePage,
  })),
);
const CountriesPage = lazy(() =>
  import('@/features/countries/CountriesPage').then((m) => ({
    default: m.CountriesPage,
  })),
);
const CountryDetailPage = lazy(() =>
  import('@/features/countries/CountryDetailPage').then((m) => ({
    default: m.CountryDetailPage,
  })),
);
const GenresPage = lazy(() =>
  import('@/features/genres/GenresPage').then((m) => ({
    default: m.GenresPage,
  })),
);
const GenreDetailPage = lazy(() =>
  import('@/features/genres/GenreDetailPage').then((m) => ({
    default: m.GenreDetailPage,
  })),
);
const FavoritesPage = lazy(() =>
  import('@/features/favorites/FavoritesPage').then((m) => ({
    default: m.FavoritesPage,
  })),
);
const RecentlyPlayedPage = lazy(() =>
  import('@/features/history/RecentlyPlayedPage').then((m) => ({
    default: m.RecentlyPlayedPage,
  })),
);
const StationDetailPage = lazy(() =>
  import('@/features/station-health/StationDetailPage').then((m) => ({
    default: m.StationDetailPage,
  })),
);
const SettingsPage = lazy(() =>
  import('@/features/discovery/SettingsPage').then((m) => ({
    default: m.SettingsPage,
  })),
);
const AboutPage = lazy(() =>
  import('@/features/discovery/AboutPage').then((m) => ({
    default: m.AboutPage,
  })),
);

export function AppRouter() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/countries" element={<CountriesPage />} />
        <Route path="/country/:countryCode" element={<CountryDetailPage />} />
        <Route path="/genres" element={<GenresPage />} />
        <Route path="/genre/:genre" element={<GenreDetailPage />} />
        <Route path="/favorites" element={<FavoritesPage />} />
        <Route path="/recently-played" element={<RecentlyPlayedPage />} />
        <Route path="/station/:id" element={<StationDetailPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="*" element={<HomePage />} />
      </Routes>
    </Suspense>
  );
}
