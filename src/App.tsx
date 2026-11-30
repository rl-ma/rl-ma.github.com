import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BlogView } from './components/BlogView';
import { DesktopTimeDock } from './components/DesktopTimeDock';
import { MobileSwipeDock } from './components/MobileSwipeDock';
import { TopBar } from './components/TopBar';
import { WorkDetailModal, type WorkDetailSelection } from './components/WorkDetailModal';
import {
  CHAPTERS,
  type ChapterId,
  type ExperienceItem,
  PORTFOLIO_PROFILE,
  type ShowcaseItem,
} from './content/profile';
import { useAnchoredTouchScroll } from './hooks/useAnchoredTouchScroll';
import { useAutoPlay } from './hooks/useAutoPlay';
import { usePortfolioRouter } from './hooks/usePortfolioRouter';
import { DitherCanvas } from './scene/DitherCanvas';
import { getActiveChapterIndex, interpolatePalette } from './theme/timePalette';

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function getStopForChapterId(chapterId: ChapterId | null): number {
  if (!chapterId) return 0;
  return CHAPTERS.find((c) => c.id === chapterId)?.stop ?? 0;
}

function getChapterIdForStop(stop: number): ChapterId {
  return CHAPTERS[getActiveChapterIndex(stop)]?.id ?? 'summary';
}

