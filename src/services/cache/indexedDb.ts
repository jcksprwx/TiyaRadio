import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  HistoryEntry,
  RadioStation,
  StationHealthRecord,
  UserSettings,
} from '@/types/radio';

interface TiyaRadioDB extends DBSchema {
  favorites: {
    key: string;
    value: {
      stationId: string;
      station: RadioStation;
      addedAt: string;
    };
    indexes: { 'by-added': string };
  };
  history: {
    key: string;
    value: HistoryEntry;
    indexes: { 'by-played': string };
  };
  stationCache: {
    key: string;
    value: {
      stationId: string;
      station: RadioStation;
      cachedAt: number;
    };
  };
  health: {
    key: string;
    value: StationHealthRecord;
  };
  settings: {
    key: string;
    value: UserSettings;
  };
}

const DB_NAME = 'tiya-radio-db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<TiyaRadioDB>> | null = null;

function getDb(): Promise<IDBPDatabase<TiyaRadioDB>> {
  if (!dbPromise) {
    dbPromise = openDB<TiyaRadioDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('favorites')) {
          const favStore = db.createObjectStore('favorites', {
            keyPath: 'stationId',
          });
          favStore.createIndex('by-added', 'addedAt');
        }
        if (!db.objectStoreNames.contains('history')) {
          const histStore = db.createObjectStore('history', {
            keyPath: 'stationId',
          });
          histStore.createIndex('by-played', 'playedAt');
        }
        if (!db.objectStoreNames.contains('stationCache')) {
          db.createObjectStore('stationCache', { keyPath: 'stationId' });
        }
        if (!db.objectStoreNames.contains('health')) {
          db.createObjectStore('health', { keyPath: 'stationId' });
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings');
        }
      },
    });
  }
  return dbPromise;
}

export const storageService = {
  async getFavorites(): Promise<RadioStation[]> {
    try {
      const db = await getDb();
      const rows = await db.getAll('favorites');
      rows.sort((a, b) => b.addedAt.localeCompare(a.addedAt));
      return rows.map((r) => r.station);
    } catch {
      return [];
    }
  },

  async addFavorite(station: RadioStation): Promise<void> {
    try {
      const db = await getDb();
      await db.put('favorites', {
        stationId: station.id,
        station,
        addedAt: new Date().toISOString(),
      });
    } catch {
      // Ignore if IndexedDB is unavailable
    }
  },

  async removeFavorite(stationId: string): Promise<void> {
    try {
      const db = await getDb();
      await db.delete('favorites', stationId);
    } catch {
      // Ignore
    }
  },

  async replaceAllFavorites(stations: RadioStation[]): Promise<void> {
    try {
      const db = await getDb();
      const tx = db.transaction('favorites', 'readwrite');
      await tx.store.clear();
      const now = Date.now();
      for (let i = 0; i < stations.length; i++) {
        await tx.store.put({
          stationId: stations[i].id,
          station: stations[i],
          addedAt: new Date(now - i).toISOString(),
        });
      }
      await tx.done;
    } catch {
      // Ignore
    }
  },

  async getHistory(limit = 50): Promise<HistoryEntry[]> {
    try {
      const db = await getDb();
      const rows = await db.getAll('history');
      rows.sort((a, b) => b.playedAt.localeCompare(a.playedAt));
      return rows.slice(0, limit);
    } catch {
      return [];
    }
  },

  async recordHistory(
    station: RadioStation,
    maxItems = 50,
  ): Promise<HistoryEntry[]> {
    try {
      const db = await getDb();
      const now = new Date().toISOString();

      // Avoid updating timestamp if the same station was recorded within the last 20 seconds
      const existing = await db.get('history', station.id);
      if (existing) {
        const diffMs = Date.now() - new Date(existing.playedAt).getTime();
        if (diffMs < 20_000) {
          return this.getHistory(maxItems);
        }
      }

      await db.put('history', {
        stationId: station.id,
        station,
        playedAt: now,
      });

      const all = await db.getAll('history');
      if (all.length > maxItems) {
        all.sort((a, b) => b.playedAt.localeCompare(a.playedAt));
        const toDelete = all.slice(maxItems);
        const tx = db.transaction('history', 'readwrite');
        for (const entry of toDelete) {
          await tx.store.delete(entry.stationId);
        }
        await tx.done;
      }

      return this.getHistory(maxItems);
    } catch {
      return [];
    }
  },

  async removeHistoryEntry(stationId: string): Promise<void> {
    try {
      const db = await getDb();
      await db.delete('history', stationId);
    } catch {
      // Ignore
    }
  },

  async clearHistory(): Promise<void> {
    try {
      const db = await getDb();
      await db.clear('history');
    } catch {
      // Ignore
    }
  },

  async cacheStations(stations: RadioStation[]): Promise<void> {
    try {
      const db = await getDb();
      const tx = db.transaction('stationCache', 'readwrite');
      const now = Date.now();
      for (const station of stations) {
        await tx.store.put({
          stationId: station.id,
          station,
          cachedAt: now,
        });
      }
      await tx.done;
    } catch {
      // Ignore cache write errors
    }
  },

  async getCachedStation(stationId: string): Promise<RadioStation | null> {
    try {
      const db = await getDb();
      const row = await db.get('stationCache', stationId);
      return row?.station ?? null;
    } catch {
      return null;
    }
  },

  async saveHealthRecord(record: StationHealthRecord): Promise<void> {
    try {
      const db = await getDb();
      await db.put('health', record);
    } catch {
      // Ignore
    }
  },

  async getHealthRecord(
    stationId: string,
  ): Promise<StationHealthRecord | null> {
    try {
      const db = await getDb();
      return (await db.get('health', stationId)) ?? null;
    } catch {
      return null;
    }
  },

  async getAllHealthRecords(): Promise<Record<string, StationHealthRecord>> {
    try {
      const db = await getDb();
      const all = await db.getAll('health');
      const map: Record<string, StationHealthRecord> = {};
      for (const rec of all) {
        map[rec.stationId] = rec;
      }
      return map;
    } catch {
      return {};
    }
  },

  async getSettings(): Promise<UserSettings | null> {
    try {
      const db = await getDb();
      return (await db.get('settings', 'user')) ?? null;
    } catch {
      return null;
    }
  },

  async saveSettings(settings: UserSettings): Promise<void> {
    try {
      const db = await getDb();
      await db.put('settings', settings, 'user');
    } catch {
      // Ignore
    }
  },

  async resetAllData(): Promise<void> {
    const db = await getDb();
    await Promise.all([
      db.clear('favorites'),
      db.clear('history'),
      db.clear('stationCache'),
      db.clear('health'),
      db.clear('settings'),
    ]);
  },
};
