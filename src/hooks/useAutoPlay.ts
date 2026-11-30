import { useCallback, useEffect, useState, type MutableRefObject } from 'react';

export type AutoPlayPhase = 'idle' | 'playing' | 'holding' | 'rewinding';

export interface AutoPlayState {
  active: boolean;
  phase: AutoPlayPhase;
  holdProgress: number; // 0 -> 1 over the 5s end pause
  holdSecondsLeft: number; // 5 -> 1 countdown
}

const HOLD_DURATION_SEC = 5.0;
const REWIND_DURATION_SEC = 1.45;
const PLAY_SPEED_PER_SEC = 0.045;

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

interface UseAutoPlayOptions {
  paused: boolean;
  progressRef: MutableRefObject<number>;
  onProgress: (next: number) => void;
}

export function useAutoPlay({ paused, progressRef, onProgress }: UseAutoPlayOptions) {
  const [active, setActive] = useState(false);
  const [phase, setPhase] = useState<AutoPlayPhase>('idle');
  const [holdProgress, setHoldProgress] = useState(0);
  const [holdSecondsLeft, setHoldSecondsLeft] = useState(5);

  const stop = useCallback(() => {
    setActive(false);
    setPhase('idle');
    setHoldProgress(0);
    setHoldSecondsLeft(5);
  }, []);

  const toggle = useCallback(() => {
    setActive((prev) => !prev);
  }, []);

  useEffect(() => {
    if (!active || paused) {
      if (!active) {
        setPhase('idle');
        setHoldProgress(0);
        setHoldSecondsLeft(5);
      }
      return;
    }

    let rafId = 0;
    let prev = performance.now();
    let currentPhase: AutoPlayPhase = progressRef.current >= 0.999 ? 'holding' : 'playing';
    let phaseElapsed = 0;
    let currentP = progressRef.current;

    setPhase(currentPhase);

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - prev) / 1000));
      prev = now;

      if (currentPhase === 'playing') {
        currentP = Math.min(1, currentP + dt * PLAY_SPEED_PER_SEC);
        onProgress(currentP);
        if (currentP >= 1) {
          currentPhase = 'holding';
          phaseElapsed = 0;
          setPhase('holding');
          setHoldProgress(0);
          setHoldSecondsLeft(Math.ceil(HOLD_DURATION_SEC));
        }
      } else if (currentPhase === 'holding') {
        phaseElapsed += dt;
        const frac = clamp01(phaseElapsed / HOLD_DURATION_SEC);
        setHoldProgress(frac);
        setHoldSecondsLeft(Math.max(1, Math.ceil(HOLD_DURATION_SEC - phaseElapsed)));

        if (phaseElapsed >= HOLD_DURATION_SEC) {
          currentPhase = 'rewinding';
          phaseElapsed = 0;
          setPhase('rewinding');
          setHoldProgress(1);
        }
      } else if (currentPhase === 'rewinding') {
        phaseElapsed += dt;
        const frac = clamp01(phaseElapsed / REWIND_DURATION_SEC);
        currentP = 1 - easeInOutCubic(frac);
        onProgress(currentP);

        if (frac >= 1) {
          currentP = 0;
          onProgress(0);
          currentPhase = 'playing';
          phaseElapsed = 0;
          setPhase('playing');
          setHoldProgress(0);
          setHoldSecondsLeft(Math.ceil(HOLD_DURATION_SEC));
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [active, paused, progressRef, onProgress]);

  const autoPlayState: AutoPlayState = {
    active,
    phase,
    holdProgress,
    holdSecondsLeft,
  };

  return { autoPlayState, stopAutoPlay: stop, toggleAutoPlay: toggle };
}
