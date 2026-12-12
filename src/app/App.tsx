import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { PageLoader } from '@/components/ui/PageLoader';
import { useFavoritesStore } from '@/stores/favoritesStore';
import { usePlayerStore } from '@/stores/playerStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { AppRouter } from './router';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function Bootstrap({ children }: { children: React.ReactNode }) {
  const loadSettings = useSettingsStore((s) => s.loadSettings);
  const loadFavorites = useFavoritesStore((s) => s.loadFavorites);
  const initPlayer = usePlayerStore((s) => s.init);
  const reducedMotion = useSettingsStore((s) => s.settings.reducedMotion);
  const [showSplash, setShowSplash] = useState(!reducedMotion);

  useEffect(() => {
    void loadSettings();
    void loadFavorites();
    void initPlayer();
  }, [loadSettings, loadFavorites, initPlayer]);

  useEffect(() => {
    if (!showSplash) return;
    const timer = setTimeout(() => setShowSplash(false), 1500);
    return () => clearTimeout(timer);
  }, [showSplash]);

  return (
    <>
      <AnimatePresence>
        {showSplash && (
          <motion.div
            key="tiya-splash"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
            className="fixed inset-0 z-50"
          >
            <PageLoader fullScreen />
          </motion.div>
        )}
      </AnimatePresence>
      {children}
    </>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Bootstrap>
          <AppShell>
            <AppRouter />
          </AppShell>
        </Bootstrap>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
