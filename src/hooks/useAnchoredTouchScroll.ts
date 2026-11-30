import { useEffect, useRef, type MutableRefObject } from 'react';
import { CHAPTERS } from '../content/profile';
import { getActiveChapterIndex } from '../theme/timePalette';

// Minimum vertical drag (px) before any visual scrub starts — prevents accidental taps/misclicks
const MIN_SCROLL_DEADZONE_PX = 20;
// Deliberate vertical distance (px) required to commit a page turn to the next/previous anchor
const COMMIT_DISTANCE_PX = 68;
// Alternate crisp flick commit threshold (velocity in px/ms + minimum travel)
const FLICK_MIN_DISTANCE_PX = 34;
const FLICK_VELOCITY_PX_PER_MS = 0.42;

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function isFormControlOrScrollableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;

  // Never hijack form controls or range sliders
  if (target.closest('input, textarea, select, [role="slider"]')) {
    return true;
  }

  // Respect genuinely overflowing scrollable containers (e.g. an expanded reading panel)
  let node: Element | null = target;
  while (node && node !== document.body) {
    const style = window.getComputedStyle(node);
    const overflowY = style.overflowY;
    if (
      (overflowY === 'auto' || overflowY === 'scroll') &&
      node.scrollHeight > node.clientHeight + 2
    ) {
      return true;
    }
    node = node.parentElement;
  }

  return false;
}

interface UseAnchoredTouchScrollOptions {
  enabled: boolean;
  progressRef: MutableRefObject<number>;
  isSnappingRef: MutableRefObject<boolean>;
  onInteractionStart: () => void;
  onLiveProgress: (next: number) => void;
  onSnapToProgress: (target: number) => void;
}

/**
 * Anchored vertical scroll page-turn handler for mobile and tablet touchscreens.
 *
 * - Enforces a 20px deadzone so taps on cards/buttons never nudge the page.
 * - Strictly restricts each scroll gesture to ±1 chapter around the current settled chapter
 *   (e.g., 01 ↔ 02; 02 ↔ 01/03; 03 ↔ 02/04; 04 ↔ 03) and waits for the snap to settle before
 *   allowing the next step.
 * - Suppresses any synthetic click event immediately after a locked vertical drag.
 */