export default function App() {
  const profile = PORTFOLIO_PROFILE;
  const [hasInteracted, setHasInteracted] = useState(false);
  const [selectedDetail, setSelectedDetail] = useState<WorkDetailSelection | null>(null);
  const [viewportWidth, setViewportWidth] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1440,
  );
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  const isMobile = viewportWidth < 768;
  // Enable anchored vertical touch scrolling on mobile and tablet viewports
  const isTouchViewport = viewportWidth < 1180;

  // Smooth anchor-snap animation handle so progress bar, clock, and 3D scene glide in lockstep
  const snapAnimRef = useRef<number>(0);
  const isSnappingRef = useRef<boolean>(false);

  const cancelSnapAnimation = useCallback(() => {
    if (snapAnimRef.current) {
      cancelAnimationFrame(snapAnimRef.current);
      snapAnimRef.current = 0;
    }
    isSnappingRef.current = false;
  }, []);

  const [progress, setProgress] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    const rawHash = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
    const match = CHAPTERS.find((c) => c.id === rawHash);
    return match ? match.stop : 0;
  });

  const progressRef = useRef(progress);
  progressRef.current = progress;

  const animateProgressTo = useCallback(
    (rawTarget: number) => {
      cancelSnapAnimation();
      const target = clamp01(rawTarget);
      const start = progressRef.current;

      if (reducedMotion || Math.abs(target - start) < 0.002) {
        setProgress(target);
        return;
      }

      isSnappingRef.current = true;
      const durationMs = Math.max(200, Math.min(340, Math.abs(target - start) * 820));
      const startedAt = performance.now();

      const step = (now: number) => {
        const frac = Math.min(1, (now - startedAt) / durationMs);
        const next = start + (target - start) * easeOutCubic(frac);
        setProgress(next);

        if (frac < 1) {
          snapAnimRef.current = requestAnimationFrame(step);
        } else {
          snapAnimRef.current = 0;
          isSnappingRef.current = false;
          setProgress(target);
        }
      };

      snapAnimRef.current = requestAnimationFrame(step);
    },
    [cancelSnapAnimation, reducedMotion],
  );

  useEffect(() => cancelSnapAnimation, [cancelSnapAnimation]);

  const modalOpen = selectedDetail !== null;

  const handleRouterEnterBlog = useCallback(() => {
    cancelSnapAnimation();
    setSelectedDetail(null);
  }, [cancelSnapAnimation]);

  const lastSyncedChapterRef = useRef<ChapterId>(CHAPTERS[getActiveChapterIndex(progress)].id);

  const handleRouterNavigateChapter = useCallback(
    (chapterId: ChapterId) => {
      setSelectedDetail(null);
      lastSyncedChapterRef.current = chapterId;
      animateProgressTo(getStopForChapterId(chapterId));
    },
    [animateProgressTo],
  );

  const { activeView, activeBlogSlug, openBlog, openPortfolio, syncChapterHash } =
    usePortfolioRouter({
      onEnterBlog: handleRouterEnterBlog,
      onNavigateChapter: handleRouterNavigateChapter,
    });
  const isBlog = activeView === 'blog';

  const { autoPlayState, stopAutoPlay, toggleAutoPlay } = useAutoPlay({
    paused: modalOpen || isBlog,
    progressRef,
    onProgress: setProgress,
  });

  useEffect(() => {
    if (isBlog) stopAutoPlay();
  }, [isBlog, stopAutoPlay]);

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotionChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);

    window.addEventListener('resize', onResize);
    mq.addEventListener('change', onMotionChange);
    return () => {
      window.removeEventListener('resize', onResize);
      mq.removeEventListener('change', onMotionChange);
    };
  }, []);

  // Immediate progress setter (used by live range slider dragging and live wheel scrub)
  const handleSetProgressImmediate = useCallback(
    (next: number) => {
      cancelSnapAnimation();
      stopAutoPlay();
      setProgress(clamp01(next));
    },
    [cancelSnapAnimation, stopAutoPlay],
  );

  // Smooth anchored jump (used by TopBar links, chapter markers, and touch-scroll commit)
  const handleJumpToAnchor = useCallback(
    (stop: number, historyMode: 'push' | 'replace' = 'push') => {
      const targetId = getChapterIdForStop(stop);
      lastSyncedChapterRef.current = targetId;
      stopAutoPlay();
      animateProgressTo(stop);
      syncChapterHash(targetId, historyMode);
    },
    [stopAutoPlay, animateProgressTo, syncChapterHash],
  );

  const handleTopBarSelectChapter = useCallback(
    (stop: number) => {
      const targetChapter = getChapterIdForStop(stop);
      lastSyncedChapterRef.current = targetChapter;
      if (isBlog) {
        openPortfolio(targetChapter);
        stopAutoPlay();
        animateProgressTo(stop);
        return;
      }
      handleJumpToAnchor(stop, 'push');
    },
    [isBlog, openPortfolio, stopAutoPlay, animateProgressTo, handleJumpToAnchor],
  );

  const handleStepChapter = useCallback(
    (direction: -1 | 1) => {
      stopAutoPlay();
      setHasInteracted(true);
      const currentIdx = getActiveChapterIndex(progressRef.current);
      const nextIdx = (currentIdx + direction + CHAPTERS.length) % CHAPTERS.length;
      const target = CHAPTERS[nextIdx];
      lastSyncedChapterRef.current = target.id;
      animateProgressTo(target.stop);
      syncChapterHash(target.id, 'push');
    },
    [stopAutoPlay, animateProgressTo, syncChapterHash],
  );

  const handleToggleAutoPlay = useCallback(() => {
    cancelSnapAnimation();
    setHasInteracted(true);
    toggleAutoPlay();
  }, [cancelSnapAnimation, toggleAutoPlay]);

  const handleSelectExperience = useCallback((item: ExperienceItem) => {
    setSelectedDetail({ kind: 'experience', item });
  }, []);

  const handleSelectShowcase = useCallback((item: ShowcaseItem) => {
    setSelectedDetail({ kind: 'showcase', item });
  }, []);

  // Mobile & Tablet: anchored vertical scroll page turns (05:30 · 11:15 · 17:00 · 22:45) with deadzone
  const handleTouchInteractionStart = useCallback(() => {
    cancelSnapAnimation();
    stopAutoPlay();
    setHasInteracted(true);
  }, [cancelSnapAnimation, stopAutoPlay]);

  const handleTouchSnapToProgress = useCallback(
    (targetStop: number) => {
      animateProgressTo(targetStop);
      syncChapterHash(getChapterIdForStop(targetStop), 'replace');
    },
    [animateProgressTo, syncChapterHash],
  );

  useAnchoredTouchScroll({
    enabled: isTouchViewport && !modalOpen && !isBlog,
    progressRef,
    isSnappingRef,
    onInteractionStart: handleTouchInteractionStart,
    onLiveProgress: setProgress,
    onSnapToProgress: handleTouchSnapToProgress,
  });

  // Desktop mouse wheel & keyboard arrow scrubbing
  useEffect(() => {
    if (modalOpen || isBlog) return;

    const onWheel = (e: WheelEvent) => {
      if (isMobile) return;
      e.preventDefault();
      const dominant = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(dominant) < 1) return;
      cancelSnapAnimation();
      stopAutoPlay();
      setProgress((prev) => clamp01(prev + dominant * 0.00042));
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedDetail(null);
        return;
      }
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleStepChapter(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleStepChapter(-1);
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isMobile, modalOpen, isBlog, handleStepChapter, stopAutoPlay, cancelSnapAnimation]);

  const dawnPalette = useMemo(() => interpolatePalette(0), []);
  const portfolioPalette = useMemo(() => interpolatePalette(progress), [progress]);
  const activePalette = isBlog ? dawnPalette : portfolioPalette;
  const activeChapterIndex = useMemo(() => getActiveChapterIndex(progress), [progress]);

  // Keep URL hash quietly synced via replaceState during manual wheel/slider scrubbing or Auto Play
  useEffect(() => {
    if (isBlog || snapAnimRef.current !== 0) return;
    const currentId = CHAPTERS[activeChapterIndex].id;
    if (currentId !== lastSyncedChapterRef.current) {
      lastSyncedChapterRef.current = currentId;
      syncChapterHash(currentId, 'replace');
    }
  }, [activeChapterIndex, isBlog, syncChapterHash]);

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden select-none">
      <DitherCanvas
        progress={isBlog ? 0 : progress}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
      />

      <TopBar
        name={profile.name}
        activeChapterIndex={activeChapterIndex}
        activeView={activeView}
        palette={activePalette}
        onSelectChapter={handleTopBarSelectChapter}
        onOpenBlog={() => openBlog(null)}
      />

      {isBlog ? (
        <BlogView
          palette={dawnPalette}
          selectedSlug={activeBlogSlug}
          onSelectPost={(slug) => openBlog(slug)}
        />
      ) : (
        <>
          <DesktopTimeDock
            profile={profile}
            progress={progress}
            activeChapterIndex={activeChapterIndex}
            palette={portfolioPalette}
            autoPlayState={autoPlayState}
            onChangeProgress={handleSetProgressImmediate}
            onJumpToChapter={(stop) => handleJumpToAnchor(stop, 'push')}
            onStepChapter={handleStepChapter}
            onToggleAutoPlay={handleToggleAutoPlay}
            onSelectExperience={handleSelectExperience}
            onSelectShowcase={handleSelectShowcase}
          />

          <MobileSwipeDock
            profile={profile}
            progress={progress}
            activeChapterIndex={activeChapterIndex}
            palette={portfolioPalette}
            hasSwiped={hasInteracted}
            autoPlayState={autoPlayState}
            onStepChapter={handleStepChapter}
            onJumpToChapter={(stop) => {
              setHasInteracted(true);
              handleJumpToAnchor(stop, 'push');
            }}
            onToggleAutoPlay={handleToggleAutoPlay}
            onSelectExperience={handleSelectExperience}
            onSelectShowcase={handleSelectShowcase}
            onOpenBlog={() => openBlog(null)}
          />

          <WorkDetailModal
            selection={selectedDetail}
            cvPdfUrl={profile.cvPdfUrl}
            palette={portfolioPalette}
            onClose={() => setSelectedDetail(null)}
          />
        </>
      )}
    </main>
  );
}
