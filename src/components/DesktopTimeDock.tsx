import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import type { AutoPlayState } from '../hooks/useAutoPlay';
import {
  CHAPTERS,
  type ExperienceItem,
  type PortfolioProfile,
  type ShowcaseItem,
} from '../content/profile';
import { formatTimeFromProgress, type TimePalette } from '../theme/timePalette';
import { ChapterContent } from './ChapterContent';

interface DesktopTimeDockProps {
  profile: PortfolioProfile;
  progress: number;
  activeChapterIndex: number;
  palette: TimePalette;
  autoPlayState: AutoPlayState;
  onChangeProgress: (next: number) => void;
  onJumpToChapter: (stop: number) => void;
  onStepChapter: (direction: -1 | 1) => void;
  onToggleAutoPlay: () => void;
  onSelectExperience: (item: ExperienceItem) => void;
  onSelectShowcase: (item: ShowcaseItem) => void;
}

const EXPAND_CUE_DURATION_MS = 5000;

export function DesktopTimeDock({
  profile,
  progress,
  activeChapterIndex,
  palette,
  autoPlayState,
  onChangeProgress,
  onJumpToChapter,
  onStepChapter,
  onToggleAutoPlay,
  onSelectExperience,
  onSelectShowcase,
}: DesktopTimeDockProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [showExpandCue, setShowExpandCue] = useState(true);
  const [hoverFraction, setHoverFraction] = useState<number | null>(null);

  // Temporary first-visit cue: auto-hides both the hint box and icon nudge after 5 seconds
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setShowExpandCue(false);
    }, EXPAND_CUE_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const { clock, period } = formatTimeFromProgress(progress);
  const currentChapter = CHAPTERS[activeChapterIndex] ?? CHAPTERS[0];

  const isHolding = autoPlayState.active && autoPlayState.phase === 'holding';
  const isRewinding = autoPlayState.active && autoPlayState.phase === 'rewinding';
  const cueActive = !collapsed && showExpandCue;

  const handleToggleExpand = () => {
    setShowExpandCue(false);
    setExpanded((v) => !v);
  };

  const handleToggleCollapse = () => {
    setShowExpandCue(false);
    setCollapsed((v) => !v);
  };

  return (
    <section
      aria-label="Time slider and portfolio console"
      className="hidden md:flex fixed inset-x-0 bottom-5 z-20 flex-col items-center px-6 pointer-events-none"
    >
      {/* Top edge panel expansion, Zen Mode toggle, and out-of-flow 5-second visual cue */}
      <div className="pointer-events-auto mb-1.5 flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={handleToggleCollapse}
          className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-mono rounded-md border cursor-pointer transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
          style={{
            backgroundColor: palette.uiSurface,
            borderColor: palette.uiBorder,
            color: palette.uiText,
          }}
        >
          {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          {collapsed ? `Show Panel · ${period}` : 'Hide Panel'}
        </button>

        {!collapsed && (
          <div className="relative flex items-center">
            <button
              type="button"
              onClick={handleToggleExpand}
              className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-mono rounded-md border cursor-pointer transition-colors duration-200 hover:opacity-90 whitespace-nowrap shrink-0"
              style={{
                backgroundColor: palette.uiSurface,
                borderColor: expanded ? palette.uiAccent : palette.uiBorder,
                color: expanded ? palette.uiAccent : palette.uiText,
              }}
            >
              {expanded ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className={`w-3.5 h-3.5 ${cueActive ? 'animate-expand-nudge' : ''}`} />
              )}
              {expanded ? 'Compact View' : 'Expand Panel'}
            </button>

            {/* Out-of-flow temporary 5-second cue — fading it never shifts button position */}
            <button
              type="button"
              onClick={handleToggleExpand}
              aria-hidden={!cueActive}
              tabIndex={cueActive ? 0 : -1}
              className={`absolute left-full ml-2 top-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] rounded-md border whitespace-nowrap cursor-pointer transition-[opacity,transform] duration-300 ease-out ${
                cueActive
                  ? 'opacity-100 translate-x-0 pointer-events-auto'
                  : 'opacity-0 -translate-x-1.5 pointer-events-none'
              }`}
              style={{
                backgroundColor: palette.uiButtonBg,
                borderColor: palette.uiBorder,
                color: palette.uiButtonText,
              }}
            >
              <ArrowLeft className="w-3 h-3 shrink-0" />
              <span>Expand reading view to eye level</span>
            </button>
          </div>
        )}
      </div>

      {/* Smoothly animated Hide/Show wrapper (CSS grid-template-rows 1fr <-> 0fr + opacity + slide) */}
      <div
        className={`w-full grid transition-[grid-template-rows,opacity,transform,max-width] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          expanded ? 'max-w-[1040px]' : 'max-w-[960px]'
        } ${
          collapsed
            ? 'grid-rows-[0fr] opacity-0 translate-y-4 pointer-events-none'
            : 'grid-rows-[1fr] opacity-100 translate-y-0 pointer-events-auto'
        }`}
      >
        <div className="overflow-hidden">
          <div
            className="w-full rounded-xl border flex flex-col overflow-hidden transition-colors duration-200"
            style={{
              backgroundColor: palette.uiSurface,
              borderColor: palette.uiBorder,
              color: palette.uiText,
            }}
          >
            {/* Top Chapter Strip: Auto Play + borderless wrap-around Page-Turn Arrows */}
            <div
              className="px-6 py-2.5 border-b flex items-center justify-between gap-4 shrink-0"
              style={{ borderColor: palette.uiBorder }}
            >
              <div className="flex items-center gap-2.5 text-xs font-mono tabular-nums">
                <span className="font-medium" style={{ color: palette.uiAccent }}>
                  {currentChapter.indexLabel} {currentChapter.label}
                </span>
                <span aria-hidden="true" style={{ color: palette.uiMuted }}>
                  ·
                </span>
                <span className="font-medium" style={{ color: palette.uiText }}>
                  {clock}
                </span>
                <span aria-hidden="true" style={{ color: palette.uiMuted }}>
                  ·
                </span>
                <span style={{ color: palette.uiMuted }}>{period}</span>

                {/* Visual cue during 5-second end pause & smooth return transition */}
                {isHolding && (
                  <>
                    <span aria-hidden="true" style={{ color: palette.uiBorder }}>
                      /
                    </span>
                    <span
                      className="inline-flex items-center gap-2 text-[11px]"
                      style={{ color: palette.uiAccent }}
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Returning to Dawn in {autoPlayState.holdSecondsLeft}s</span>
                      <span
                        aria-hidden="true"
                        className="inline-block w-14 h-[3px] rounded-full overflow-hidden"
                        style={{ backgroundColor: palette.uiBorder }}
                      >
                        <span
                          className="block h-full"
                          style={{
                            width: `${(1 - autoPlayState.holdProgress) * 100}%`,
                            backgroundColor: palette.uiAccent,
                          }}
                        />
                      </span>
                    </span>
                  </>
                )}

                {isRewinding && (
                  <>
                    <span aria-hidden="true" style={{ color: palette.uiBorder }}>
                      /
                    </span>
                    <span
                      className="inline-flex items-center gap-1.5 text-[11px]"
                      style={{ color: palette.uiAccent }}
                    >
                      <RotateCcw className="w-3 h-3 animate-spin" />
                      <span>Returning to start</span>
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onToggleAutoPlay}
                  className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer hover:opacity-80 whitespace-nowrap shrink-0"
                  style={{ color: autoPlayState.active ? palette.uiAccent : palette.uiMuted }}
                  aria-label={autoPlayState.active ? 'Pause Auto Play' : 'Start Auto Play'}
                >
                  {autoPlayState.active ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {autoPlayState.active ? 'Pause' : 'Auto Play'}
                </button>
                <span aria-hidden="true" style={{ color: palette.uiBorder }}>
                  /
                </span>
                <div className="flex items-center gap-0.5" role="group" aria-label="Turn portfolio chapter">
                  <button
                    type="button"
                    onClick={() => onStepChapter(-1)}
                    aria-label="Previous chapter"
                    title="Previous chapter (Left Arrow)"
                    className="w-8 h-8 inline-flex items-center justify-center rounded-md cursor-pointer transition-opacity hover:opacity-70"
                    style={{ color: palette.uiText }}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onStepChapter(1)}
                    aria-label="Next chapter"
                    title="Next chapter (Right Arrow)"
                    className="w-8 h-8 inline-flex items-center justify-center rounded-md cursor-pointer transition-opacity hover:opacity-70"
                    style={{ color: palette.uiText }}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Reading Area — smooth height transition; my-auto centers cleanly while tablet viewports never clip content */}
            <div
              className={`flex flex-col transition-[height,padding] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                expanded
                  ? 'overflow-y-auto lg:overflow-hidden overscroll-contain px-6 py-4 lg:px-8 lg:py-5'
                  : 'overflow-hidden px-5 py-3.5 lg:px-6 lg:py-4'
              }`}
              style={{
                height: expanded ? 'min(520px, calc(100dvh - 15.5rem))' : '180px',
              }}
            >
              <div key={currentChapter.id} className="my-auto w-full animate-chapter-in">
                <ChapterContent
                  profile={profile}
                  chapterIndex={activeChapterIndex}
                  palette={palette}
                  expanded={expanded}
                  onSelectExperience={onSelectExperience}
                  onSelectShowcase={onSelectShowcase}
                  onJumpToChapter={onJumpToChapter}
                />
              </div>
            </div>

            {/* Lower Clean Interactive Time & Progress Bar with subtle hover timestamp preview */}
            <div className="px-6 py-3 border-t shrink-0" style={{ borderColor: palette.uiBorder }}>
              <div
                className="relative flex items-center h-5"
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  if (rect.width <= 0) return;
                  const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  setHoverFraction(frac);
                }}
                onMouseLeave={() => setHoverFraction(null)}
              >
                {hoverFraction !== null && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-6 -translate-x-1/2 px-1.5 py-0.5 rounded border text-[10px] font-mono tabular-nums whitespace-nowrap"
                    style={{
                      left: `${Math.max(4, Math.min(96, hoverFraction * 100))}%`,
                      backgroundColor: palette.uiSurfaceSolid,
                      borderColor: palette.uiBorder,
                      color: palette.uiText,
                    }}
                  >
                    {formatTimeFromProgress(hoverFraction).clock}
                  </div>
                )}

                <div
                  aria-hidden="true"
                  className="pointer-events-none w-full h-[3px] overflow-hidden rounded-full"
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

                <input
                  type="range"
                  aria-label="Scrub time of day, visual scene, and portfolio chapter"
                  min={0}
                  max={1}
                  step={0.001}
                  value={progress}
                  onChange={(e) => onChangeProgress(parseFloat(e.target.value))}
                  className="dither-slider absolute inset-0 w-full h-full focus-visible:outline-2 focus-visible:outline-offset-2 rounded-sm"
                />
              </div>

              <div className="mt-1 grid grid-cols-4 gap-2 text-[11px] font-mono tabular-nums">
                {CHAPTERS.map((ch, idx) => {
                  const isActive = idx === activeChapterIndex;
                  const alignClass =
                    idx === 0
                      ? 'text-left'
                      : idx === CHAPTERS.length - 1
                      ? 'text-right'
                      : idx === 1
                      ? 'text-center pr-6'
                      : 'text-center pl-6';
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => onJumpToChapter(ch.stop)}
                      className={`${alignClass} cursor-pointer transition-opacity whitespace-nowrap ${
                        isActive ? 'opacity-100 font-medium' : 'opacity-55 hover:opacity-90'
                      }`}
                      style={{ color: isActive ? palette.uiText : palette.uiMuted }}
                    >
                      {ch.timeLabel} · {ch.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
