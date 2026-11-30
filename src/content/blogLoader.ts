export interface BlogPost {
  slug: string;
  title: string;
  date: string;
  formattedDate: string;
  summary: string;
  readTime: string;
  content: string;
}

// Automatically discovers every Markdown file placed inside src/content/blog/
const RAW_POST_MODULES = import.meta.glob('/src/content/blog/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

interface ParsedFrontmatter {
  data: Record<string, string | boolean>;
  body: string;
}

function stripQuotes(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function parseFrontmatter(raw: string): ParsedFrontmatter {
  const normalized = raw.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) {
    return { data: {}, body: normalized.trim() };
  }

  const endIdx = normalized.indexOf('\n---', 4);
  if (endIdx === -1) {
    return { data: {}, body: normalized.trim() };
  }

  const headerBlock = normalized.slice(4, endIdx);
  const body = normalized.slice(endIdx + 4).replace(/^\s*\n/, '').trim();
  const data: Record<string, string | boolean> = {};

  for (const line of headerBlock.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('-')) continue;

    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) continue;

    const key = trimmed.slice(0, colonIdx).trim();
    const rawVal = trimmed.slice(colonIdx + 1).trim();
    if (!rawVal) continue;

    if (rawVal === 'true') data[key] = true;
    else if (rawVal === 'false') data[key] = false;
    else data[key] = stripQuotes(rawVal);
  }

  return { data, body };
}

function estimateReadTime(markdownBody: string): string {
  const plain = markdownBody
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*_`~[\]()-]/g, ' ')
    .trim();
  const words = plain ? plain.split(/\s+/).length : 0;
  return `${Math.max(1, Math.ceil(words / 210))} min read`;
}

function formatIsoDate(dateStr: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  if (!match) return dateStr;
  const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  if (Number.isNaN(dt.getTime())) return dateStr;
  return dt.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function slugFromPath(filePath: string): string {
  const filename = filePath.split('/').pop()?.replace(/\.md$/i, '') ?? 'post';
  return filename.replace(/^\d{4}-\d{2}-\d{2}-/, '').toLowerCase();
}

function extractFirstParagraph(body: string): string {
  for (const block of body.split(/\n\s*\n/)) {
    const clean = block.trim();
    if (!clean || clean.startsWith('#') || clean.startsWith('```') || clean.startsWith('>')) {
      continue;
    }
    return clean.replace(/[*_`[\]]/g, '').slice(0, 180);
  }
  return '';
}

function loadAllPosts(): BlogPost[] {
  const posts: BlogPost[] = [];

  for (const [filePath, rawContent] of Object.entries(RAW_POST_MODULES)) {
    const { data, body } = parseFrontmatter(rawContent);
    if (data.draft === true) continue;

    const fallbackSlug = slugFromPath(filePath);
    const slug = typeof data.slug === 'string' && data.slug ? data.slug : fallbackSlug;
    const title =
      typeof data.title === 'string' && data.title
        ? data.title
        : fallbackSlug
            .split('-')
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(' ');

    const dateMatch = /(\d{4}-\d{2}-\d{2})/.exec(filePath);
    const date = typeof data.date === 'string' && data.date ? data.date : dateMatch?.[1] ?? '';

    const summary =
      typeof data.summary === 'string' && data.summary ? data.summary : extractFirstParagraph(body);
    const readTime =
      typeof data.readTime === 'string' && data.readTime ? data.readTime : estimateReadTime(body);

    posts.push({
      slug,
      title,
      date,
      formattedDate: formatIsoDate(date),
      summary,
      readTime,
      content: body,
    });
  }

  return posts.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

export const BLOG_POSTS: BlogPost[] = loadAllPosts();
