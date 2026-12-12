import { Html } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { RadioStation } from '@/types/radio';
import { latLonToVector3 } from '@/utils/geo';
import { clusterStations, type StationCluster } from './globeCluster';

interface StationMarkersProps {
  stations: RadioStation[];
  selectedStation: RadioStation | null;
  playingStationId?: string | null;
  onSelectCluster: (cluster: StationCluster) => void;
}

const MARKER_RADIUS = 1.018;

export function StationMarkers({
  stations,
  selectedStation,
  playingStationId,
  onSelectCluster,
}: StationMarkersProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const pulseRef = useRef<THREE.Mesh>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const clusters = useMemo(() => clusterStations(stations, 4.5), [stations]);

  const positions = useMemo(() => {
    return clusters.map((c) => latLonToVector3(c.latitude, c.longitude, MARKER_RADIUS));
  }, [clusters]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    for (let i = 0; i < clusters.length; i++) {
      const [x, y, z] = positions[i];
      dummy.position.set(x, y, z);
      const count = clusters[i].stations.length;
      const baseScale = count > 8 ? 1.45 : count > 2 ? 1.15 : 0.85;
      const isHovered = i === hoveredIndex;
      const scale = isHovered ? baseScale * 1.6 : baseScale;
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      const hasPlaying =
        playingStationId &&
        clusters[i].stations.some((s) => s.id === playingStationId);
      if (hasPlaying) {
        color.set('#a78bfa');
      } else if (isHovered) {
        color.set('#ffffff');
      } else if (count > 5) {
        color.set('#38bdf8');
      } else {
        color.set('#22d3ee');
      }
      mesh.setColorAt(i, color);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [clusters, positions, hoveredIndex, playingStationId]);

  // Pulse animation for selected station
  useFrame(({ clock }) => {
    if (!pulseRef.current) return;
    const t = clock.getElapsedTime();
    const s = 1 + Math.sin(t * 4) * 0.28;
    pulseRef.current.scale.setScalar(s);
  });

  const activeStation = selectedStation;
  const activePos = useMemo(() => {
    if (
      activeStation?.latitude === undefined ||
      activeStation?.longitude === undefined
    ) {
      return null;
    }
    return latLonToVector3(
      activeStation.latitude,
      activeStation.longitude,
      MARKER_RADIUS + 0.008,
    );
  }, [activeStation]);

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (typeof e.instanceId === 'number' && clusters[e.instanceId]) {
      onSelectCluster(clusters[e.instanceId]);
    }
  };

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (typeof e.instanceId === 'number') {
      setHoveredIndex(e.instanceId);
      document.body.style.cursor = 'pointer';
    }
  };

  const handlePointerOut = () => {
    setHoveredIndex(null);
    document.body.style.cursor = 'auto';
  };

  const hoveredCluster =
    hoveredIndex !== null ? clusters[hoveredIndex] : null;
  const hoveredPos =
    hoveredIndex !== null ? positions[hoveredIndex] : null;

  return (
    <group>
      {clusters.length > 0 && (
        <instancedMesh
          ref={meshRef}
          args={[undefined, undefined, clusters.length]}
          onClick={handleClick}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
        >
          <sphereGeometry args={[0.014, 10, 10]} />
          <meshBasicMaterial toneMapped={false} />
        </instancedMesh>
      )}

      {activePos && (
        <mesh ref={pulseRef} position={activePos}>
          <sphereGeometry args={[0.024, 16, 16]} />
          <meshBasicMaterial
            color="#a78bfa"
            transparent
            opacity={0.75}
            toneMapped={false}
          />
        </mesh>
      )}

      {hoveredCluster && hoveredPos && (
        <Html position={hoveredPos} center distanceFactor={3.5} zIndexRange={[20, 0]}>
          <div className="pointer-events-none whitespace-nowrap rounded-lg border border-cyan-400/30 bg-[#060b19]/95 px-2.5 py-1.5 text-xs shadow-xl backdrop-blur-md">
            <div className="font-medium text-white">
              {hoveredCluster.primaryStation.name}
            </div>
            <div className="text-[11px] text-cyan-300">
              {[
                hoveredCluster.primaryStation.city,
                hoveredCluster.primaryStation.country,
              ]
                .filter(Boolean)
                .join(', ')}
              {hoveredCluster.stations.length > 1 &&
                ` (+${hoveredCluster.stations.length - 1})`}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}
