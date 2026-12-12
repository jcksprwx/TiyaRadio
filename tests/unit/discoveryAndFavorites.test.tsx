import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, beforeEach } from 'vitest';
import '@/i18n';
import { StationCard } from '@/components/station/StationCard';
import { clusterStations } from '@/components/globe/globeCluster';
import { useFavoritesStore } from '@/stores/favoritesStore';
import { SAMPLE_STATIONS } from '../fixtures/stations';

describe('StationCard & Favorites & Clustering', () => {
  beforeEach(() => {
    useFavoritesStore.setState({ favorites: [], favoriteIds: new Set() });
  });

  it('renders station card and toggles favourite state', async () => {
    render(
      <MemoryRouter>
        <StationCard station={SAMPLE_STATIONS[0]} />
      </MemoryRouter>,
    );

    expect(screen.getByText('All India Radio FM Gold')).toBeInTheDocument();
    const favButton = screen.getByRole('button', {
      name: /add to favourites/i,
    });
    fireEvent.click(favButton);

    // Wait for async IndexedDB / store update
    await new Promise((r) => setTimeout(r, 20));
    expect(
      useFavoritesStore.getState().isFavorite(SAMPLE_STATIONS[0].id),
    ).toBe(true);
  });

  it('clusters nearby stations on the globe', () => {
    const clusters = clusterStations(SAMPLE_STATIONS, 5);
    expect(clusters).toHaveLength(2);
    expect(clusters[0].stations.length).toBeGreaterThanOrEqual(1);
  });
});
