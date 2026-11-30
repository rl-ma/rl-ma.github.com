import { ArrowUpRight, FileText, X } from 'lucide-react';
import type { ExperienceItem, ShowcaseItem } from '../content/profile';
import type { TimePalette } from '../theme/timePalette';
import { sanitizeHref } from '../utils/url';

export type WorkDetailSelection =
  | { kind: 'experience'; item: ExperienceItem }
  | { kind: 'showcase'; item: ShowcaseItem };

interface WorkDetailModalProps {
  selection: WorkDetailSelection | null;
  cvPdfUrl: string;
  palette: TimePalette;
  onClose: () => void;
}

export function WorkDetailModal({
  selection,
  cvPdfUrl,
  palette,
  onClose,
}: WorkDetailModalProps) {
  if (!selection) return null;

  const isExperience = selection.kind === 'experience';
  const eyebrow = isExperience
    ? `${selection.item.period} · ${selection.item.location}`
    : selection.item.period
    ? `${selection.item.category} · ${selection.item.period}`
    : selection.item.category;

  const heading = isExperience ? selection.item.organization : selection.item.title;
  const subheading = isExperience ? selection.item.role : null;
  const leadSummary = isExperience ? null : selection.item.detail;
  const disciplines = isExperience ? selection.item.disciplines : selection.item.disciplines ?? [];
  const highlights = isExperience ? selection.item.highlights : selection.item.highlights ?? [];
  const metrics = isExperience ? selection.item.metrics : selection.item.metrics ?? '';
  const projectLink = !isExperience ? selection.item.link : undefined;
  const projectLinkLabel = !isExperience ? selection.item.linkLabel ?? 'Open Project' : undefined;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      className="fixed inset-0 z-40 flex items-center justify-center p-4 md:p-6"
      style={{ backgroundColor: 'rgba(8, 11, 17, 0.56)' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[85dvh] overflow-y-auto rounded-xl border p-6 md:p-7 space-y-4"
        style={{
          backgroundColor: palette.uiSurfaceSolid,
          borderColor: palette.uiBorder,
          color: palette.uiText,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-mono tabular-nums" style={{ color: palette.uiMuted }}>
              {eyebrow}
            </p>
            <h3
              id="detail-modal-title"
              className="font-display text-2xl font-semibold tracking-tight"
              style={{ color: palette.uiText }}
            >
              {heading}
            </h3>
            {subheading && (
              <p className="text-sm font-medium" style={{ color: palette.uiAccent }}>
                {subheading}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="w-10 h-10 -mr-2 -mt-1 inline-flex items-center justify-center rounded-md cursor-pointer transition-opacity hover:opacity-75 shrink-0"
            style={{ color: palette.uiText }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {disciplines.length > 0 && (
          <p className="text-xs font-mono" style={{ color: palette.uiMuted }}>
            {disciplines.join(' · ')}
          </p>
        )}

        {leadSummary && (
          <p className="text-sm leading-relaxed" style={{ color: palette.uiMuted }}>
            {leadSummary}
          </p>
        )}

        {highlights.length > 0 && (
          <ul className="space-y-2.5 text-sm leading-relaxed" style={{ color: palette.uiText }}>
            {highlights.map((point) => (
              <li key={point} className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-2 w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: palette.uiAccent }}
                />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        )}

        <div
          className="pt-4 border-t flex flex-wrap items-center justify-between gap-3"
          style={{ borderColor: palette.uiBorder }}
        >
          <span className="text-xs font-mono tabular-nums" style={{ color: palette.uiAccent }}>
            {metrics}
          </span>

          <div className="flex flex-wrap items-center gap-2">
            {projectLink && (
              <a
                href={sanitizeHref(projectLink)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-opacity hover:opacity-85"
                style={{
                  borderColor: palette.uiBorder,
                  color: palette.uiText,
                }}
              >
                {projectLinkLabel}
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            )}
            <a
              href={cvPdfUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
              style={{
                backgroundColor: palette.uiButtonBg,
                color: palette.uiButtonText,
              }}
            >
              <FileText className="w-3.5 h-3.5" />
              Full Resume PDF
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
