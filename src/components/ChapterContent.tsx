import { useState } from 'react';
import { ArrowUpRight, Check, Copy, FileText, Mail, Phone } from 'lucide-react';
import {
  CHAPTERS,
  type ExperienceItem,
  type PortfolioProfile,
  type ShowcaseItem,
} from '../content/profile';
import type { TimePalette } from '../theme/timePalette';
import { sanitizeHref } from '../utils/url';

interface ChapterContentProps {
  profile: PortfolioProfile;
  chapterIndex: number;
  palette: TimePalette;
  compact?: boolean;
  expanded?: boolean;
  onSelectExperience: (item: ExperienceItem) => void;
  onSelectShowcase: (item: ShowcaseItem) => void;
  onJumpToChapter: (stop: number) => void;
}

export function ChapterContent({
  profile,
  chapterIndex,
  palette,
  compact = false,
  expanded = false,
  onSelectExperience,
  onSelectShowcase,
  onJumpToChapter,
}: ChapterContentProps) {
  const [copied, setCopied] = useState(false);
  const chapter = CHAPTERS[chapterIndex] ?? CHAPTERS[0];

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback: mailto link remains available
    }
  };

  if (chapter.id === 'summary') {
    if (expanded && !compact) {
      return (
        <div className="space-y-4 lg:space-y-6 py-1">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-start">
            <div className="lg:col-span-7 space-y-2 lg:space-y-3">
              <p
                className="flex items-center justify-between sm:justify-start sm:gap-1.5 gap-2 text-[11px] sm:text-xs font-mono tabular-nums"
                style={{ color: palette.uiMuted }}
              >
                <span className="truncate">{profile.role}</span>
                <span aria-hidden="true" className="hidden sm:inline shrink-0">
                  ·
                </span>
                <span className="whitespace-nowrap shrink-0">{profile.location}</span>
              </p>
              <h1
                className="font-display text-2xl lg:text-3xl font-semibold tracking-tight leading-tight"
                style={{ color: palette.uiText }}
              >
                {profile.summaryHeadline}
              </h1>
              <p className="text-sm lg:text-base leading-relaxed max-w-2xl" style={{ color: palette.uiMuted }}>
                {profile.summaryBody}
              </p>
            </div>

            <div
              className="lg:col-span-5 pt-3 lg:pt-0 border-t lg:border-t-0 lg:pl-6 lg:border-l space-y-2.5 lg:space-y-3"
              style={{ borderColor: palette.uiBorder }}
            >
              <p className="text-[11px] font-mono" style={{ color: palette.uiMuted }}>
                Education
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5 lg:gap-3">
                {profile.education.map((edu) => (
                  <div key={edu.institution} className="space-y-0.5">
                    <p
                      className="text-xs font-mono font-medium tabular-nums"
                      style={{ color: palette.uiAccent }}
                    >
                      {edu.years}
                    </p>
                    <p className="text-sm font-medium leading-snug" style={{ color: palette.uiText }}>
                      {edu.institution}
                    </p>
                    <p className="text-xs leading-snug" style={{ color: palette.uiMuted }}>
                      {edu.program}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div
            className="pt-4 lg:pt-5 border-t grid grid-cols-1 sm:grid-cols-3 gap-4 lg:gap-6 text-xs"
            style={{ borderColor: palette.uiBorder }}
          >
            <div className="space-y-1">
              <p className="font-mono text-[11px]" style={{ color: palette.uiMuted }}>
                Core Stack
              </p>
              <p className="font-medium leading-relaxed" style={{ color: palette.uiText }}>
                {profile.coreStack}
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-mono text-[11px]" style={{ color: palette.uiMuted }}>
                Languages
              </p>
              <p className="font-medium leading-relaxed" style={{ color: palette.uiText }}>
                {profile.languages}
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-mono text-[11px]" style={{ color: palette.uiMuted }}>
                Interests &amp; Direct Links
              </p>
              <p className="font-medium leading-relaxed" style={{ color: palette.uiText }}>
                {profile.interests}
              </p>
              <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
                <button
                  type="button"
                  onClick={() => onJumpToChapter(CHAPTERS[1].stop)}
                  className="underline underline-offset-4 cursor-pointer hover:opacity-80 whitespace-nowrap"
                  style={{ color: palette.uiAccent }}
                >
                  View Experience
                </button>
                <button
                  type="button"
                  onClick={() => onJumpToChapter(CHAPTERS[3].stop)}
                  className="underline underline-offset-4 cursor-pointer hover:opacity-80 whitespace-nowrap"
                  style={{ color: palette.uiText }}
                >
                  Jump to Contact
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className={compact ? 'space-y-2' : 'grid grid-cols-12 gap-6 items-start'}>
        <div className={compact ? 'space-y-1' : 'col-span-7 space-y-2'}>
          <p
            className={`font-mono tabular-nums ${
              compact
                ? 'flex items-center justify-between gap-2 text-[11px]'
                : 'text-xs'
            }`}
            style={{ color: palette.uiMuted }}
          >
            {compact ? (
              <>
                <span className="truncate">{profile.role}</span>
                <span className="whitespace-nowrap shrink-0">{profile.location}</span>
              </>
            ) : (
              `${profile.role} · ${profile.location}`
            )}
          </p>
          <h1
            className={`font-display font-semibold tracking-tight leading-snug ${
              compact ? 'text-lg' : 'text-2xl'
            }`}
            style={{ color: palette.uiText }}
          >
            {profile.summaryHeadline}
          </h1>
        </div>
        <div className={compact ? 'space-y-2' : 'col-span-5 space-y-3'}>
          <p
            className={`leading-relaxed ${compact ? 'text-xs' : 'text-sm'}`}
            style={{ color: palette.uiMuted }}
          >
            {profile.summaryBody}
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium">
            <span style={{ color: palette.uiAccent }}>{profile.educationBadge}</span>
            {!compact && (
              <>
                <span aria-hidden="true" style={{ color: palette.uiBorder }}>
                  /
                </span>
                <button
                  type="button"
                  onClick={() => onJumpToChapter(1)}
                  className="underline underline-offset-4 cursor-pointer hover:opacity-80 whitespace-nowrap shrink-0"
                  style={{ color: palette.uiText }}
                >
                  Jump to Contact
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (chapter.id === 'experience') {
    if (expanded && !compact) {
      return (
        <div className="space-y-4 lg:space-y-5 py-1">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <h2
                className="font-display text-xl lg:text-2xl font-semibold tracking-tight"
                style={{ color: palette.uiText }}
              >
                Experience &amp; Analytics Projects
              </h2>
              <p className="text-xs mt-0.5 lg:mt-1" style={{ color: palette.uiMuted }}>
                Click any role to open its focused monograph view or browse key highlights below.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums shrink-0" style={{ color: palette.uiMuted }}>
              {profile.experiences.length} indexed roles
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 lg:gap-5">
            {profile.experiences.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectExperience(item)}
                className="group w-full text-left p-3.5 lg:p-4 rounded-lg border flex flex-col justify-between gap-2.5 lg:gap-3 cursor-pointer transition-opacity duration-150 hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{ borderColor: palette.uiBorder }}
              >
                <div className="space-y-1.5 lg:space-y-2.5">
                  <div
                    className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums"
                    style={{ color: palette.uiMuted }}
                  >
                    <span>
                      0{idx + 1} · {item.period}
                    </span>
                    <span
                      className="lg:hidden inline-flex items-center gap-0.5 font-sans text-xs font-medium shrink-0"
                      style={{ color: palette.uiAccent }}
                    >
                      Full view
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div>
                    <p
                      className="font-display text-sm lg:text-base font-semibold tracking-tight"
                      style={{ color: palette.uiText }}
                    >
                      {item.organization}
                    </p>
                    <p className="text-xs font-medium mt-0.5 leading-snug" style={{ color: palette.uiAccent }}>
                      {item.role}
                    </p>
                  </div>
                  {/* Tablet: concise full summary; Large desktop: top 2 highlights */}
                  <p className="lg:hidden text-xs leading-relaxed" style={{ color: palette.uiMuted }}>
                    {item.summary}
                  </p>
                  <ul className="hidden lg:block space-y-1.5 text-xs leading-snug" style={{ color: palette.uiMuted }}>
                    {item.highlights.slice(0, 2).map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <span aria-hidden="true" className="mt-1.5 w-1 h-1 rounded-full shrink-0" style={{ backgroundColor: palette.uiAccent }} />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div
                  className="pt-2 lg:pt-3 border-t flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums"
                  style={{ borderColor: palette.uiBorder }}
                >
                  <span className="truncate" style={{ color: palette.uiMuted }}>
                    {item.disciplines.join(' · ')}
                  </span>
                  <span
                    className="hidden lg:inline-flex items-center gap-0.5 font-sans text-xs font-medium shrink-0"
                    style={{ color: palette.uiAccent }}
                  >
                    Full view
                    <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-2.5">
        <div className="flex items-baseline justify-between gap-3">
          <h2
            className={`font-display font-semibold tracking-tight ${compact ? 'text-base' : 'text-lg'}`}
            style={{ color: palette.uiText }}
          >
            Experience &amp; Projects
          </h2>
          <span
            className="text-[11px] font-mono tabular-nums whitespace-nowrap shrink-0"
            style={{ color: palette.uiMuted }}
          >
            {compact ? 'Tap for details' : `${profile.experiences.length} roles · Click to inspect`}
          </span>
        </div>

        <div
          className={compact ? 'divide-y' : 'grid grid-cols-3 gap-4'}
          style={{ borderColor: palette.uiBorder }}
        >
          {profile.experiences.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectExperience(item)}
              className={`group w-full text-left cursor-pointer transition-opacity duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                compact
                  ? 'py-2 first:pt-0.5 last:pb-0 flex items-start justify-between gap-2.5'
                  : 'p-3 rounded-md border flex flex-col justify-between gap-2 hover:opacity-95'
              }`}
              style={{ borderColor: palette.uiBorder }}
            >
              <div className="min-w-0 flex-1">
                <div
                  className="flex flex-wrap items-center gap-x-1.5 text-[11px] font-mono tabular-nums"
                  style={{ color: palette.uiMuted }}
                >
                  <span>0{idx + 1}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.period}</span>
                </div>
                <p
                  className="font-display font-semibold tracking-tight text-sm mt-0.5 leading-snug"
                  style={{ color: palette.uiText }}
                >
                  {item.organization}
                </p>
                <p
                  className={`text-xs leading-snug ${compact ? 'mt-0.5' : 'mt-1 line-clamp-2'}`}
                  style={{ color: palette.uiMuted }}
                >
                  {compact ? item.role : item.summary}
                </p>
              </div>
              <span
                className="inline-flex items-center gap-0.5 text-xs font-medium shrink-0 whitespace-nowrap pt-0.5"
                style={{ color: palette.uiAccent }}
              >
                {compact ? 'View' : 'Inspect'}
                <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (chapter.id === 'showcase') {
    if (expanded && !compact) {
      return (
        <div className="space-y-4 lg:space-y-6 py-1">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <h2
                className="font-display text-xl lg:text-2xl font-semibold tracking-tight"
                style={{ color: palette.uiText }}
              >
                Skills &amp; Previous Projects
              </h2>
              <p className="text-xs mt-0.5 lg:mt-1" style={{ color: palette.uiMuted }}>
                Click any card to open its full breakdown, stack, and project highlights.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums shrink-0" style={{ color: palette.uiMuted }}>
              Stack · Projects
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 lg:gap-6">
            {profile.showcaseItems.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectShowcase(item)}
                className="group w-full text-left p-3.5 lg:p-5 rounded-lg border flex flex-col justify-between gap-3 cursor-pointer transition-opacity duration-150 hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{ borderColor: palette.uiBorder }}
              >
                <div className="space-y-1.5 lg:space-y-2.5">
                  <div className="flex items-baseline justify-between gap-2 lg:block">
                    <span className="text-xs font-mono tabular-nums" style={{ color: palette.uiAccent }}>
                      0{idx + 1} · {item.category}
                    </span>
                    <span
                      className="lg:hidden inline-flex items-center gap-0.5 font-sans text-xs font-medium shrink-0"
                      style={{ color: palette.uiAccent }}
                    >
                      Full view
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                    <p
                      className="hidden lg:block font-display text-base font-semibold mt-1"
                      style={{ color: palette.uiText }}
                    >
                      {item.title}
                    </p>
                  </div>
                  <p
                    className="lg:hidden font-display text-sm font-semibold"
                    style={{ color: palette.uiText }}
                  >
                    {item.title}
                  </p>
                  <p className="text-xs lg:text-sm leading-relaxed" style={{ color: palette.uiMuted }}>
                    {item.detail}
                  </p>
                </div>

                <div
                  className="pt-2 lg:pt-3 border-t flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums"
                  style={{ borderColor: palette.uiBorder }}
                >
                  <span className="truncate" style={{ color: palette.uiMuted }}>
                    {item.disciplines?.slice(0, 3).join(' · ') ?? item.category}
                  </span>
                  <span
                    className="hidden lg:inline-flex items-center gap-0.5 font-sans text-xs font-medium shrink-0"
                    style={{ color: palette.uiAccent }}
                  >
                    Full view
                    <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </button>
            ))}
          </div>

          <div
            className="pt-3 lg:pt-4 border-t flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-xs font-mono"
            style={{ borderColor: palette.uiBorder, color: palette.uiMuted }}
          >
            <span>Languages: {profile.languages}</span>
            <span>Interests: {profile.interests}</span>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-2.5">
        <div className="flex items-baseline justify-between gap-4">
          <h2
            className={`font-display font-semibold tracking-tight ${compact ? 'text-base' : 'text-lg'}`}
            style={{ color: palette.uiText }}
          >
            Skills &amp; Projects
          </h2>
          <span className="text-[11px] font-mono tabular-nums whitespace-nowrap shrink-0" style={{ color: palette.uiMuted }}>
            {compact ? 'Tap for details' : 'Click to inspect'}
          </span>
        </div>

        <div
          className={compact ? 'divide-y' : 'grid grid-cols-3 gap-4'}
          style={{ borderColor: palette.uiBorder }}
        >
          {profile.showcaseItems.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectShowcase(item)}
              className={`group w-full text-left cursor-pointer transition-opacity duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                compact
                  ? 'py-2 first:pt-0.5 last:pb-0 flex items-start justify-between gap-2.5'
                  : 'p-3 rounded-md border flex flex-col justify-between gap-2 hover:opacity-95'
              }`}
              style={{ borderColor: palette.uiBorder }}
            >
              <div className="min-w-0 flex-1">
                <span
                  className="text-[11px] font-mono tabular-nums"
                  style={{ color: palette.uiMuted }}
                >
                  0{idx + 1} · {item.category}
                </span>
                <p
                  className="font-display font-semibold tracking-tight text-sm mt-0.5 leading-snug"
                  style={{ color: palette.uiText }}
                >
                  {item.title}
                </p>
                <p
                  className={`leading-snug text-xs ${compact ? 'mt-0.5 line-clamp-1' : 'mt-1 line-clamp-2'}`}
                  style={{ color: palette.uiMuted }}
                >
                  {item.detail}
                </p>
              </div>
              <span
                className="inline-flex items-center gap-0.5 text-xs font-medium shrink-0 whitespace-nowrap pt-0.5"
                style={{ color: palette.uiAccent }}
              >
                {compact ? 'View' : 'Inspect'}
                <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Contact chapter (04 · Nocturne)
  if (compact) {
    return (
      <div className="space-y-3">
        <div className="space-y-0.5">
          <p className="text-[11px] font-mono tabular-nums" style={{ color: palette.uiMuted }}>
            Direct Channel · {profile.location}
          </p>
          <h2 className="font-display text-base font-semibold tracking-tight" style={{ color: palette.uiText }}>
            Get in touch with {profile.name}
          </h2>
        </div>

        {/* Row 1: Email + Copy */}
        <div className="flex items-center gap-2">
          <a
            href={`mailto:${profile.email}`}
            className="flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium rounded-md transition-opacity hover:opacity-90"
            style={{
              backgroundColor: palette.uiButtonBg,
              color: palette.uiButtonText,
            }}
          >
            <Mail className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{profile.email}</span>
          </a>
          <button
            type="button"
            onClick={handleCopyEmail}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 cursor-pointer"
            style={{
              borderColor: palette.uiBorder,
              color: palette.uiText,
            }}
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        {/* Row 2: Phone, LinkedIn, and CV PDF */}
        <div className="grid grid-cols-3 gap-2 text-xs">
          <a
            href={profile.phoneHref}
            className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-md border font-mono text-[11px] tabular-nums whitespace-nowrap truncate"
            style={{ borderColor: palette.uiBorder, color: palette.uiText }}
          >
            <Phone className="w-3 h-3 shrink-0" />
            <span className="truncate">Call</span>
          </a>
          <a
            href={sanitizeHref(profile.linkedinUrl)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-md border font-medium whitespace-nowrap"
            style={{ borderColor: palette.uiBorder, color: palette.uiText }}
          >
            <span>LinkedIn</span>
            <ArrowUpRight className="w-3 h-3 shrink-0" />
          </a>
          <a
            href={profile.cvPdfUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-md border font-medium whitespace-nowrap"
            style={{ borderColor: palette.uiBorder, color: palette.uiAccent }}
          >
            <FileText className="w-3 h-3 shrink-0" />
            <span>Resume</span>
          </a>
        </div>

        <div className="space-y-0.5 text-[11px] font-mono tabular-nums" style={{ color: palette.uiMuted }}>
          <p>
            {profile.phoneDisplay} · {profile.linkedinHandle}
          </p>
          <p>{profile.languages}</p>
        </div>
      </div>
    );
  }

  if (expanded) {
    return (
      <div className="space-y-4 lg:space-y-6 py-1">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-start">
          <div className="lg:col-span-6 space-y-2 lg:space-y-3">
            <p className="text-xs font-mono tabular-nums" style={{ color: palette.uiMuted }}>
              Direct Channel · {profile.location}
            </p>
            <h2
              className="font-display text-2xl lg:text-3xl font-semibold tracking-tight leading-tight"
              style={{ color: palette.uiText }}
            >
              Let&apos;s connect.
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: palette.uiMuted }}>
              Open to conversations around analytics, data engineering, business intelligence, and MMA capstone or full-time opportunities.
            </p>
          </div>

          <div
            className="lg:col-span-6 pt-3 lg:pt-0 border-t lg:border-t-0 lg:pl-6 lg:border-l space-y-3 lg:space-y-4"
            style={{ borderColor: palette.uiBorder }}
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={`mailto:${profile.email}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: palette.uiButtonBg,
                  color: palette.uiButtonText,
                }}
              >
                <Mail className="w-3.5 h-3.5" />
                {profile.email}
              </a>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-85"
                style={{
                  borderColor: palette.uiBorder,
                  color: palette.uiText,
                }}
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy Email'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 text-xs">
              <a
                href={profile.phoneHref}
                className="p-2.5 lg:p-3 rounded-md border flex items-center justify-between gap-2 hover:opacity-85 min-w-0"
                style={{ borderColor: palette.uiBorder, color: palette.uiText }}
              >
                <span className="inline-flex items-center gap-2 font-mono tabular-nums truncate">
                  <Phone className="w-3.5 h-3.5 shrink-0" style={{ color: palette.uiAccent }} />
                  <span className="truncate">{profile.phoneDisplay}</span>
                </span>
              </a>
              <a
                href={sanitizeHref(profile.linkedinUrl)}
                target="_blank"
                rel="noreferrer"
                className="p-2.5 lg:p-3 rounded-md border flex items-center justify-between gap-2 hover:opacity-85 min-w-0"
                style={{ borderColor: palette.uiBorder, color: palette.uiText }}
              >
                <span className="font-mono truncate">{profile.linkedinHandle}</span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" style={{ color: palette.uiAccent }} />
              </a>
            </div>

            <a
              href={profile.cvPdfUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full p-2.5 lg:p-3 rounded-md border flex items-center justify-between gap-3 text-xs font-medium hover:opacity-85"
              style={{ borderColor: palette.uiBorder, color: palette.uiAccent }}
            >
              <span className="inline-flex items-center gap-2">
                <FileText className="w-4 h-4 shrink-0" />
                Open Full Resume PDF — {profile.name}
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
            </a>
          </div>
        </div>

        <div
          className="pt-3 lg:pt-4 border-t flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-xs font-mono"
          style={{ borderColor: palette.uiBorder, color: palette.uiMuted }}
        >
          <span>{profile.languages}</span>
          <span>Interests: {profile.interests}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-12 gap-6 items-center">
      <div className="col-span-5 space-y-1.5">
        <p className="text-xs font-mono tabular-nums" style={{ color: palette.uiMuted }}>
          Direct Channel · {profile.location}
        </p>
        <h2
          className="font-display text-xl font-semibold tracking-tight"
          style={{ color: palette.uiText }}
        >
          Let&apos;s connect.
        </h2>
        <p className="text-xs font-mono" style={{ color: palette.uiMuted }}>
          {profile.languages}
        </p>
        <p className="text-xs" style={{ color: palette.uiMuted }}>
          Interests: {profile.interests}
        </p>
      </div>

      <div className="col-span-7 space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={`mailto:${profile.email}`}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
            style={{
              backgroundColor: palette.uiButtonBg,
              color: palette.uiButtonText,
            }}
          >
            <Mail className="w-3.5 h-3.5" />
            {profile.email}
          </a>
          <button
            type="button"
            onClick={handleCopyEmail}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-85"
            style={{
              borderColor: palette.uiBorder,
              color: palette.uiText,
            }}
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy Email'}
          </button>
          <a
            href={profile.cvPdfUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-opacity hover:opacity-85"
            style={{
              borderColor: palette.uiBorder,
              color: palette.uiAccent,
            }}
          >
            <FileText className="w-3.5 h-3.5" />
            Resume PDF
          </a>
        </div>

        <div
          className="flex items-center flex-wrap gap-x-4 gap-y-1 text-xs font-mono tabular-nums"
          style={{ color: palette.uiMuted }}
        >
          <a
            href={profile.phoneHref}
            className="inline-flex items-center gap-1.5 hover:underline underline-offset-4"
            style={{ color: palette.uiText }}
          >
            <Phone className="w-3 h-3" />
            {profile.phoneDisplay}
          </a>
          <span aria-hidden="true">·</span>
          <a
            href={sanitizeHref(profile.linkedinUrl)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 hover:underline underline-offset-4"
            style={{ color: palette.uiText }}
          >
            {profile.linkedinHandle}
            <ArrowUpRight className="w-3 h-3" />
          </a>
        </div>
      </div>
    </div>
  );
}