export function useAnchoredTouchScroll({
  enabled,
  progressRef,
  isSnappingRef,
  onInteractionStart,
  onLiveProgress,
  onSnapToProgress,
}: UseAnchoredTouchScrollOptions) {
  const dragRef = useRef({
    active: false,
    locked: false,
    startX: 0,
    startY: 0,
    anchorIndex: 0,
    startProgress: 0,
    lastProgress: 0,
    lastY: 0,
    lastTime: 0,
    velocityY: 0,
    suppressClickUntil: 0,
  });

  useEffect(() => {
    if (!enabled) return;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      if (isSnappingRef.current) return;
      if (isFormControlOrScrollableTarget(e.target)) return;

      const touch = e.touches[0];
      const currentProgress = progressRef.current;
      const anchorIndex = getActiveChapterIndex(currentProgress);

      dragRef.current = {
        ...dragRef.current,
        active: true,
        locked: false,
        startX: touch.clientX,
        startY: touch.clientY,
        anchorIndex,
        startProgress: currentProgress,
        lastProgress: currentProgress,
        lastY: touch.clientY,
        lastTime: performance.now(),
        velocityY: 0,
      };
    };

    const onTouchMove = (e: TouchEvent) => {
      const state = dragRef.current;
      if (!state.active || e.touches.length !== 1) return;

      const touch = e.touches[0];
      const dx = touch.clientX - state.startX;
      const dy = touch.clientY - state.startY;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);

      if (!state.locked) {
        // Cancel gesture if the user is clearly swiping horizontally instead of scrolling vertically
        if (absDx > MIN_SCROLL_DEADZONE_PX && absDx > absDy) {
          state.active = false;
          return;
        }
        // Stay completely still inside the minimum scroll deadzone so taps work normally
        if (absDy < MIN_SCROLL_DEADZONE_PX || absDy < absDx * 1.15) {
          return;
        }
        state.locked = true;
        onInteractionStart();
      }

      e.preventDefault();

      const now = performance.now();
      const dt = Math.max(1, now - state.lastTime);
      state.velocityY = (touch.clientY - state.lastY) / dt;
      state.lastY = touch.clientY;
      state.lastTime = now;

      // Subtract deadzone so live movement starts smoothly from 0 without a jump
      const effectiveDy = dy - Math.sign(dy) * MIN_SCROLL_DEADZONE_PX;
      const dragSpan = Math.max(150, window.innerHeight * 0.24);
      const stepSize = 1 / (CHAPTERS.length - 1);

      // Strictly clamp scrolling to ±1 chapter around the gesture's starting anchor
      const minIndex = Math.max(0, state.anchorIndex - 1);
      const maxIndex = Math.min(CHAPTERS.length - 1, state.anchorIndex + 1);
      const minStop = CHAPTERS[minIndex].stop;
      const maxStop = CHAPTERS[maxIndex].stop;

      // Finger moves up (dy < 0) -> scroll forward toward next anchor
      const deltaProgress = (-effectiveDy / dragSpan) * stepSize;
      const targetProgress = clamp01(
        Math.max(minStop, Math.min(maxStop, state.startProgress + deltaProgress)),
      );

      state.lastProgress = targetProgress;
      onLiveProgress(targetProgress);
    };

    const finishGesture = () => {
      const state = dragRef.current;
      if (!state.active) return;
      const wasLocked = state.locked;
      state.active = false;
      state.locked = false;

      if (!wasLocked) return;

      // Prevent a synthetic click firing on a card/button right after a vertical scroll drag
      state.suppressClickUntil = performance.now() + 350;

      const minIndex = Math.max(0, state.anchorIndex - 1);
      const maxIndex = Math.min(CHAPTERS.length - 1, state.anchorIndex + 1);
      const anchorStop = CHAPTERS[state.anchorIndex].stop;
      const stepSize = 1 / (CHAPTERS.length - 1);

      const totalDy = state.lastY - state.startY;
      const absDy = Math.abs(totalDy);
      const moved = state.lastProgress - anchorStop;

      // Scroll up gesture (finger upward, totalDy < 0) moves to next chapter (+1)
      const direction: -1 | 1 = totalDy < 0 ? 1 : -1;
      const sameDirFlick =
        absDy >= FLICK_MIN_DISTANCE_PX &&
        Math.abs(state.velocityY) >= FLICK_VELOCITY_PX_PER_MS &&
        Math.sign(state.velocityY) === Math.sign(totalDy);

      const isLoopForward = state.anchorIndex === CHAPTERS.length - 1 && direction === 1;
      const isLoopBackward = state.anchorIndex === 0 && direction === -1;

      let targetIndex = state.anchorIndex;
      if ((isLoopForward || isLoopBackward) && (absDy >= COMMIT_DISTANCE_PX || sameDirFlick)) {
        // Wrap around seamlessly between 04 (Nocturne) and 01 (Dawn)
        targetIndex = isLoopForward ? 0 : CHAPTERS.length - 1;
      } else if (Math.abs(moved) >= stepSize * 0.45) {
        targetIndex = Math.max(
          minIndex,
          Math.min(maxIndex, state.anchorIndex + (moved > 0 ? 1 : -1)),
        );
      } else if (absDy >= COMMIT_DISTANCE_PX || sameDirFlick) {
        targetIndex = Math.max(minIndex, Math.min(maxIndex, state.anchorIndex + direction));
      }

      onSnapToProgress(CHAPTERS[targetIndex].stop);
    };

    const onClickCapture = (e: MouseEvent) => {
      if (performance.now() < dragRef.current.suppressClickUntil) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', finishGesture, { passive: true });
    window.addEventListener('touchcancel', finishGesture, { passive: true });
    window.addEventListener('click', onClickCapture, true);
    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', finishGesture);
      window.removeEventListener('touchcancel', finishGesture);
      window.removeEventListener('click', onClickCapture, true);
    };
  }, [enabled, progressRef, isSnappingRef, onInteractionStart, onLiveProgress, onSnapToProgress]);
}
