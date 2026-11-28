import React, { Component, Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import { SkeletonUtils } from 'three-stdlib';
import * as THREE from 'three';
import { getSketchfabModelRelPath, SKETCHFAB_BY_ID } from '../config/sketchfabCatalog';
import sketchfabManifest from '../config/sketchfabManifest.json';
import { useGameStore } from '../systems/gameStore';

const BASE = import.meta.env.BASE_URL;
const availableMap = (sketchfabManifest as { available: Record<string, boolean> }).available;

const CORE_PRELOAD_IDS = [
  'auto_rickshaw',
  'bicycle',
  'scooter',
  'taxi_car',
  'mtc_bus',
  'male_pedestrian',
  'park_bench',
  'street_lamp',
  'coconut_palm',
  'traffic_signal',
];

// Preload core starter/loop Sketchfab GLBs at startup; heavy far-district assets stream via Suspense on demand
CORE_PRELOAD_IDS.forEach((id) => {
  if (!availableMap[id]) return;
  const rel = getSketchfabModelRelPath(id);
  if (rel) {
    useGLTF.preload(`${BASE}${rel}`);
  }
});

const rawBoxCache = new Map<string, { sizeY: number; center: THREE.Vector3; minY: number }>();

class SketchfabErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

function LoadedSketchfabMesh({
  url,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  targetHeight,
  animName,
  timeScale = 1,
  maxDist = 180,
  castShadow = true,
}: {
  url: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  targetHeight?: number;
  animName?: string;
  timeScale?: number;
  maxDist?: number;
  castShadow?: boolean;
}) {
  const { scene, animations } = useGLTF(url);
  const groupRef = useRef<THREE.Group>(null);
  const worldVecRef = useRef(new THREE.Vector3());

  const { clone, normScale, centerOffset } = useMemo(() => {
    const cloned = SkeletonUtils.clone(scene);
    const meshes: THREE.Mesh[] = [];
    cloned.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        meshes.push(mesh);
        if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) {
          mesh.frustumCulled = false;
        }
        const mat = mesh.material as THREE.MeshStandardMaterial | THREE.MeshStandardMaterial[] | undefined;
        const mats = Array.isArray(mat) ? mat : mat ? [mat] : [];
        mats.forEach((m) => {
          if (m.map) m.map.anisotropy = 4;
        });
      }
    });

    const allowCastShadow = castShadow && meshes.length <= 20;
    const allowReceiveShadow = meshes.length <= 40;
    meshes.forEach((mesh) => {
      mesh.castShadow = allowCastShadow;
      mesh.receiveShadow = allowReceiveShadow;
    });

    let bounds = rawBoxCache.get(url);
    if (!bounds) {
      cloned.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(cloned);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      bounds = { sizeY: size.y, center, minY: box.min.y };
      rawBoxCache.set(url, bounds);
    }

    // Auto-normalize arbitrary artist export units (cm/mm/m) & ground min.y = 0
    const s = targetHeight && bounds.sizeY > 0.001 ? (targetHeight / bounds.sizeY) * scale : scale;
    const offset: [number, number, number] = [-bounds.center.x * s, -bounds.minY * s, -bounds.center.z * s];
    return { clone: cloned, normScale: s, centerOffset: offset };
  }, [scene, url, scale, targetHeight, castShadow]);

  const { actions, names } = useAnimations(animations, clone);

  useEffect(() => {
    if (!names.length || !animName) return;
    const lower = animName.toLowerCase();
    const match =
      names.find((n) => n.toLowerCase().includes(lower)) ||
      (lower === 'agree' || lower === 'dance'
        ? names.find((n) => /talk|idle|stand/i.test(n))
        : undefined) ||
      names.find((n) => /idle|stand/i.test(n)) ||
      names[0];
    const action = match ? actions[match] : null;
    if (!action) return;
    Object.values(actions).forEach((a) => {
      if (a && a !== action && a.isRunning()) a.fadeOut(0.2);
    });
    action.reset().fadeIn(0.2).play();
    // If standing idle on a walk-only rig, slow down or hold natural stance instead of walking in place
    const idleFallbackWalk = lower === 'idle' && match ? /walk|rigaction/i.test(match) : false;
    action.setEffectiveTimeScale(idleFallbackWalk ? 0.08 : timeScale);
  }, [actions, names, animName, timeScale]);

  const maxDist2 = maxDist * maxDist;
  useFrame(() => {
    const g = groupRef.current;
    if (!g) return;
    g.getWorldPosition(worldVecRef.current);
    const [px, , pz] = useGameStore.getState().playerPos;
    const dx = worldVecRef.current.x - px;
    const dz = worldVecRef.current.z - pz;
    g.visible = dx * dx + dz * dz < maxDist2;
  });

  return (
    <group ref={groupRef} position={position} rotation={rotation}>
      <primitive object={clone} scale={normScale} position={centerOffset} />
    </group>
  );
}

/**
 * Drop-in Sketchfab model replacement slot:
 * Renders the downloaded local Sketchfab GLB (with SkeletonUtils cloning,
 * AnimationMixer, PBR shadows, and distance-LOD visibility) when available in
 * public/assets/sketchfab/, and seamlessly preserves fallback gameplay geometry
 * until the model is downloaded.
 */
export function SketchfabSlot({
  id,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scaleMultiplier = 1,
  animName,
  timeScale = 1,
  maxDist = 180,
  castShadow = true,
  fallback,
}: {
  id: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scaleMultiplier?: number;
  animName?: string;
  timeScale?: number;
  maxDist?: number;
  castShadow?: boolean;
  fallback: React.ReactNode;
}) {
  const entry = SKETCHFAB_BY_ID[id];
  const relPath = getSketchfabModelRelPath(id);
  if (!entry || !relPath) {
    return <>{fallback}</>;
  }

  const url = `${BASE}${relPath}`;
  const finalPos: [number, number, number] = [
    position[0],
    position[1] + (entry.yOffset ?? 0),
    position[2],
  ];
  const finalRot: [number, number, number] = [
    rotation[0],
    rotation[1] + (entry.defaultRotY ?? 0),
    rotation[2],
  ];
  const finalScale = entry.defaultScale * scaleMultiplier;

  return (
    <SketchfabErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <LoadedSketchfabMesh
          url={url}
          position={finalPos}
          rotation={finalRot}
          scale={finalScale}
          targetHeight={entry.targetHeight}
          animName={animName}
          timeScale={timeScale}
          maxDist={maxDist}
          castShadow={castShadow}
        />
      </Suspense>
    </SketchfabErrorBoundary>
  );
}
