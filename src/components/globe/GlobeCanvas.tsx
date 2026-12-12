import { Canvas } from '@react-three/fiber';
import { RotateCcw } from 'lucide-react';
import { Component, type ReactNode, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { RadioStation } from '@/types/radio';
import { useGlobeStore } from '@/stores/globeStore';
import { usePlayerStore } from '@/stores/playerStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { EarthGlobe } from './EarthGlobe';
import { findNearbyStations, type StationCluster } from './globeCluster';
import { WebGLFallback } from './WebGLFallback';

function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')),
    );
  } catch {
    return false;
  }
}

class GlobeErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

interface GlobeCanvasProps {
  stations: RadioStation[];
  isLoading?: boolean;
  onSurpriseMe?: () => void;
}

export function GlobeCanvas({
  stations,
  isLoading,
  onSurpriseMe,
}: GlobeCanvasProps) {
  const { t } = useTranslation();
  const autoRotate = useSettingsStore((s) => s.settings.autoRotateGlobe);
  const reducedMotion = useSettingsStore((s) => s.settings.reducedMotion);
  const playingStationId = usePlayerStore((s) => s.currentStation?.id);
  const playStation = usePlayerStore((s) => s.playStation);

  const selectStation = useGlobeStore((s) => s.selectStation);
  const setNearbyStations = useGlobeStore((s) => s.setNearbyStations);
  const focusCoordinates = useGlobeStore((s) => s.focusCoordinates);
  const resetView = useGlobeStore((s) => s.resetView);

  const webglOk = useMemo(() => isWebGLAvailable(), []);

  if (!webglOk) {
    return <WebGLFallback onSurpriseMe={onSurpriseMe} />;
  }

  const handleSelectCluster = (cluster: StationCluster) => {
    const primary = cluster.primaryStation;
    selectStation(primary);
    const nearby = findNearbyStations(
      stations,
      cluster.latitude,
      cluster.longitude,
      600,
      25,
    );
    const label = [primary.city, primary.country].filter(Boolean).join(', ');
    setNearbyStations(nearby.length > 0 ? nearby : cluster.stations, label);
    void playStation(primary);
  };

  const handleClickSurface = (lat: number, lon: number) => {
    const nearby = findNearbyStations(stations, lat, lon, 900, 25);
    if (nearby.length > 0) {
      const first = nearby[0];
      const label = [first.city, first.country].filter(Boolean).join(', ');
      focusCoordinates(lat, lon, label);
      setNearbyStations(nearby, label);
    }
  };

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl border border-slate-800/70 bg-[#060b19]">
      <GlobeErrorBoundary
        fallback={<WebGLFallback onSurpriseMe={onSurpriseMe} />}
      >
        <Canvas
          camera={{ position: [0, 0.5, 2.75], fov: 42 }}
          dpr={[1, 2]}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
        >
          <EarthGlobe
            stations={stations}
            playingStationId={playingStationId}
            autoRotate={autoRotate && !reducedMotion}
            onSelectCluster={handleSelectCluster}
            onClickGlobeSurface={handleClickSurface}
          />
        </Canvas>
      </GlobeErrorBoundary>

      {isLoading && (
        <div className="pointer-events-none absolute top-4 left-4 rounded-full border border-cyan-500/30 bg-[#060b19]/85 px-3 py-1.5 text-xs text-cyan-300 backdrop-blur-md">
          {t('globe.loading')}
        </div>
      )}

      <div className="absolute right-4 bottom-4 flex items-center gap-2">
        <button
          type="button"
          onClick={resetView}
          aria-label={t('actions.resetView')}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#0b1326]/90 px-3 py-2 text-xs font-medium text-slate-200 shadow-lg backdrop-blur-md transition hover:border-cyan-500/50 hover:text-cyan-300"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{t('actions.resetView')}</span>
        </button>
      </div>
    </div>
  );
}
