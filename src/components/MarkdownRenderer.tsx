import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { TimePalette } from '../theme/timePalette';
import { sanitizeHref } from '../utils/url';

function CodeBlock({
  lang,
  code,
  palette,
}: {
  lang: string;
  code: string;
  palette: TimePalette;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div
      className="rounded-lg border overflow-hidden"
      style={{
        borderColor: palette.uiBorder,
        backgroundColor: 'rgba(20, 23, 31, 0.045)',
      }}
    >
      <div
        className="px-4 py-1.5 border-b flex items-center justify-between gap-3 text-[11px] font-mono"
        style={{
          borderColor: palette.uiBorder,
          color: palette.uiMuted,
        }}
      >
        <span>{lang || 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 cursor-pointer transition-opacity hover:opacity-80 whitespace-nowrap shrink-0"
          style={{ color: copied ? palette.uiAccent : palette.uiMuted }}
          aria-label={copied ? 'Code copied' : 'Copy code'}
        >
          {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-4 overflow-x-auto text-xs md:text-[13px] leading-relaxed font-mono">
        <code style={{ color: palette.uiText }}>{code}</code>
      </pre>
    </div>
  );
}

interface MarkdownRendererProps {
  content: string;
  palette: TimePalette;
}

type BlockNode =
  | { type: 'heading'; level: number; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'code'; lang: string; code: string }
  | { type: 'blockquote'; lines: string[] }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'hr' }
  | { type: 'image'; alt: string; src: string };

function renderInline(text: string, palette: TimePalette): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRegex =
    /(`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*|_[^_\n]+_|\[([^\]]+)\]\(([^)]+)\))/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={`code-${keyIdx++}`}
          className="px-1.5 py-0.5 rounded text-[0.86em] font-mono"
          style={{
            backgroundColor: 'rgba(20, 23, 31, 0.065)',
            color: palette.uiText,
          }}
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (
      (token.startsWith('**') && token.endsWith('**')) ||
      (token.startsWith('__') && token.endsWith('__'))
    ) {
      nodes.push(
        <strong key={`strong-${keyIdx++}`} className="font-semibold" style={{ color: palette.uiText }}>
          {renderInline(token.slice(2, -2), palette)}
        </strong>,
      );
    } else if (
      (token.startsWith('*') && token.endsWith('*')) ||
      (token.startsWith('_') && token.endsWith('_'))
    ) {
      nodes.push(
        <em key={`em-${keyIdx++}`} className="italic">
          {renderInline(token.slice(1, -1), palette)}
        </em>,
      );
    } else if (match[2] !== undefined && match[3] !== undefined) {
      const href = sanitizeHref(match[3]);
      const isExternal = href.startsWith('http://') || href.startsWith('https://');
      nodes.push(
        <a
          key={`link-${keyIdx++}`}
          href={href}
          target={isExternal ? '_blank' : undefined}
          rel={isExternal ? 'noreferrer' : undefined}
          className="underline underline-offset-4 transition-opacity hover:opacity-75"
          style={{ color: palette.uiAccent }}
        >
          {match[2]}
        </a>,
      );
    } else {
      nodes.push(token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function parseTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  return /^\|?(\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?$/.test(trimmed);
}

function parseMarkdownBlocks(markdown: string): BlockNode[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: BlockNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ type: 'code', lang, code: codeLines.join('\n') });
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i++;
      continue;
    }

    // Standalone image: ![alt](src)
    const imgMatch = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(trimmed);
    if (imgMatch) {
      blocks.push({ type: 'image', alt: imgMatch[1], src: sanitizeHref(imgMatch[2]) });
      i++;
      continue;
    }

    // Heading
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length,
        text: headingMatch[2].trim(),
      });
      i++;
      continue;
    }

    // Markdown table
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = parseTableRow(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim() !== '') {
        rows.push(parseTableRow(lines[i]));
        i++;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push({ type: 'blockquote', lines: quoteLines });
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // Paragraph (join contiguous non-structural lines)
    const paraLines: string[] = [trimmed];
    i++;
    while (i < lines.length) {
      const next = lines[i].trim();
      if (
        !next ||
        next.startsWith('#') ||
        next.startsWith('```') ||
        next.startsWith('>') ||
        /^[-*+]\s+/.test(next) ||
        /^\d+\.\s+/.test(next) ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(next)
      ) {
        break;
      }
      paraLines.push(next);
      i++;
    }
    blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
  }

  return blocks;
}

