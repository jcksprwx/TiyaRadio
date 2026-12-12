import { OrbitControls, Stars } from '@react-three/drei';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { RadioStation } from '@/types/radio';
import { useGlobeStore } from '@/stores/globeStore';
import { latLonToVector3 } from '@/utils/geo';
import { StationMarkers } from './StationMarkers';
import type { StationCluster } from './globeCluster';

interface EarthGlobeProps {
  stations: RadioStation[];
  playingStationId?: string | null;
  autoRotate: boolean;
  onSelectCluster: (cluster: StationCluster) => void;
  onClickGlobeSurface: (lat: number, lon: number) => void;
}

/**
 * Generates a crisp procedural Earth texture (ocean, subtle graticule,
 * and stylized continental silhouettes) so the globe renders reliably offline
 * and without external texture CORS failures.
 */
function createEarthTexture(): THREE.CanvasTexture {
  const width = 1024;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Deep ocean gradient
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, height);
  oceanGrad.addColorStop(0, '#071329');
  oceanGrad.addColorStop(0.5, '#091b38');
  oceanGrad.addColorStop(1, '#071329');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle lat/lon graticule lines
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.08)';
  ctx.lineWidth = 1;
  for (let lon = -180; lon <= 180; lon += 15) {
    const x = ((lon + 180) / 360) * width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const y = ((90 - lat) / 180) * height;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Equator accent
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.16)';
  ctx.beginPath();
  ctx.moveTo(0, height / 2);
  ctx.lineTo(width, height / 2);
  ctx.stroke();

  // Simplified continental landmass polygons (lat/lon approximations)
  const continents: Array<Array<[number, number]>> = [
    // North America
    [
      [-168, 66], [-140, 70], [-100, 72], [-78, 63], [-55, 52], [-66, 44],
      [-76, 35], [-81, 25], [-90, 29], [-97, 26], [-96, 19], [-84, 10],
      [-78, 8], [-92, 14], [-106, 20], [-115, 31], [-124, 40], [-130, 54], [-152, 60],
    ],
    // Greenland
    [[-52, 60], [-42, 60], [-20, 70], [-22, 81], [-55, 82], [-70, 76]],
    // South America
    [
      [-78, 10], [-62, 11], [-50, 1], [-35, -6], [-38, -14], [-41, -22],
      [-48, -28], [-58, -38], [-67, -50], [-69, -55], [-75, -48], [-72, -30],
      [-71, -18], [-81, -5],
    ],
    // Europe
    [
      [-9, 37], [-9, 43], [-2, 43], [-5, 48], [2, 51], [8, 54], [5, 60],
      [14, 68], [28, 71], [42, 67], [48, 55], [40, 46], [29, 41], [23, 38],
      [18, 40], [12, 42], [9, 44], [3, 43], [-5, 36],
    ],
    // Africa
    [
      [-17, 15], [-13, 28], [-6, 36], [10, 37], [12, 33], [25, 32], [33, 31],
      [43, 12], [51, 12], [41, -2], [40, -15], [35, -24], [28, -33], [18, -35],
      [14, -22], [12, -6], [9, 4], [-8, 5], [-16, 11],
    ],
    // Asia
    [
      [28, 41], [42, 43], [52, 40], [60, 55], [68, 70], [105, 76], [140, 72],
      [172, 66], [162, 55], [142, 53], [132, 43], [122, 38], [122, 30],
      [114, 22], [108, 16], [104, 2], [99, 8], [96, 16], [90, 22], [80, 13],
      [77, 8], [72, 20], [67, 24], [56, 26], [48, 30], [43, 13], [35, 31],
    ],
    // Australia
    [
      [114, -22], [129, -14], [136, -12], [142, -11], [150, -22], [153, -28],
      [149, -37], [140, -38], [130, -32], [115, -34], [113, -26],
    ],
    // Japan / Indonesia / UK accents
    [[130, 32], [136, 35], [141, 41], [145, 44], [140, 36]],
    [[-6, 50], [1, 51], [-1, 58], [-6, 57]],
    [[96, 5], [105, -6], [114, -8], [104, -1]],
  ];

  ctx.fillStyle = '#13274a';
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
  ctx.lineWidth = 1.4;

  for (const poly of continents) {
    ctx.beginPath();
    poly.forEach(([lon, lat], idx) => {
      const x = ((lon + 180) / 360) * width;
      const y = ((90 - lat) / 180) * height;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function EarthGlobe({
  stations,
  playingStationId,
  autoRotate,
  onSelectCluster,
  onClickGlobeSurface,
}: EarthGlobeProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const selectedStation = useGlobeStore((s) => s.selectedStation);
  const target = useGlobeStore((s) => s.target);
  const resetNonce = useGlobeStore((s) => s.resetNonce);

  const earthTexture = useMemo(() => createEarthTexture(), []);

  useEffect(() => {
    return () => {
      earthTexture.dispose();
    };
  }, [earthTexture]);

  // Smooth camera transition to target coordinates
  const desiredCamPos = useRef<THREE.Vector3 | null>(null);

  useEffect(() => {
    if (!target) return;
    const dist = target.zoom ?? 2.15;
    const [x, y, z] = latLonToVector3(target.latitude, target.longitude, dist);
    desiredCamPos.current = new THREE.Vector3(x, y, z);
  }, [target]);

  useEffect(() => {
    if (resetNonce === 0) return;
    desiredCamPos.current = new THREE.Vector3(0, 0.5, 2.75);
  }, [resetNonce]);

  useFrame((_, delta) => {
    if (desiredCamPos.current) {
      camera.position.lerp(desiredCamPos.current, Math.min(1, delta * 4.5));
      if (camera.position.distanceTo(desiredCamPos.current) < 0.02) {
        desiredCamPos.current = null;
      }
      controlsRef.current?.update();
    }
  });

  const handleSurfaceClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const p = e.point.clone().normalize();
    const lat = 90 - Math.acos(THREE.MathUtils.clamp(p.y, -1, 1)) * (180 / Math.PI);
    const lon = Math.atan2(p.z, -p.x) * (180 / Math.PI) - 180;
    const normalizedLon = ((lon + 540) % 360) - 180;
    onClickGlobeSurface(lat, normalizedLon);
  };

  return (
    <>
      <color attach="background" args={['#060b19']} />
      <ambientLight intensity={0.65} color="#cbd5e1" />
      <directionalLight position={[5, 3, 5]} intensity={1.15} color="#e0f2fe" />
      <pointLight position={[-4, -2, -4]} intensity={0.45} color="#8b5cf6" />

      <Stars
        radius={80}
        depth={40}
        count={2200}
        factor={3}
        saturation={0.2}
        fade
        speed={0.4}
      />

      <group>
        {/* Main Earth Sphere */}
        <mesh onClick={handleSurfaceClick}>
          <sphereGeometry args={[1, 64, 64]} />
          <meshPhongMaterial
            map={earthTexture}
            specular={new THREE.Color('#1e3a5f')}
            shininess={12}
          />
        </mesh>

        {/* Subtle Atmospheric Rim Glow */}
        <mesh scale={[1.045, 1.045, 1.045]}>
          <sphereGeometry args={[1, 48, 48]} />
          <meshBasicMaterial
            color="#22d3ee"
            transparent
            opacity={0.08}
            side={THREE.BackSide}
          />
        </mesh>

        {/* Station Markers */}
        <StationMarkers
          stations={stations}
          selectedStation={selectedStation}
          playingStationId={playingStationId}
          onSelectCluster={onSelectCluster}
        />
      </group>

      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enableDamping
        dampingFactor={0.07}
        rotateSpeed={0.65}
        zoomSpeed={0.8}
        minDistance={1.35}
        maxDistance={4.2}
        autoRotate={autoRotate && !selectedStation}
        autoRotateSpeed={0.45}
      />
    </>
  );
}
