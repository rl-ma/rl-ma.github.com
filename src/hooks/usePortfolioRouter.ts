import { useCallback, useEffect, useState } from 'react';
import { CHAPTERS, type ChapterId } from '../content/profile';

export type ActiveView = 'portfolio' | 'blog';

interface RouteState {
  view: ActiveView;
  slug: string | null;
  chapterId: ChapterId | null;
}

const VALID_CHAPTER_IDS = new Set<string>(CHAPTERS.map((c) => c.id));

function parseChapterId(token: string): ChapterId | null {
  const normalized = token.trim().toLowerCase();
  return VALID_CHAPTER_IDS.has(normalized) ? (normalized as ChapterId) : null;
}

function parseRouteFromLocation(): RouteState {
  if (typeof window === 'undefined') {
    return { view: 'portfolio', slug: null, chapterId: null };
  }

  const hostIsBlogSubdomain = window.location.hostname.toLowerCase().startsWith('blog.');
  const rawHash = window.location.hash.replace(/^#\/?/, '');
  const rawPath = window.location.pathname.replace(/^\/+|\/+$/g, '');

  if (rawHash === 'blog' || rawHash.startsWith('blog/')) {
    const slug = rawHash.startsWith('blog/') ? decodeURIComponent(rawHash.slice(5)) : null;
    return { view: 'blog', slug: slug || null, chapterId: null };
  }

  if (rawPath === 'blog' || rawPath.startsWith('blog/')) {
    const slug = rawPath.startsWith('blog/') ? decodeURIComponent(rawPath.slice(5)) : null;
    return { view: 'blog', slug: slug || null, chapterId: null };
  }

  const hashChapter = parseChapterId(rawHash);
  if (hashChapter) {
    return { view: 'portfolio', slug: null, chapterId: hashChapter };
  }

  if (hostIsBlogSubdomain) {
    return { view: 'blog', slug: rawHash || null, chapterId: null };
  }

  return { view: 'portfolio', slug: null, chapterId: null };
}

interface UsePortfolioRouterOptions {
  onEnterBlog?: () => void;
  onNavigateChapter?: (chapterId: ChapterId) => void;
}

export function usePortfolioRouter({
  onEnterBlog,
  onNavigateChapter,
}: UsePortfolioRouterOptions = {}) {
  const [route, setRoute] = useState<RouteState>(() => parseRouteFromLocation());

  const writeHash = useCallback((nextHash: string, mode: 'push' | 'replace' = 'push') => {
    if (typeof window === 'undefined') return;
    if (window.location.hash === nextHash) return;
    const url = nextHash || `${window.location.pathname}${window.location.search}`;
    if (mode === 'replace') {
      window.history.replaceState(null, '', url);
    } else {
      window.history.pushState(null, '', url);
    }
  }, []);

  const openBlog = useCallback(
    (slug: string | null = null) => {
      onEnterBlog?.();
      setRoute({ view: 'blog', slug, chapterId: null });
      const nextHash = slug ? `#blog/${encodeURIComponent(slug)}` : '#blog';
      writeHash(nextHash, 'push');
    },
    [onEnterBlog, writeHash],
  );

  const openPortfolio = useCallback(
    (chapterId: ChapterId = 'summary') => {
      setRoute({ view: 'portfolio', slug: null, chapterId });
      writeHash(`#${chapterId}`, 'push');
    },
    [writeHash],
  );

  const syncChapterHash = useCallback(
    (chapterId: ChapterId, mode: 'push' | 'replace' = 'replace') => {
      writeHash(`#${chapterId}`, mode);
    },
    [writeHash],
  );

  useEffect(() => {
    const onRouteChange = () => {
      const parsed = parseRouteFromLocation();
      setRoute(parsed);
      if (parsed.view === 'blog') {
        onEnterBlog?.();
      } else {
        onNavigateChapter?.(parsed.chapterId ?? 'summary');
      }
    };

    window.addEventListener('hashchange', onRouteChange);
    window.addEventListener('popstate', onRouteChange);
    return () => {
      window.removeEventListener('hashchange', onRouteChange);
      window.removeEventListener('popstate', onRouteChange);
    };
  }, [onEnterBlog, onNavigateChapter]);

  return {
    activeView: route.view,
    activeBlogSlug: route.slug,
    initialChapterId: route.chapterId,
    openBlog,
    openPortfolio,
    syncChapterHash,
  };
}
