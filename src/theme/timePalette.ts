import { CHAPTERS } from '../content/profile';

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface TimePalette {
  paper: RGB;
  ink: RGB;
  accent: RGB;
  skyTop: RGB;
  skyHorizon: RGB;
  waterTint: RGB;
  sunElevation: number;
  sunAzimuth: number;
  ditherContrast: number;
  isDarkUi: boolean;
  uiSurface: string;
  uiSurfaceSolid: string;
  uiText: string;
  uiMuted: string;
  uiBorder: string;
  uiAccent: string;
  uiButtonBg: string;
  uiButtonText: string;
}

interface PaletteStop {
  t: number;
  paper: RGB;
  ink: RGB;
  accent: RGB;
  skyTop: RGB;
  skyHorizon: RGB;
  waterTint: RGB;
  sunElevation: number;
  sunAzimuth: number;
  ditherContrast: number;
}

const PALETTE_STOPS: PaletteStop[] = [
  {
    // 05:30 Dawn — cool rag paper & slate indigo ink
    t: 0.0,
    paper: { r: 243, g: 239, b: 231 },
    ink: { r: 25, g: 32, b: 46 },
    accent: { r: 214, g: 98, b: 56 },
    skyTop: { r: 218, g: 224, b: 234 },
    skyHorizon: { r: 244, g: 232, b: 218 },
    waterTint: { r: 229, g: 226, b: 220 },
    sunElevation: 0.24,
    sunAzimuth: -0.95,
    ditherContrast: 1.05,
  },
  {
    // 08:00 Late Dawn
    t: 0.145,
    paper: { r: 244, g: 240, b: 233 },
    ink: { r: 24, g: 31, b: 45 },
    accent: { r: 210, g: 102, b: 58 },
    skyTop: { r: 205, g: 218, b: 234 },
    skyHorizon: { r: 246, g: 232, b: 212 },
    waterTint: { r: 228, g: 227, b: 223 },
    sunElevation: 0.42,
    sunAzimuth: -0.72,
    ditherContrast: 1.06,
  },
  {
    // 11:15 Daylight — faint misty slate-blue wash
    t: 1 / 3,
    paper: { r: 243, g: 245, b: 247 },
    ink: { r: 22, g: 31, b: 46 },
    accent: { r: 78, g: 116, b: 174 },
    skyTop: { r: 168, g: 186, b: 208 },
    skyHorizon: { r: 237, g: 239, b: 241 },
    waterTint: { r: 209, g: 218, b: 227 },
    sunElevation: 0.98,
    sunAzimuth: -0.15,
    ditherContrast: 1.09,
  },
  {
    // 14:15 Soft Afternoon — pale coastal warmth transitioning toward dusk
    t: 0.5,
    paper: { r: 244, g: 241, b: 236 },
    ink: { r: 29, g: 29, b: 37 },
    accent: { r: 158, g: 114, b: 108 },
    skyTop: { r: 166, g: 176, b: 194 },
    skyHorizon: { r: 238, g: 229, b: 216 },
    waterTint: { r: 216, g: 214, b: 210 },
    sunElevation: 0.68,
    sunAzimuth: 0.34,
    ditherContrast: 1.09,
  },
  {
    // 17:00 Soft Dusk — quiet dusty slate-violet to faded rose-taupe mist
    t: 2 / 3,
    paper: { r: 239, g: 228, b: 220 },
    ink: { r: 32, g: 25, b: 35 },
    accent: { r: 198, g: 110, b: 78 },
    skyTop: { r: 126, g: 122, b: 142 },
    skyHorizon: { r: 226, g: 199, b: 180 },
    waterTint: { r: 188, g: 172, b: 170 },
    sunElevation: 0.24,
    sunAzimuth: 0.66,
    ditherContrast: 1.11,
  },
  {
    // 19:30 Early Nocturne — obsidian & rising moon
    t: 0.812,
    paper: { r: 13, g: 16, b: 24 },
    ink: { r: 232, g: 236, b: 244 },
    accent: { r: 126, g: 166, b: 255 },
    skyTop: { r: 10, g: 13, b: 22 },
    skyHorizon: { r: 28, g: 38, b: 58 },
    waterTint: { r: 15, g: 21, b: 33 },
    sunElevation: 0.13,
    sunAzimuth: -0.24,
    ditherContrast: 1.1,
  },
  {
    // 22:45 Deep Nocturne — obsidian canvas, ivory dots & moonglade reflection
    t: 1.0,
    paper: { r: 11, g: 14, b: 20 },
    ink: { r: 235, g: 238, b: 244 },
    accent: { r: 122, g: 164, b: 255 },
    skyTop: { r: 8, g: 11, b: 17 },
    skyHorizon: { r: 24, g: 33, b: 49 },
    waterTint: { r: 14, g: 19, b: 28 },
    sunElevation: 0.18,
    sunAzimuth: -0.3,
    ditherContrast: 1.1,
  },
];

