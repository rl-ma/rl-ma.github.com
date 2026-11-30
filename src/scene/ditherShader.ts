/**
 * Surface-Stable Fractal Dithering GLSL Shaders (WebGL2 / Three.js ShaderMaterial)
 *
 * Anchors radial halftone dot lattices directly to 3D object surfaces using triplanar
 * local-space projections and screen-space Jacobian derivatives (dFdx / dFdy) so dots
 * subdivide smoothly with camera distance without swimming or crawling.
 */

export const SOLID_DITHER_VERTEX = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;
  varying vec3 vWorldNormal;
  varying vec3 vLocalNormal;
  varying float vDist;

  void main() {
    vLocalPos = position;
    vLocalNormal = normalize(normal);
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPosition.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vec4 mvPos = viewMatrix * worldPosition;
    vDist = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FRACTAL_DITHER_CHUNK = /* glsl */ `
  // 2x2 ordered fractal threshold offset for sub-cell emergence
  float bayer2(vec2 cell) {
    vec2 c = mod(floor(cell), 2.0);
    return (c.x * 2.0 + c.y * 3.0 - 4.0 * c.x * c.y) * 0.25;
  }

  // Evaluates one octave of surface-stable radial halftone dot lattice
  float evalDotOctave(vec2 p, float cellSize, float lum) {
    vec2 grid = p / cellSize;
    vec2 f = fract(grid) - 0.5;
    float radial = length(f) * 1.41421356;
    float orderOffset = (bayer2(grid) - 0.375) * 0.16;
    float threshold = clamp(radial * 0.86 + 0.08 + orderOffset, 0.02, 0.98);
    float aa = max(fwidth(radial) * 0.85, 0.035);
    return smoothstep(threshold - aa, threshold + aa, lum);
  }

  // Surface-stable fractal dithering across a 2D surface coordinate p
  float fractalDitherPlane(vec2 p, float lum, float dotSpacing) {
    vec2 dx = dFdx(p);
    vec2 dy = dFdy(p);
    float freq = sqrt(max(dot(dx, dx), dot(dy, dy)));
    float targetCells = max(freq * dotSpacing, 1e-5);
    float rawLevel = log2(targetCells);
    float level = floor(rawLevel);
    float levelFrac = fract(rawLevel);

    float sizeFine = exp2(level);
    float sizeCoarse = sizeFine * 2.0;

    float dFine = evalDotOctave(p, sizeFine, lum);
    float dCoarse = evalDotOctave(p, sizeCoarse, lum);
    return mix(dFine, dCoarse, smoothstep(0.12, 0.88, levelFrac));
  }

  // Triplanar surface-locked evaluation so curved and beveled geometry never stretches
  float triplanarFractalDither(vec3 localPos, vec3 localNormal, float lum, float dotSpacing) {
    vec3 w = pow(abs(localNormal), vec3(8.0));
    w /= max(w.x + w.y + w.z, 1e-5);

    float dx = fractalDitherPlane(localPos.zy, lum, dotSpacing);
    float dy = fractalDitherPlane(localPos.xz, lum, dotSpacing);
    float dz = fractalDitherPlane(localPos.xy, lum, dotSpacing);

    return dx * w.x + dy * w.y + dz * w.z;
  }
`;

export const SOLID_DITHER_FRAGMENT = /* glsl */ `
  uniform vec3 uPaperColor;
  uniform vec3 uInkColor;
  uniform vec3 uAccentColor;
  uniform vec3 uSkyHorizon;
  uniform vec3 uSunDir;
  uniform float uDotScale;
  uniform float uContrast;
  uniform float uBaseTone;
  uniform float uNightFactor;

  varying vec3 vWorldPos;
  varying vec3 vLocalPos;
  varying vec3 vWorldNormal;
  varying vec3 vLocalNormal;
  varying float vDist;

  ${FRACTAL_DITHER_CHUNK}

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 L = normalize(uSunDir);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 H = normalize(L + V);

    float ndotl = dot(N, L);
    float diffuse = max(ndotl, 0.0);
    float wrapDiffuse = max((ndotl + 0.32) / 1.32, 0.0);
    float hemi = mix(0.16, 0.42, N.y * 0.5 + 0.5);
    float spec = pow(max(dot(N, H), 0.0), 34.0) * 0.48;
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);

    float waterAO = smoothstep(-0.35, 0.75, vWorldPos.y);
    float shadowSide = mix(0.72, 1.0, waterAO);

    float lum = (hemi * 0.52 + wrapDiffuse * 0.58 + diffuse * 0.24 + spec) * uBaseTone * shadowSide;
    float sunRim = fresnel * smoothstep(-0.2, 0.8, dot(V, -L)) * 0.32;
    lum += sunRim;

    lum = clamp((lum - 0.5) * uContrast + 0.52, 0.02, 0.98);
    float effectiveLum = mix(lum, 1.0 - lum * 0.92, uNightFactor);

    float dither = triplanarFractalDither(vLocalPos, vLocalNormal, effectiveLum, uDotScale);
    vec3 baseCol = mix(uInkColor, uPaperColor, dither);

    float accentMask = smoothstep(0.62, 0.95, spec + sunRim * 1.15) * (1.0 - dither * 0.35);
    baseCol = mix(baseCol, uAccentColor, accentMask * 0.58);

    float fogFactor = smoothstep(22.0, 62.0, vDist);
    vec3 finalCol = mix(baseCol, uSkyHorizon, fogFactor * 0.88);

    gl_FragColor = vec4(finalCol, 1.0);
  }
`;

export const WATER_DITHER_VERTEX = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying float vWaveHeight;
  varying float vDist;

  float waveField(vec2 p, float t) {
    float w1 = sin(p.x * 0.55 + t * 0.85) * cos(p.y * 0.42 - t * 0.62) * 0.11;
    float w2 = sin((p.x * 0.95 - p.y * 0.85) + t * 1.25) * 0.045;
    float w3 = cos(length(p) * 1.15 - t * 1.45) * 0.035 * exp(-length(p) * 0.07);
    return w1 + w2 + w3;
  }

  void main() {
    vec3 pos = position;
    vec4 baseWorld = modelMatrix * vec4(pos, 1.0);
    float h = waveField(baseWorld.xz, uTime);
    pos.y += h;

    float eps = 0.14;
    float hx = waveField(baseWorld.xz + vec2(eps, 0.0), uTime) - h;
    float hz = waveField(baseWorld.xz + vec2(0.0, eps), uTime) - h;
    vec3 n = normalize(vec3(-hx / eps, 1.0, -hz / eps));

    vWaveHeight = h;
    vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPosition.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * n);
    vec4 mvPos = viewMatrix * worldPosition;
    vDist = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const WATER_DITHER_FRAGMENT = /* glsl */ `
  uniform vec3 uInkColor;
  uniform vec3 uAccentColor;
  uniform vec3 uSkyHorizon;
  uniform vec3 uWaterTint;
  uniform vec3 uSunDir;
  uniform float uTime;
  uniform float uDotScale;
  uniform float uNightFactor;
  uniform vec4 uRipples[6];
  uniform vec4 uRippleParams[6];

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying float vWaveHeight;
  varying float vDist;

  ${FRACTAL_DITHER_CHUNK}

  // Signed distance to the rounded sanctuary plinth footprint for shoreline ripples
  float plinthEdgeDist(vec2 p) {
    vec2 q = abs(p - vec2(0.0, 0.25)) - vec2(4.25, 3.45);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  }

  // Expanding, organically fading ring pulse driven by randomized CPU spawn schedules
  float dynamicExpandingRing(vec2 p, vec4 ripple, vec4 params) {
    float age = ripple.z;
    float duration = ripple.w;
    if (age < 0.0 || age >= duration || duration <= 0.001) {
      return 0.0;
    }
    float cycle = age / duration;
    float spread = 1.0 - pow(1.0 - cycle, 1.35);
    float radius = spread * params.x;
    float d = length(p - ripple.xy);
    float bandWidth = mix(3.4, 1.75, cycle);
    float band = exp(-pow((d - radius) * bandWidth, 2.0));
    float wave = sin((d - radius) * params.z);
    float onset = smoothstep(0.0, 0.08, cycle);
    float fade = pow(1.0 - cycle, 1.25);
    return wave * band * onset * fade * params.y;
  }

  // Multi-scale procedural water surface texture & ripple height field
  float highFiRippleField(vec2 p, float t) {
    vec2 p1 = vec2(p.x * 0.86 - p.y * 0.50, p.x * 0.50 + p.y * 0.86);
    vec2 p2 = vec2(p.x * 0.34 + p.y * 0.94, -p.x * 0.94 + p.y * 0.34);

    float cap1 = sin(p1.x * 2.6 + sin(p1.y * 1.4 - t * 0.7) * 0.9 + t * 1.35) * 0.28;
    float cap2 = cos(p2.x * 4.4 - cos(p2.y * 2.8 + t * 0.95) * 0.7 - t * 1.85) * 0.18;
    float cap3 = sin((p.x * 7.2 + p.y * 5.8) + t * 2.4) * cos((p.x * 5.1 - p.y * 6.9) - t * 2.0) * 0.11;
    float cap4 = sin((p1.x * 12.5 - p2.y * 10.8) + t * 3.1) * 0.055;

    float edgeD = max(plinthEdgeDist(p), 0.0);
    float shoreWaves = (
      sin(edgeD * 5.6 - t * 2.15) * 0.65 +
      sin(edgeD * 10.4 - t * 3.05 + 0.8) * 0.35
    ) * exp(-edgeD * 0.42);

    float pier1D = length(p - vec2(3.9, 0.15));
    float pier2D = length(p - vec2(4.85, -0.82));
    float pierRipples =
      sin(pier1D * 8.2 - t * 2.6) * exp(-pier1D * 0.85) * 0.42 +
      sin(pier2D * 8.2 - t * 2.6 + 1.4) * exp(-pier2D * 0.85) * 0.42;

    float rock1D = max(length(p - vec2(-12.8, -9.5)) - 2.9, 0.0);
    float rock2D = max(length(p - vec2(14.5, -13.2)) - 3.3, 0.0);
    float rockRipples =
      sin(rock1D * 4.5 - t * 1.8) * exp(-rock1D * 0.38) * 0.35 +
      sin(rock2D * 4.5 - t * 1.8 + 1.1) * exp(-rock2D * 0.38) * 0.35;

    float ambientRings = 0.0;
    for (int i = 0; i < 6; i++) {
      ambientRings += dynamicExpandingRing(p, uRipples[i], uRippleParams[i]);
    }

    return cap1 + cap2 + cap3 + cap4 + shoreWaves * 0.55 + pierRipples + rockRipples + ambientRings;
  }

  void main() {
    // Preserve exact macro reflection normal so water reflections remain untouched
    vec3 N = normalize(vWorldNormal);
    vec3 L = normalize(uSunDir);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 H = normalize(L + V);

    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.4);
    float sunGlint = pow(max(dot(N, H), 0.0), 48.0);
    float wideGlint = pow(max(dot(N, H), 0.0), 10.0) * 0.35;

    float centerDist = length(vWorldPos.xz);
    float plinthShade = smoothstep(2.2, 5.8, centerDist);

    float detailFade = 1.0 - smoothstep(10.0, 38.0, vDist);
    float eps = 0.065;
    float rC = highFiRippleField(vWorldPos.xz, uTime);
    float rX = highFiRippleField(vWorldPos.xz + vec2(eps, 0.0), uTime) - rC;
    float rZ = highFiRippleField(vWorldPos.xz + vec2(0.0, eps), uTime) - rC;
    vec2 rippleSlope = vec2(rX, rZ) / eps;

    vec3 rippleLightDir = normalize(vec3(L.x, 0.55, L.z));
    float rippleRelief = dot(normalize(vec3(-rippleSlope.x * 0.14, 1.0, -rippleSlope.y * 0.14)), rippleLightDir);
    float rippleShade = (rippleRelief - 0.52) * 0.22 * detailFade;
    float rippleCrest = smoothstep(0.32, 0.95, rC) * 0.11 * detailFade;

    float edgeD = max(plinthEdgeDist(vWorldPos.xz), 0.0);
    float shoreLap = smoothstep(0.55, 0.0, edgeD) * (0.55 + 0.45 * sin(edgeD * 14.0 - uTime * 2.6));

    float lum = 0.36 + fresnel * 0.36 + wideGlint + sunGlint * 0.95 + vWaveHeight * 0.75;
    lum += rippleShade + rippleCrest + shoreLap * 0.14;
    lum *= mix(0.76, 1.0, plinthShade);
    lum = clamp(lum, 0.05, 0.98);

    float effectiveLum = mix(lum, 1.0 - lum * 0.88, uNightFactor);

    vec2 driftCoord = vWorldPos.xz * 0.92 + vec2(uTime * 0.055, -uTime * 0.038) + rippleSlope * (0.045 * detailFade);
    float ditherPrimary = fractalDitherPlane(driftCoord, effectiveLum, uDotScale * 0.86);
    float ditherMicro = fractalDitherPlane(
      driftCoord * 1.45 - vec2(uTime * 0.03, uTime * 0.02),
      clamp(effectiveLum + rC * 0.08 * detailFade, 0.04, 0.96),
      uDotScale * 0.72
    );
    float dither = mix(ditherPrimary, ditherMicro, 0.24 * detailFade);

    vec3 waterCol = mix(uInkColor, uWaterTint, dither);
    float accentRibbon = smoothstep(0.45, 0.92, sunGlint * 1.4 + wideGlint * 0.5) * mix(1.0, 0.95, uNightFactor);
    waterCol = mix(waterCol, uAccentColor, accentRibbon * 0.72);

    float fogFactor = smoothstep(14.0, 56.0, vDist);
    vec3 finalCol = mix(waterCol, uSkyHorizon, fogFactor);

    gl_FragColor = vec4(finalCol, 1.0);
  }
`;

export const SKY_DITHER_VERTEX = /* glsl */ `
  varying vec3 vDir;

  void main() {
    vDir = normalize(position);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const SKY_DITHER_FRAGMENT = /* glsl */ `
  uniform vec3 uSkyTop;
  uniform vec3 uSkyHorizon;
  uniform vec3 uInkColor;
  uniform vec3 uAccentColor;
  uniform vec3 uSunDir;
  uniform float uDotScale;
  uniform float uNightFactor;

  varying vec3 vDir;

  ${FRACTAL_DITHER_CHUNK}

  void main() {
    vec3 d = normalize(vDir);
    vec3 L = normalize(uSunDir);

    float elev = clamp(d.y, 0.0, 1.0);
    float skyGrad = pow(elev, 0.58);
    vec3 skyCol = mix(uSkyHorizon, uSkyTop, skyGrad);

    float sunAlign = dot(d, L);
    float sunHalo = pow(max(sunAlign, 0.0), 16.0);
    float sunDisc = smoothstep(0.9962, 0.9978, sunAlign);

    vec2 skyCoord = d.xz / (abs(d.y) + 0.52) * 3.8;
    float grainLum = clamp(0.72 + sunHalo * 0.35 - skyGrad * 0.25, 0.15, 0.95);
    float skyDither = fractalDitherPlane(skyCoord, grainLum, uDotScale * 0.9);

    vec3 ditheredBand = mix(skyCol, mix(uInkColor, uSkyHorizon, 0.82), (1.0 - skyDither) * 0.16);
    vec3 col = mix(ditheredBand, uAccentColor, sunHalo * 0.32);

    vec3 discCol = mix(uAccentColor, vec3(0.99, 0.97, 0.94), 0.35 + uNightFactor * 0.55);
    col = mix(col, discCol, sunDisc);

    gl_FragColor = vec4(col, 1.0);
  }
`;
