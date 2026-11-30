import * as THREE from 'three';

const MAX_RIPPLES = 6;

interface RippleMeta {
  active: boolean;
  spawnTime: number;
  duration: number;
}

export interface RippleScheduler {
  rippleUniforms: THREE.Vector4[];
  rippleParamUniforms: THREE.Vector4[];
  update: (elapsed: number, reducedMotion: boolean) => void;
}

function pickRandomOpenWaterPoint(): [number, number] {
  for (let attempt = 0; attempt < 24; attempt++) {
    const x = (Math.random() * 2 - 1) * 11.5;
    const z = -9.5 + Math.random() * 20.5;
    const inPlinth = Math.abs(x) < 4.7 && Math.abs(z - 0.25) < 3.9;
    const inRock1 = Math.hypot(x + 12.8, z + 9.5) < 4.2;
    const inRock2 = Math.hypot(x - 14.5, z + 13.2) < 4.6;
    if (!inPlinth && !inRock1 && !inRock2) {
      return [x, z];
    }
  }
  return [-3.5 + Math.random() * 7.0, 5.2 + Math.random() * 4.5];
}

/**
 * Zero-GC scheduler that spawns randomized open-water ripples at unpredictable intervals.
 */
export function createRippleScheduler(): RippleScheduler {
  const rippleUniforms = Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector4(0, 0, -1, 1));
  const rippleParamUniforms = Array.from(
    { length: MAX_RIPPLES },
    () => new THREE.Vector4(4.5, 0.5, 13.5, 0),
  );
  const rippleMeta: RippleMeta[] = Array.from({ length: MAX_RIPPLES }, () => ({
    active: false,
    spawnTime: 0,
    duration: 4.5,
  }));

  const spawn = (currentElapsed: number, initialAge = 0) => {
    let slotIdx = rippleMeta.findIndex((r) => !r.active);
    if (slotIdx === -1) {
      let oldestAge = -1;
      slotIdx = 0;
      for (let i = 0; i < MAX_RIPPLES; i++) {
        const age = currentElapsed - rippleMeta[i].spawnTime;
        if (age > oldestAge) {
          oldestAge = age;
          slotIdx = i;
        }
      }
    }

    const [rx, rz] = pickRandomOpenWaterPoint();
    const duration = 3.8 + Math.random() * 2.8;
    const maxRadius = 3.2 + Math.random() * 3.4;
    const amplitude = 0.42 + Math.random() * 0.24;
    const waveFreq = 11.5 + Math.random() * 4.5;

    rippleMeta[slotIdx].active = true;
    rippleMeta[slotIdx].spawnTime = currentElapsed - initialAge;
    rippleMeta[slotIdx].duration = duration;

    rippleUniforms[slotIdx].set(rx, rz, initialAge, duration);
    rippleParamUniforms[slotIdx].set(maxRadius, amplitude, waveFreq, 0);
  };

  // Pre-seed two staggered ripples on arrival
  spawn(0, 0.9 + Math.random() * 1.1);
  spawn(0, 2.2 + Math.random() * 1.2);
  let nextSpawnTime = 0.65 + Math.random() * 1.6;

  return {
    rippleUniforms,
    rippleParamUniforms,
    update(elapsed: number, reducedMotion: boolean) {
      if (!reducedMotion && elapsed >= nextSpawnTime) {
        spawn(elapsed, 0);
        nextSpawnTime = elapsed + 0.8 + Math.random() * 2.4;
      }

      for (let i = 0; i < MAX_RIPPLES; i++) {
        const meta = rippleMeta[i];
        if (!meta.active) continue;
        const age = elapsed - meta.spawnTime;
        if (age >= meta.duration) {
          meta.active = false;
          rippleUniforms[i].z = -1;
        } else {
          rippleUniforms[i].z = age;
        }
      }
    },
  };
}
