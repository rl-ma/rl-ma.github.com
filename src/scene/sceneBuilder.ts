import * as THREE from 'three';
import type { RGB, TimePalette } from '../theme/timePalette';
import {
  SKY_DITHER_FRAGMENT,
  SKY_DITHER_VERTEX,
  SOLID_DITHER_FRAGMENT,
  SOLID_DITHER_VERTEX,
  WATER_DITHER_FRAGMENT,
  WATER_DITHER_VERTEX,
} from './ditherShader';
import type { RippleScheduler } from './rippleScheduler';

export const DOT_SCALE = 5.4;

export interface SharedSceneColors {
  paper: THREE.Color;
  ink: THREE.Color;
  accent: THREE.Color;
  skyTop: THREE.Color;
  skyHorizon: THREE.Color;
  waterTint: THREE.Color;
}

export interface CoastalSceneBundle {
  scene: THREE.Scene;
  sharedColors: SharedSceneColors;
  solidMaterials: THREE.ShaderMaterial[];
  waterMaterial: THREE.ShaderMaterial;
  skyMaterial: THREE.ShaderMaterial;
  skyDome: THREE.Mesh;
  animate: (elapsed: number, t: number) => void;
  dispose: () => void;
}

export function setColorFromRgb(target: THREE.Color, rgb: RGB): void {
  target.setRGB(rgb.r / 255, rgb.g / 255, rgb.b / 255);
}

function createArchShape(
  outerW: number,
  outerH: number,
  archRadius: number,
  archCenterY: number,
): THREE.Shape {
  const halfW = outerW * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-halfW, 0);
  shape.lineTo(halfW, 0);
  shape.lineTo(halfW, outerH);
  shape.lineTo(-halfW, outerH);
  shape.closePath();

  const hole = new THREE.Path();
  hole.moveTo(-archRadius, 0);
  hole.lineTo(-archRadius, archCenterY);
  hole.absarc(0, archCenterY, archRadius, Math.PI, 0, true);
  hole.lineTo(archRadius, 0);
  hole.closePath();
  shape.holes.push(hole);
  return shape;
}

function createRockStratumGeometry(
  radiusX: number,
  radiusZ: number,
  height: number,
  seed: number,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const pts = 9;
  for (let i = 0; i < pts; i++) {
    const angle = (i / pts) * Math.PI * 2;
    const jitter =
      0.78 + 0.28 * Math.sin(angle * 3.0 + seed) + 0.14 * Math.cos(angle * 5.0 - seed * 1.7);
    const x = Math.cos(angle) * radiusX * jitter;
    const y = Math.sin(angle) * radiusZ * jitter;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.16,
    bevelThickness: 0.14,
  });
  geom.rotateX(-Math.PI / 2);
  return geom;
}

/**
 * Builds the procedural coastal architectural sanctuary, kinetic solar oculus,
 * sea stacks, horizon beacon, animated water plane, and celestial sky dome.
 */
