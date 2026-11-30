import { CHAPTERS } from '../content/profile';
import type { ActiveView } from '../hooks/usePortfolioRouter';
import type { TimePalette } from '../theme/timePalette';

interface TopBarProps {
  name: string;
  activeChapterIndex: number;
  activeView: ActiveView;
  palette: TimePalette;
  onSelectChapter: (stop: number) => void;
  onOpenBlog: () => void;
}

export function TopBar({
  name,
  activeChapterIndex,
  activeView,
  palette,
  onSelectChapter,
  onOpenBlog,
}: TopBarProps) {
  const isBlog = activeView === 'blog';

  return (
    <header
      className="fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-4 md:gap-8 px-5 pt-3.5 pb-5 md:px-8 md:pt-4 md:pb-6 transition-colors duration-200"
      style={{
        color: palette.uiText,
        backgroundImage: palette.isDarkUi
          ? 'linear-gradient(to bottom, rgba(11, 14, 20, 0.44) 0%, rgba(11, 14, 20, 0.16) 65%, rgba(11, 14, 20, 0) 100%)'
          : 'linear-gradient(to bottom, rgba(248, 246, 241, 0.56) 0%, rgba(248, 246, 241, 0.2) 65%, rgba(248, 246, 241, 0) 100%)',
      }}
    >
      {/* Zone 1: Single-element Brand Wordmark */}
      <button
        type="button"
        onClick={() => onSelectChapter(0)}
        className="font-display text-base md:text-lg font-semibold tracking-tight whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4"
        style={{ color: palette.uiText }}
      >
        {name}
      </button>

      {/* Zone 2 (Desktop): 5 clean single-line text nav links */}
      <nav
        aria-label="Primary navigation"
        className="hidden md:flex items-center gap-7 text-sm font-medium"
      >
        {CHAPTERS.map((chapter, idx) => {
          const isActive = !isBlog && idx === activeChapterIndex;
          return (
            <button
              key={chapter.id}
              type="button"
              onClick={() => onSelectChapter(chapter.stop)}
              className="relative py-1 whitespace-nowrap shrink-0 cursor-pointer transition-opacity duration-150 focus-visible:outline-2 focus-visible:outline-offset-4"
              style={{
                color: palette.uiText,
                opacity: isActive ? 1 : 0.62,
              }}
            >
              {chapter.label}
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-[1.5px] transition-transform duration-200 origin-left"
                style={{
                  backgroundColor: palette.uiAccent,
                  transform: isActive ? 'scaleX(1)' : 'scaleX(0)',
                }}
              />
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenBlog}
          className="relative py-1 whitespace-nowrap shrink-0 cursor-pointer transition-opacity duration-150 focus-visible:outline-2 focus-visible:outline-offset-4"
          style={{
            color: palette.uiText,
            opacity: isBlog ? 1 : 0.62,
          }}
        >
          Blog
          <span
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-[1.5px] transition-transform duration-200 origin-left"
            style={{
              backgroundColor: palette.uiAccent,
              transform: isBlog ? 'scaleX(1)' : 'scaleX(0)',
            }}
          />
        </button>
      </nav>

      {/* Zone 3: Right-aligned actions (Mobile includes Blog/Portfolio next to Get in Touch) */}
      <div className="flex items-center gap-4 shrink-0">
        <button
          type="button"
          onClick={() => (isBlog ? onSelectChapter(0) : onOpenBlog())}
          className="md:hidden relative py-1 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-opacity duration-150 hover:opacity-100"
          style={{
            color: palette.uiText,
            opacity: 0.62,
          }}
        >
          {isBlog ? 'Portfolio' : 'Blog'}
        </button>

        <button
          type="button"
          onClick={() => onSelectChapter(1)}
          className="px-4 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-transform duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2"
          style={{
            backgroundColor: palette.uiButtonBg,
            color: palette.uiButtonText,
          }}
        >
          Get in Touch
        </button>
      </div>
    </header>
  );
}
