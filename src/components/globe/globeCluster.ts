import type { RadioStation } from '@/types/radio';
import { haversineDistanceKm, isValidCoordinate } from '@/utils/geo';

export interface StationCluster {
  id: string;
  latitude: number;
  longitude: number;
  stations: RadioStation[];
  primaryStation: RadioStation;
}

/**
 * Spatial grid clustering for 3D globe markers.
 * Prevents thousands of overlapping markers while keeping click targets crisp.
 */
export function clusterStations(
  stations: RadioStation[],
  gridSizeDegrees = 5,
): StationCluster[] {
  const buckets = new Map<string, RadioStation[]>();

  for (const s of stations) {
    if (!isValidCoordinate(s.latitude, s.longitude)) continue;
    const lat = s.latitude as number;
    const lon = s.longitude as number;
    const latBin = Math.floor((lat + 90) / gridSizeDegrees);
    const lonBin = Math.floor((lon + 180) / gridSizeDegrees);
    const key = `${latBin}:${lonBin}`;
    const list = buckets.get(key);
    if (list) {
      list.push(s);
    } else {
      buckets.set(key, [s]);
    }
  }

  const clusters: StationCluster[] = [];
  for (const [key, list] of buckets.entries()) {
    let latSum = 0;
    let lonSum = 0;
    for (const st of list) {
      latSum += st.latitude as number;
      lonSum += st.longitude as number;
    }
    clusters.push({
      id: `cluster:${key}`,
      latitude: latSum / list.length,
      longitude: lonSum / list.length,
      stations: list,
      primaryStation: list[0],
    });
  }

  return clusters;
}

export function findNearbyStations(
  stations: RadioStation[],
  lat: number,
  lon: number,
  radiusKm = 500,
  limit = 25,
): RadioStation[] {
  const scored: Array<{ station: RadioStation; dist: number }> = [];
  for (const s of stations) {
    if (!isValidCoordinate(s.latitude, s.longitude)) continue;
    const dist = haversineDistanceKm(lat, lon, s.latitude!, s.longitude!);
    if (dist <= radiusKm) {
      scored.push({ station: s, dist });
    }
  }
  scored.sort((a, b) => a.dist - b.dist);
  return scored.slice(0, limit).map((item) => item.station);
}