export function buildCoastalScene(
  initialPalette: TimePalette,
  isSoftwareGl: boolean,
  ripples: RippleScheduler,
): CoastalSceneBundle {
  const scene = new THREE.Scene();

  const sharedColors: SharedSceneColors = {
    paper: new THREE.Color(),
    ink: new THREE.Color(),
    accent: new THREE.Color(),
    skyTop: new THREE.Color(),
    skyHorizon: new THREE.Color(),
    waterTint: new THREE.Color(),
  };
  setColorFromRgb(sharedColors.paper, initialPalette.paper);
  setColorFromRgb(sharedColors.ink, initialPalette.ink);
  setColorFromRgb(sharedColors.accent, initialPalette.accent);
  setColorFromRgb(sharedColors.skyTop, initialPalette.skyTop);
  setColorFromRgb(sharedColors.skyHorizon, initialPalette.skyHorizon);
  setColorFromRgb(sharedColors.waterTint, initialPalette.waterTint);

  const makeSolidDitherMaterial = (baseTone: number) =>
    new THREE.ShaderMaterial({
      uniforms: {
        uPaperColor: { value: sharedColors.paper },
        uInkColor: { value: sharedColors.ink },
        uAccentColor: { value: sharedColors.accent },
        uSkyHorizon: { value: sharedColors.skyHorizon },
        uSunDir: { value: new THREE.Vector3(0.4, 0.6, -0.7).normalize() },
        uDotScale: { value: DOT_SCALE },
        uContrast: { value: initialPalette.ditherContrast },
        uBaseTone: { value: baseTone },
        uNightFactor: { value: 0 },
      },
      vertexShader: SOLID_DITHER_VERTEX,
      fragmentShader: SOLID_DITHER_FRAGMENT,
    });

  const stoneLightMat = makeSolidDitherMaterial(1.06);
  const stoneMidMat = makeSolidDitherMaterial(0.92);
  const stoneDarkMat = makeSolidDitherMaterial(0.76);
  const metalAccentMat = makeSolidDitherMaterial(1.18);
  const solidMaterials = [stoneLightMat, stoneMidMat, stoneDarkMat, metalAccentMat];

  const geometries: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  // 1. Composite coastal architectural sanctuary
  const sanctuary = new THREE.Group();
  scene.add(sanctuary);

  const lowerPlinth = new THREE.Mesh(track(new THREE.BoxGeometry(8.6, 0.9, 6.8)), stoneDarkMat);
  lowerPlinth.position.set(0, -0.25, 0);
  sanctuary.add(lowerPlinth);

  const midPlinth = new THREE.Mesh(track(new THREE.BoxGeometry(7.2, 0.48, 5.4)), stoneMidMat);
  midPlinth.position.set(0, 0.42, -0.15);
  sanctuary.add(midPlinth);

  const upperPlinth = new THREE.Mesh(track(new THREE.BoxGeometry(5.6, 0.36, 4.1)), stoneLightMat);
  upperPlinth.position.set(0, 0.82, -0.25);
  sanctuary.add(upperPlinth);

  for (let i = 0; i < 5; i++) {
    const step = new THREE.Mesh(
      track(new THREE.BoxGeometry(3.2 + i * 0.28, 0.2, 0.56)),
      i % 2 === 0 ? stoneLightMat : stoneMidMat,
    );
    step.position.set(0, 0.72 - i * 0.19, 1.9 + i * 0.46);
    sanctuary.add(step);
  }

  const archShape = createArchShape(4.6, 4.5, 1.45, 2.35);
  const archGeo = track(
    new THREE.ExtrudeGeometry(archShape, {
      depth: 1.05,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.08,
      bevelThickness: 0.08,
    }),
  );
  archGeo.translate(0, 0, -0.525);
  const archPortal = new THREE.Mesh(archGeo, stoneLightMat);
  archPortal.position.set(0, 0.98, -0.4);
  sanctuary.add(archPortal);

  const cantileverSlab = new THREE.Mesh(track(new THREE.BoxGeometry(4.4, 0.44, 1.75)), stoneMidMat);
  cantileverSlab.position.set(3.45, 2.85, -0.35);
  sanctuary.add(cantileverSlab);

  const pierGeo = track(new THREE.CylinderGeometry(0.18, 0.22, 3.1, 18));
  const pierLeft = new THREE.Mesh(pierGeo, stoneDarkMat);
  pierLeft.position.set(3.9, 1.2, 0.15);
  sanctuary.add(pierLeft);

  const pierRight = new THREE.Mesh(pierGeo, stoneDarkMat);
  pierRight.position.set(4.85, 1.2, -0.82);
  sanctuary.add(pierRight);

  const leftWing = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 3.15, 2.65)), stoneMidMat);
  leftWing.position.set(-3.15, 2.1, -0.75);
  sanctuary.add(leftWing);

  const leftCrown = new THREE.Mesh(track(new THREE.BoxGeometry(1.45, 0.26, 2.95)), stoneLightMat);
  leftCrown.position.set(-3.15, 3.74, -0.75);
  sanctuary.add(leftCrown);

  // 2. Kinetic solar oculus
  const oculusGroup = new THREE.Group();
  oculusGroup.position.set(0, 3.05, -0.4);
  sanctuary.add(oculusGroup);

  const outerRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.96, 0.11, 20, 48)), metalAccentMat);
  const innerRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.62, 0.06, 16, 40)), stoneDarkMat);
  innerRing.rotation.y = Math.PI * 0.35;
  const coreSphere = new THREE.Mesh(track(new THREE.IcosahedronGeometry(0.28, 3)), metalAccentMat);
  oculusGroup.add(outerRing, innerRing, coreSphere);

  // 3. Flanking terraced sea stacks & distant beacon
  const addSeaStack = (x: number, z: number, scale: number, seed: number) => {
    const stack = new THREE.Group();
    stack.position.set(x, -0.5, z);
    for (let i = 0; i < 4; i++) {
      const shrink = 1 - i * 0.21;
      const h = (0.75 + i * 0.35) * scale;
      const rockGeo = track(
        createRockStratumGeometry(2.8 * scale * shrink, 2.2 * scale * shrink, h, seed + i * 1.4),
      );
      const rockMesh = new THREE.Mesh(rockGeo, i % 2 === 0 ? stoneDarkMat : stoneMidMat);
      rockMesh.position.y = i * 0.65 * scale;
      stack.add(rockMesh);
    }
    scene.add(stack);
  };

  addSeaStack(-12.8, -9.5, 1.35, 1.1);
  addSeaStack(14.5, -13.2, 1.6, 2.7);
  addSeaStack(-17.5, 4.2, 1.1, 4.3);
  addSeaStack(16.2, 6.8, 0.95, 5.9);

  const beaconGroup = new THREE.Group();
  beaconGroup.position.set(-6.4, -0.3, -15.5);
  const beaconBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.9, 1.35, 1.6, 8)), stoneDarkMat);
  beaconBase.position.y = 0.6;
  const beaconShaft = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.45, 5.8, 10)), stoneMidMat);
  beaconShaft.position.y = 3.8;
  const beaconCrown = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.42, 0)), metalAccentMat);
  beaconCrown.position.y = 7.15;
  beaconGroup.add(beaconBase, beaconShaft, beaconCrown);
  scene.add(beaconGroup);

  // 4. High-fidelity dithered water plane
  const waterMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uInkColor: { value: sharedColors.ink },
      uAccentColor: { value: sharedColors.accent },
      uSkyHorizon: { value: sharedColors.skyHorizon },
      uWaterTint: { value: sharedColors.waterTint },
      uSunDir: { value: new THREE.Vector3(0.4, 0.6, -0.7).normalize() },
      uTime: { value: 0 },
      uDotScale: { value: DOT_SCALE },
      uNightFactor: { value: 0 },
      uRipples: { value: ripples.rippleUniforms },
      uRippleParams: { value: ripples.rippleParamUniforms },
    },
    vertexShader: WATER_DITHER_VERTEX,
    fragmentShader: WATER_DITHER_FRAGMENT,
  });

  const waterSegs = isSoftwareGl ? 72 : 192;
  const waterGeo = track(new THREE.PlaneGeometry(140, 140, waterSegs, waterSegs));
  waterGeo.rotateX(-Math.PI / 2);
  scene.add(new THREE.Mesh(waterGeo, waterMaterial));

  // 5. Seamless celestial sky dome
  const skyMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uSkyTop: { value: sharedColors.skyTop },
      uSkyHorizon: { value: sharedColors.skyHorizon },
      uInkColor: { value: sharedColors.ink },
      uAccentColor: { value: sharedColors.accent },
      uSunDir: { value: new THREE.Vector3(0.4, 0.6, -0.7).normalize() },
      uDotScale: { value: DOT_SCALE },
      uNightFactor: { value: 0 },
    },
    vertexShader: SKY_DITHER_VERTEX,
    fragmentShader: SKY_DITHER_FRAGMENT,
    side: THREE.BackSide,
    depthWrite: false,
  });

  const skyDome = new THREE.Mesh(track(new THREE.SphereGeometry(95, 36, 24)), skyMaterial);
  scene.add(skyDome);

  return {
    scene,
    sharedColors,
    solidMaterials,
    waterMaterial,
    skyMaterial,
    skyDome,
    animate(elapsed: number, t: number) {
      outerRing.rotation.y = elapsed * 0.28 + t * Math.PI * 1.4;
      outerRing.rotation.x = Math.sin(elapsed * 0.35) * 0.22 + (t - 0.5) * 0.5;
      innerRing.rotation.x = -elapsed * 0.42 - t * Math.PI;
      innerRing.rotation.z = elapsed * 0.18;
      coreSphere.position.y = Math.sin(elapsed * 1.2) * 0.08;
      beaconCrown.rotation.y = elapsed * 0.55;
    },
    dispose() {
      for (const geo of geometries) geo.dispose();
      for (const mat of solidMaterials) mat.dispose();
      waterMaterial.dispose();
      skyMaterial.dispose();
    },
  };
}
