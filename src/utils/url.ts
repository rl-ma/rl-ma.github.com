/**
 * Validates href strings so only safe web, mailto, or relative paths are rendered.
 */
export function sanitizeHref(raw: string): string {
  const trimmed = raw.trim();
  if ((trimmed.startsWith('/') && !trimmed.startsWith('//')) || trimmed.startsWith('#')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:'
    ) {
      return parsed.toString();
    }
  } catch {
    // Reject unsafe or malformed URLs
  }
  return '#';
}
