import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Link2 } from 'lucide-react';
import { BLOG_POSTS, type BlogPost } from '../content/blogLoader';
import type { TimePalette } from '../theme/timePalette';
import { MarkdownRenderer } from './MarkdownRenderer';

interface BlogViewProps {
  palette: TimePalette;
  selectedSlug: string | null;
  onSelectPost: (slug: string | null) => void;
}

export function BlogView({
  palette,
  selectedSlug,
  onSelectPost,
}: BlogViewProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [readProgress, setReadProgress] = useState(0);
  const [linkCopied, setLinkCopied] = useState(false);

  const activePost: BlogPost | null = useMemo(
    () => (selectedSlug ? BLOG_POSTS.find((p) => p.slug === selectedSlug) ?? null : null),
    [selectedSlug],
  );

  // Scroll reading surface back to top & reset reading progress when switching views/posts
  useEffect(() => {
    setReadProgress(0);
    setLinkCopied(false);
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [selectedSlug]);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el || !activePost) return;
    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll <= 1) {
      setReadProgress(0);
      return;
    }
    setReadProgress(Math.max(0, Math.min(1, el.scrollTop / maxScroll)));
  }, [activePost]);

  const handleCopyPostLink = async () => {
    if (!activePost || typeof window === 'undefined') return;
    const shareUrl = `${window.location.origin}${window.location.pathname}#blog/${encodeURIComponent(
      activePost.slug,
    )}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const adjacentPosts = useMemo(() => {
    if (!activePost) return { prev: null, next: null };
    const idx = BLOG_POSTS.findIndex((p) => p.slug === activePost.slug);
    return {
      prev: idx > 0 ? BLOG_POSTS[idx - 1] : null,
      next: idx >= 0 && idx < BLOG_POSTS.length - 1 ? BLOG_POSTS[idx + 1] : null,
    };
  }, [activePost]);

  return (
    <section
      aria-label="Blog"
      className="fixed inset-x-0 top-16 md:top-20 bottom-0 z-20 flex flex-col items-center px-3.5 md:px-8 pb-[max(1rem,env(safe-area-inset-bottom))] md:pb-6 pointer-events-none"
    >
      {/* Editorial reading surface at 97.5% opacity floating over the live 05:30 Dawn backdrop */}
      <div className="w-full max-w-[920px] flex-1 min-h-0 flex flex-col pointer-events-auto">
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="w-full h-full overflow-y-auto overscroll-contain rounded-xl border select-text"
          style={{
            backgroundColor: 'rgba(248, 246, 241, 0.975)',
            borderColor: palette.uiBorder,
            color: palette.uiText,
          }}
        >
          {activePost ? (
            /* Single Article Reading View with sticky top navigation & reading-progress hairline */
            <div>
              <div
                className="sticky top-0 z-10 border-b"
                style={{
                  backgroundColor: 'rgba(248, 246, 241, 0.99)',
                  borderColor: palette.uiBorder,
                }}
              >
                <div className="mx-auto max-w-[720px] px-5 md:px-10 py-3 flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => onSelectPost(null)}
                    className="inline-flex items-center gap-1.5 text-xs font-mono cursor-pointer hover:opacity-75 whitespace-nowrap shrink-0"
                    style={{ color: palette.uiAccent }}
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    All Articles
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyPostLink}
                    className="inline-flex items-center gap-1.5 text-xs font-mono cursor-pointer hover:opacity-80 whitespace-nowrap shrink-0"
                    style={{ color: linkCopied ? palette.uiAccent : palette.uiMuted }}
                    aria-label={linkCopied ? 'Article link copied' : 'Copy article link'}
                  >
                    {linkCopied ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
                    <span>{linkCopied ? 'Copied' : 'Copy link'}</span>
                  </button>
                </div>

                {/* Razor-thin reading progress hairline */}
                <div aria-hidden="true" className="h-[2px] w-full bg-transparent">
                  <div
                    className="h-full"
                    style={{
                      width: `${readProgress * 100}%`,
                      backgroundColor: palette.uiAccent,
                    }}
                  />
                </div>
              </div>

              <article className="mx-auto max-w-[720px] px-5 py-6 md:px-10 md:py-8 space-y-6">
                <header className="space-y-3 pb-5 border-b" style={{ borderColor: palette.uiBorder }}>
                <div
                  className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono tabular-nums"
                  style={{ color: palette.uiMuted }}
                >
                  {activePost.formattedDate && <span>{activePost.formattedDate}</span>}
                  {activePost.formattedDate && <span aria-hidden="true">·</span>}
                  <span>{activePost.readTime}</span>
                </div>

                <h1
                  className="font-display text-2xl md:text-3xl font-semibold tracking-tight leading-tight"
                  style={{ color: palette.uiText }}
                >
                  {activePost.title}
                </h1>

                {activePost.summary && (
                  <p className="text-sm md:text-base leading-relaxed" style={{ color: palette.uiMuted }}>
                    {activePost.summary}
                  </p>
                )}
              </header>

              <MarkdownRenderer content={activePost.content} palette={palette} />

              {/* Previous / Next article footer */}
              <footer
                className="pt-6 mt-8 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
                style={{ borderColor: palette.uiBorder }}
              >
                {adjacentPosts.prev ? (
                  <button
                    type="button"
                    onClick={() => onSelectPost(adjacentPosts.prev!.slug)}
                    className="group text-left cursor-pointer hover:opacity-80 space-y-0.5"
                  >
                    <span
                      className="inline-flex items-center gap-1 font-mono text-[11px]"
                      style={{ color: palette.uiMuted }}
                    >
                      <ArrowLeft className="w-3 h-3" />
                      Newer
                    </span>
                    <p className="font-display font-medium text-sm" style={{ color: palette.uiText }}>
                      {adjacentPosts.prev.title}
                    </p>
                  </button>
                ) : (
                  <span />
                )}

                {adjacentPosts.next && (
                  <button
                    type="button"
                    onClick={() => onSelectPost(adjacentPosts.next!.slug)}
                    className="group text-left sm:text-right cursor-pointer hover:opacity-80 space-y-0.5"
                  >
                    <span
                      className="inline-flex items-center gap-1 font-mono text-[11px]"
                      style={{ color: palette.uiMuted }}
                    >
                      Older
                      <ArrowRight className="w-3 h-3" />
                    </span>
                    <p className="font-display font-medium text-sm" style={{ color: palette.uiText }}>
                      {adjacentPosts.next.title}
                    </p>
                  </button>
                )}
              </footer>
              </article>
            </div>
          ) : (
            /* Clean Editorial Blog Index View */
            <div className="px-5 py-5 md:px-10 md:py-7">
              {BLOG_POSTS.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="font-display text-base font-medium" style={{ color: palette.uiText }}>
                    No articles published yet.
                  </p>
                </div>
              ) : (
                <div className="divide-y" style={{ borderColor: palette.uiBorder }}>
                  {BLOG_POSTS.map((post, idx) => (
                    <button
                      key={post.slug}
                      type="button"
                      onClick={() => onSelectPost(post.slug)}
                      className="group w-full text-left py-5 first:pt-2 last:pb-2 flex flex-col md:flex-row md:items-baseline justify-between gap-3 md:gap-8 cursor-pointer transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4"
                      style={{ borderColor: palette.uiBorder }}
                    >
                      <div className="space-y-1.5 max-w-2xl">
                        <div
                          className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono tabular-nums"
                          style={{ color: palette.uiMuted }}
                        >
                          <span style={{ color: palette.uiAccent }}>
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span aria-hidden="true">·</span>
                          {post.formattedDate && (
                            <>
                              <span>{post.formattedDate}</span>
                              <span aria-hidden="true">·</span>
                            </>
                          )}
                          <span>{post.readTime}</span>
                        </div>

                        <h2
                          className="font-display text-lg md:text-xl font-semibold tracking-tight leading-snug"
                          style={{ color: palette.uiText }}
                        >
                          {post.title}
                        </h2>

                        {post.summary && (
                          <p className="text-sm leading-relaxed" style={{ color: palette.uiMuted }}>
                            {post.summary}
                          </p>
                        )}
                      </div>

                      <span
                        className="inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap shrink-0"
                        style={{ color: palette.uiAccent }}
                      >
                        Read article
                        <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
