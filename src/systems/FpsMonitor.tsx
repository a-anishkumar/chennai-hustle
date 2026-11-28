import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGameStore } from './gameStore';
import type { VehicleType } from './SaveSystem';

export function FpsMonitor() {
  const { gl } = useThree();
  const frames = useRef(0);
  const elapsed = useRef(0);
  const lowFpsStreak = useRef(0);

  useEffect(() => {
    const cores = navigator.hardwareConcurrency || 4;
    const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory || 4;
    const recommended = cores >= 16 && mem >= 16 ? 'high' : cores <= 2 || mem <= 2 ? 'low' : 'medium';
    const s = useGameStore.getState();
    if (s.quality === 'medium' && recommended !== 'medium') {
      s.setQuality(recommended);
    }

    if (import.meta.env.DEV) {
      (window as unknown as Record<string, unknown>).__CHENNAI_DEV_PREVIEW__ = (opts: {
        pos?: [number, number, number];
        vehicle?: VehicleType;
        timeOfDay?: number;
      }) => {
        const cur = useGameStore.getState();
        useGameStore.setState({
          ...(opts.pos ? { pendingTeleport: opts.pos } : {}),
          ...(opts.vehicle
            ? {
                currentVehicle: opts.vehicle,
                unlockedVehicles: cur.unlockedVehicles.includes(opts.vehicle)
                  ? cur.unlockedVehicles
                  : [...cur.unlockedVehicles, opts.vehicle],
              }
            : {}),
          ...(opts.timeOfDay !== undefined ? { timeOfDay: opts.timeOfDay } : {}),
        });
      };
    }
  }, []);

  useFrame((_, delta) => {
    frames.current += 1;
    elapsed.current += delta;
    if (elapsed.current >= 1.0) {
      const fps = Math.round(frames.current / elapsed.current);
      frames.current = 0;
      elapsed.current = 0;
      const s = useGameStore.getState();
      s.setFps(fps);
      if (s.isStarted && fps > 0 && fps < 20) {
        lowFpsStreak.current += 1;
        if (lowFpsStreak.current >= 4) {
          lowFpsStreak.current = 0;
          if (s.quality === 'high') s.setQuality('medium');
          else if (s.quality === 'medium') s.setQuality('low');
        }
      } else {
        lowFpsStreak.current = 0;
      }
      (window as unknown as Record<string, unknown>).__CHENNAI_DEBUG__ = {
        fps,
        quality: s.quality,
        weather: s.weather,
        playerPos: s.playerPos,
        currentChunk: s.currentChunk,
        timeOfDay: s.timeOfDay,
        currentVehicle: s.currentVehicle,
        money: s.money,
        drawCalls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
      };
    }
  });

  return null;
}
