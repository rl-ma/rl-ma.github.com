import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  MoveVertical,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  CHAPTERS,
  type ExperienceItem,
  type PortfolioProfile,
  type ShowcaseItem,
} from '../content/profile';
import type { AutoPlayState } from '../hooks/useAutoPlay';
import { formatTimeFromProgress, type TimePalette } from '../theme/timePalette';
import { ChapterContent } from './ChapterContent';

interface MobileSwipeDockProps {
  profile: PortfolioProfile;
  progress: number;
  activeChapterIndex: number;
  palette: TimePalette;
  hasSwiped: boolean;
  autoPlayState: AutoPlayState;
  onStepChapter: (direction: -1 | 1) => void;
  onJumpToChapter: (stop: number) => void;
  onToggleAutoPlay: () => void;
  onSelectExperience: (item: ExperienceItem) => void;
  onSelectShowcase: (item: ShowcaseItem) => void;
  onOpenBlog: () => void;
}

export function MobileSwipeDock({
  profile,
  progress,
  activeChapterIndex,
  palette,
  hasSwiped,
  autoPlayState,
  onStepChapter,
  onJumpToChapter,
  onToggleAutoPlay,
  onSelectExperience,
  onSelectShowcase,
  onOpenBlog,
}: MobileSwipeDockProps) {
  const [expanded, setExpanded] = useState(false);
  const contentScrollRef = useRef<HTMLDivElement | null>(null);
  const { clock, period } = formatTimeFromProgress(progress);
  const chapter = CHAPTERS[activeChapterIndex] ?? CHAPTERS[0];

  useEffect(() => {
    if (contentScrollRef.current) {
      contentScrollRef.current.scrollTop = 0;
    }
  }, [activeChapterIndex, expanded]);

  const isHolding = autoPlayState.active && autoPlayState.phase === 'holding';
  const isRewinding = autoPlayState.active && autoPlayState.phase === 'rewinding';

  return (
    <section
      aria-label="Mobile scroll portfolio view"
      className="md:hidden fixed inset-x-0 bottom-0 z-20 px-3.5 pt-2 pb-[max(0.875rem,env(safe-area-inset-bottom))] flex flex-col gap-2 pointer-events-none"
    >
      {/* Visual Vertical Scroll Cue (shown before user's first vertical scroll/interaction) */}
      <div
        className={`flex justify-center transition-all duration-300 ${
          hasSwiped || expanded || isHolding || isRewinding
            ? 'opacity-0 translate-y-2 pointer-events-none h-0 overflow-hidden'
            : 'opacity-100 translate-y-0'
        }`}
      >
        <div
          className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-lg border text-xs font-medium"
          style={{
            backgroundColor: palette.uiSurface,
            borderColor: palette.uiBorder,
            color: palette.uiText,
          }}
        >
          <span className="animate-scroll-glide inline-flex items-center" style={{ color: palette.uiAccent }}>
            <MoveVertical className="w-4 h-4" />
          </span>
          <span className="whitespace-nowrap">Scroll up &amp; down to shift time &amp; view</span>
        </div>
      </div>

      {/* Relative wrapper so the countdown bar floats cleanly above the sheet with zero layout shift */}
      <div className="relative w-full pointer-events-auto">
        {(isHolding || isRewinding) && (
          <div className="pointer-events-none absolute bottom-full inset-x-0 mb-2 flex justify-center">
            <div
              className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-lg border text-[11px] font-mono tabular-nums"
              style={{
                backgroundColor: palette.uiSurface,
                borderColor: palette.uiBorder,
                color: palette.uiAccent,
              }}
            >
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <RotateCcw className={`w-3 h-3 shrink-0 ${isRewinding ? 'animate-spin' : ''}`} />
                {isHolding
                  ? `Returning to Dawn in ${autoPlayState.holdSecondsLeft}s`
                  : 'Returning to start'}
              </span>
              {isHolding && (
                <span
                  aria-hidden="true"
                  className="w-16 h-[3px] rounded-full overflow-hidden shrink-0"
                  style={{ backgroundColor: palette.uiBorder }}
                >
                  <span
                    className="block h-full rounded-full"
                    style={{
                      width: `${Math.max(0, (1 - autoPlayState.holdProgress) * 100)}%`,
                      backgroundColor: palette.uiAccent,
                    }}
                  />
                </span>
              )}
            </div>
          </div>
        )}

        {/* Mobile Chapter Sheet (Compact or Expanded) */}
        <div
          className={`flex flex-col overflow-hidden rounded-xl border p-3.5 gap-2.5 transition-[height,max-height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            expanded
              ? 'h-[calc(100dvh-6.25rem)] touch-pan-y'
              : 'max-h-[calc(100dvh-5rem)] touch-none'
          }`}
          style={{
            backgroundColor: palette.uiSurface,
            borderColor: palette.uiBorder,
            color: palette.uiText,
          }}
        >
        {/* Top chapter readout + icon-only Expand Panel, Auto Play, and wrap-around arrows */}
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0 leading-tight">
            <p className="text-xs font-mono font-medium tabular-nums truncate" style={{ color: palette.uiAccent }}>
              {chapter.indexLabel} {chapter.label}
            </p>
            <p className="text-[11px] font-mono tabular-nums mt-0.5 truncate" style={{ color: palette.uiMuted }}>
              <span style={{ color: palette.uiText }}>{clock}</span>
              <span aria-hidden="true"> · </span>
              <span>{period}</span>
            </p>
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-label={expanded ? 'Compact View' : 'Expand Panel'}
              title={expanded ? 'Compact View' : 'Expand Panel'}
              className="w-9 h-9 inline-flex items-center justify-center rounded-md cursor-pointer transition-opacity hover:opacity-75"
              style={{ color: expanded ? palette.uiAccent : palette.uiText }}
            >
              {expanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onToggleAutoPlay}
              aria-label={autoPlayState.active ? 'Pause Auto Play' : 'Auto Play'}
              className="w-9 h-9 inline-flex items-center justify-center rounded-md cursor-pointer transition-opacity hover:opacity-75"
              style={{ color: autoPlayState.active ? palette.uiAccent : palette.uiText }}
            >
              {autoPlayState.active ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => onStepChapter(-1)}
              aria-label="Previous chapter"
              className="w-9 h-9 inline-flex items-center justify-center rounded-md cursor-pointer transition-opacity hover:opacity-75"
              style={{ color: palette.uiText }}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onStepChapter(1)}
              aria-label="Next chapter"
              className="w-9 h-9 inline-flex items-center justify-center rounded-md cursor-pointer transition-opacity hover:opacity-75"
              style={{ color: palette.uiText }}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Clean progress bar */}
        <div
          aria-hidden="true"
          className="relative h-[2px] w-full overflow-hidden rounded-full shrink-0"
          style={{ backgroundColor: palette.uiBorder }}
        >
          <div
            className="h-full rounded-full"
            style={{
              width: `${progress * 100}%`,
              backgroundColor: palette.uiAccent,
            }}
          />
        </div>

        {/* Synchronized Chapter Editorial Content */}
        <div
          ref={contentScrollRef}
          className={
            expanded
              ? 'flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y pr-0.5'
              : ''
          }
        >
          <div key={chapter.id} className="animate-chapter-in">
            <ChapterContent
              profile={profile}
              chapterIndex={activeChapterIndex}
              palette={palette}
              compact={!expanded}
              expanded={expanded}
              onSelectExperience={onSelectExperience}
              onSelectShowcase={onSelectShowcase}
              onJumpToChapter={onJumpToChapter}
            />
          </div>
        </div>

        {/* Quiet chapter & blog markers */}
        <div
          className="pt-2 border-t flex items-center justify-between gap-1.5 text-[11px] font-mono tabular-nums shrink-0"
          style={{ borderColor: palette.uiBorder }}
        >
          {CHAPTERS.map((ch, idx) => {
            const active = idx === activeChapterIndex;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onJumpToChapter(ch.stop)}
                className="py-1.5 cursor-pointer whitespace-nowrap transition-opacity"
                style={{
                  color: active ? palette.uiAccent : palette.uiMuted,
                  opacity: active ? 1 : 0.65,
                }}
              >
                {ch.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onOpenBlog}
            className="py-1.5 cursor-pointer whitespace-nowrap transition-opacity"
            style={{
              color: palette.uiMuted,
              opacity: 0.78,
            }}
          >
            Blog
          </button>
        </div>
        </div>
      </div>
    </section>
  );
}