export function MarkdownRenderer({ content, palette }: MarkdownRendererProps) {
  const blocks = parseMarkdownBlocks(content);

  return (
    <div className="space-y-5 text-[15px] leading-[1.72]" style={{ color: palette.uiMuted }}>
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          if (block.level === 1 || block.level === 2) {
            return (
              <h2
                key={idx}
                className="font-display text-xl md:text-2xl font-semibold tracking-tight pt-3"
                style={{ color: palette.uiText }}
              >
                {renderInline(block.text, palette)}
              </h2>
            );
          }
          return (
            <h3
              key={idx}
              className="font-display text-base md:text-lg font-semibold tracking-tight pt-2"
              style={{ color: palette.uiText }}
            >
              {renderInline(block.text, palette)}
            </h3>
          );
        }

        if (block.type === 'paragraph') {
          return (
            <p key={idx} className="leading-[1.75]">
              {renderInline(block.text, palette)}
            </p>
          );
        }

        if (block.type === 'blockquote') {
          return (
            <blockquote
              key={idx}
              className="rounded-lg border px-5 py-4 italic text-[15px] leading-relaxed"
              style={{
                borderColor: palette.uiBorder,
                backgroundColor: 'rgba(20, 23, 31, 0.03)',
                color: palette.uiText,
              }}
            >
              {block.lines.map((line, lIdx) => (
                <p key={lIdx}>{renderInline(line, palette)}</p>
              ))}
            </blockquote>
          );
        }

        if (block.type === 'code') {
          return <CodeBlock key={idx} lang={block.lang} code={block.code} palette={palette} />;
        }

        if (block.type === 'ul') {
          return (
            <ul key={idx} className="space-y-2.5 pl-1">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-2.5 w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: palette.uiAccent }}
                  />
                  <span className="flex-1">{renderInline(item, palette)}</span>
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === 'ol') {
          return (
            <ol key={idx} className="space-y-2.5 pl-1">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="flex items-start gap-3">
                  <span
                    className="font-mono text-xs tabular-nums mt-1 shrink-0"
                    style={{ color: palette.uiAccent }}
                  >
                    {String(itemIdx + 1).padStart(2, '0')}.
                  </span>
                  <span className="flex-1">{renderInline(item, palette)}</span>
                </li>
              ))}
            </ol>
          );
        }

        if (block.type === 'table') {
          return (
            <div
              key={idx}
              className="overflow-x-auto rounded-lg border"
              style={{ borderColor: palette.uiBorder }}
            >
              <table className="w-full text-left text-xs md:text-sm border-collapse">
                <thead>
                  <tr
                    className="border-b"
                    style={{
                      borderColor: palette.uiBorder,
                      backgroundColor: 'rgba(20, 23, 31, 0.035)',
                    }}
                  >
                    {block.headers.map((header, hIdx) => (
                      <th
                        key={hIdx}
                        className="px-4 py-2.5 font-medium"
                        style={{ color: palette.uiText }}
                      >
                        {renderInline(header, palette)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: palette.uiBorder }}>
                  {block.rows.map((row, rIdx) => (
                    <tr key={rIdx} style={{ borderColor: palette.uiBorder }}>
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className="px-4 py-2.5 tabular-nums"
                          style={{ color: palette.uiMuted }}
                        >
                          {renderInline(cell, palette)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        if (block.type === 'image') {
          return (
            <figure key={idx} className="space-y-2 py-1">
              <img
                src={block.src}
                alt={block.alt}
                referrerPolicy="no-referrer"
                className="w-full rounded-lg border object-cover"
                style={{ borderColor: palette.uiBorder }}
              />
              {block.alt && (
                <figcaption className="text-xs font-mono" style={{ color: palette.uiMuted }}>
                  {block.alt}
                </figcaption>
              )}
            </figure>
          );
        }

        return (
          <hr
            key={idx}
            className="my-6 border-0 border-t"
            style={{ borderColor: palette.uiBorder }}
          />
        );
      })}
    </div>
  );
}
