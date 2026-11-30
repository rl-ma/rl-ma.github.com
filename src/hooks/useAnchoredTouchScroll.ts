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
  onInteractionStart: () => void;
  onLiveProgress: (next: number) => void;
  onSnapToProgress: (target: number) => void;
}

/**
 * Anchored vertical scroll page-turn handler for mobile and tablet touchscreens.
 *
 * - Enforces a 20px deadzone so taps on cards/buttons never nudge the page.
 * - Allows vertical drags initiated anywhere inside the sheet (including over Experience cards)
 *   to scrub and commit cleanly to the next/previous anchor (05:30, 11:15, 17:00, 22:45).
 * - Suppresses any synthetic click event immediately after a locked vertical drag.
 */
export function useAnchoredTouchScroll({
  enabled,
  progressRef,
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
    lastY: 0,
    lastTime: 0,
    velocityY: 0,
    suppressClickUntil: 0,
  });

  useEffect(() => {
    if (!enabled) return;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      if (isFormControlOrScrollableTarget(e.target)) return;

      const touch = e.touches[0];
      dragRef.current = {
        ...dragRef.current,
        active: true,
        locked: false,
        startX: touch.clientX,
        startY: touch.clientY,
        anchorIndex: getActiveChapterIndex(progressRef.current),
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
      // Finger moves up (dy < 0) -> scroll forward toward next anchor; clamp to ±1 page per gesture
      const stepFraction = Math.max(-1, Math.min(1, -effectiveDy / dragSpan));

      const anchorStop = CHAPTERS[state.anchorIndex].stop;
      const stepSize = 1 / (CHAPTERS.length - 1);

      // Gentle edge resistance if already at 05:30 (top) or 22:45 (bottom)
      let targetProgress = anchorStop + stepFraction * stepSize;
      if (state.anchorIndex === 0 && stepFraction < 0) {
        targetProgress = 0;
      } else if (state.anchorIndex === CHAPTERS.length - 1 && stepFraction > 0) {
        targetProgress = 1;
      }

      onLiveProgress(clamp01(targetProgress));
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

      const totalDy = state.lastY - state.startY;
      const absDy = Math.abs(totalDy);
      // Scroll up gesture (finger upward, totalDy < 0) moves to next chapter (+1)
      const direction: -1 | 1 = totalDy < 0 ? 1 : -1;
      const sameDirFlick =
        absDy >= FLICK_MIN_DISTANCE_PX &&
        Math.abs(state.velocityY) >= FLICK_VELOCITY_PX_PER_MS &&
        Math.sign(state.velocityY) === Math.sign(totalDy);

      const shouldCommit = absDy >= COMMIT_DISTANCE_PX || sameDirFlick;

      const targetIndex = shouldCommit
        ? Math.max(0, Math.min(CHAPTERS.length - 1, state.anchorIndex + direction))
        : state.anchorIndex;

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
  }, [enabled, progressRef, onInteractionStart, onLiveProgress, onSnapToProgress]);
}