function lerp(a: number, b: number, u: number): number {
  return a + (b - a) * u;
}

function smoothstep(u: number): number {
  const c = Math.max(0, Math.min(1, u));
  return c * c * (3 - 2 * c);
}

function lerpRgb(a: RGB, b: RGB, u: number): RGB {
  return {
    r: Math.round(lerp(a.r, b.r, u)),
    g: Math.round(lerp(a.g, b.g, u)),
    b: Math.round(lerp(a.b, b.b, u)),
  };
}

export function interpolatePalette(rawT: number): TimePalette {
  const t = Math.max(0, Math.min(1, rawT));

  let left = PALETTE_STOPS[0];
  let right = PALETTE_STOPS[PALETTE_STOPS.length - 1];

  for (let i = 0; i < PALETTE_STOPS.length - 1; i++) {
    if (t >= PALETTE_STOPS[i].t && t <= PALETTE_STOPS[i + 1].t) {
      left = PALETTE_STOPS[i];
      right = PALETTE_STOPS[i + 1];
      break;
    }
  }

  const span = Math.max(0.0001, right.t - left.t);
  const localU = smoothstep((t - left.t) / span);

  const paper = lerpRgb(left.paper, right.paper, localU);
  const ink = lerpRgb(left.ink, right.ink, localU);
  const accent = lerpRgb(left.accent, right.accent, localU);
  const skyTop = lerpRgb(left.skyTop, right.skyTop, localU);
  const skyHorizon = lerpRgb(left.skyHorizon, right.skyHorizon, localU);
  const waterTint = lerpRgb(left.waterTint, right.waterTint, localU);

  const luma = (0.299 * paper.r + 0.587 * paper.g + 0.114 * paper.b) / 255;
  const isDarkUi = luma < 0.45;

  return {
    paper,
    ink,
    accent,
    skyTop,
    skyHorizon,
    waterTint,
    sunElevation: lerp(left.sunElevation, right.sunElevation, localU),
    sunAzimuth: lerp(left.sunAzimuth, right.sunAzimuth, localU),
    ditherContrast: lerp(left.ditherContrast, right.ditherContrast, localU),
    isDarkUi,
    uiSurface: isDarkUi ? 'rgba(13, 17, 25, 0.935)' : 'rgba(248, 246, 241, 0.935)',
    uiSurfaceSolid: isDarkUi ? '#0D1119' : '#F8F6F1',
    uiText: isDarkUi ? '#F1F3F7' : '#14171F',
    uiMuted: isDarkUi ? '#A4ADBE' : '#525A69',
    uiBorder: isDarkUi ? 'rgba(235, 238, 244, 0.18)' : 'rgba(20, 23, 31, 0.14)',
    uiAccent: `rgb(${accent.r}, ${accent.g}, ${accent.b})`,
    uiButtonBg: isDarkUi ? '#ECEFF5' : '#14171F',
    uiButtonText: isDarkUi ? '#0B0E14' : '#F8F6F1',
  };
}

export function getActiveChapterIndex(t: number): number {
  let closestIdx = 0;
  let minDist = Infinity;
  for (let i = 0; i < CHAPTERS.length; i++) {
    const dist = Math.abs(t - CHAPTERS[i].stop);
    if (dist < minDist) {
      minDist = dist;
      closestIdx = i;
    }
  }
  return closestIdx;
}

export function formatTimeFromProgress(rawT: number): { clock: string; period: string } {
  const t = Math.max(0, Math.min(1, rawT));
  const totalMinutes = Math.round(330 + t * (1365 - 330));
  const hours = Math.floor(totalMinutes / 60) % 24;
  const mins = totalMinutes % 60;
  const clock = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;

  if (t < 1 / 6) return { clock, period: 'Dawn' };
  if (t < 0.5) return { clock, period: 'Daylight' };
  if (t < 5 / 6) return { clock, period: 'Dusk' };
  return { clock, period: 'Nocturne' };
}
