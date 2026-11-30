import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { interpolatePalette } from '../theme/timePalette';
import { createRippleScheduler } from './rippleScheduler';
import { buildCoastalScene, setColorFromRgb } from './sceneBuilder';

interface DitherCanvasProps {
  progress: number;
  isMobile: boolean;
  reducedMotion: boolean;
}

// Pre-allocated math helpers outside the render loop (zero GC per frame)
const _camPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _sunDir = new THREE.Vector3();
const _pA = new THREE.Vector3();
const _pB = new THREE.Vector3();
const _tA = new THREE.Vector3();
const _tB = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

interface CameraKeyframe {
  t: number;
  pos: [number, number, number];
  target: [number, number, number];
}

const CAMERA_KEYFRAMES: CameraKeyframe[] = [
  { t: 0.0, pos: [-7.4, 2.75, 11.4], target: [-0.8, 1.85, 0.0] },
  { t: 1 / 3, pos: [2.4, 4.15, 9.6], target: [-0.9, 2.35, -0.2] },
  { t: 2 / 3, pos: [8.8, 2.05, 8.6], target: [-0.2, 1.95, -0.5] },
  { t: 1.0, pos: [3.2, 5.2, -10.8], target: [0.6, 1.9, 0.2] },
];

function sampleCameraPose(
  rawT: number,
  isMobile: boolean,
  viewportWidth: number,
  aspect: number,
  outPos: THREE.Vector3,
  outTarget: THREE.Vector3,
): void {
  const t = Math.max(0, Math.min(1, rawT));
  let left = CAMERA_KEYFRAMES[0];
  let right = CAMERA_KEYFRAMES[CAMERA_KEYFRAMES.length - 1];
  for (let i = 0; i < CAMERA_KEYFRAMES.length - 1; i++) {
    if (t >= CAMERA_KEYFRAMES[i].t && t <= CAMERA_KEYFRAMES[i + 1].t) {
      left = CAMERA_KEYFRAMES[i];
      right = CAMERA_KEYFRAMES[i + 1];
      break;
    }
  }

  const span = Math.max(0.0001, right.t - left.t);
  const rawU = (t - left.t) / span;
  const u = rawU * rawU * (3 - 2 * rawU);

  _pA.set(left.pos[0], left.pos[1], left.pos[2]);
  _pB.set(right.pos[0], right.pos[1], right.pos[2]);
  _tA.set(left.target[0], left.target[1], left.target[2]);
  _tB.set(right.target[0], right.target[1], right.target[2]);

  outPos.lerpVectors(_pA, _pB, u);
  outTarget.lerpVectors(_tA, _tB, u);

  if (isMobile) {
    outPos.multiplyScalar(1.26);
    outPos.y += 0.55;
    outTarget.set(0.0, 1.15, 0.0);
  } else if (viewportWidth < 1180 || aspect < 1.25) {
    // Tablet (portrait & landscape): center the coastal sanctuary cleanly above the dock
    const zoomScale = aspect < 1.0 ? 1.16 : 1.05;
    outPos.multiplyScalar(zoomScale);
    outPos.y += 0.25;
    outTarget.set(0.0, 1.35, 0.0);
  } else {
    _forward.subVectors(outTarget, outPos).normalize();
    _right.crossVectors(_forward, _up).normalize();
    outTarget.addScaledVector(_right, -1.85);
    outTarget.y -= 0.15;
  }
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function DitherCanvas({ progress, isMobile, reducedMotion }: DitherCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const targetProgressRef = useRef(progress);
  const smoothProgressRef = useRef(progress);
  const isMobileRef = useRef(isMobile);
  const reducedMotionRef = useRef(reducedMotion);
  const pointerRef = useRef({ x: 0, y: 0, smoothX: 0, smoothY: 0 });
  const orbitRef = useRef({
    yaw: 0,
    pitch: 0,
    targetYaw: 0,
    targetPitch: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    targetProgressRef.current = progress;
  }, [progress]);

  useEffect(() => {
    isMobileRef.current = isMobile;
  }, [isMobile]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
    );
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const camera = new THREE.PerspectiveCamera(
      42,
      (container.clientWidth || window.innerWidth) /
        Math.max(1, container.clientHeight || window.innerHeight),
      0.1,
      180,
    );

    const ripples = createRippleScheduler();
    const coastal = buildCoastalScene(
      interpolatePalette(targetProgressRef.current),
      isSoftwareGl,
      ripples,
    );

    const handlePointerMove = (e: PointerEvent) => {
      pointerRef.current.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointerRef.current.y = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;

      if (!isMobileRef.current && orbitRef.current.dragging) {
        const dx = e.clientX - orbitRef.current.lastX;
        const dy = e.clientY - orbitRef.current.lastY;
        orbitRef.current.lastX = e.clientX;
        orbitRef.current.lastY = e.clientY;
        orbitRef.current.targetYaw = THREE.MathUtils.clamp(
          orbitRef.current.targetYaw - dx * 0.0038,
          -0.62,
          0.62,
        );
        orbitRef.current.targetPitch = THREE.MathUtils.clamp(
          orbitRef.current.targetPitch + dy * 0.0024,
          -0.25,
          0.35,
        );
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (isMobileRef.current) return;
      orbitRef.current.dragging = true;
      orbitRef.current.lastX = e.clientX;
      orbitRef.current.lastY = e.clientY;
    };

    const handlePointerUp = () => {
      orbitRef.current.dragging = false;
    };

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const handleContextLost = (event: Event) => event.preventDefault();

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);
    renderer.domElement.addEventListener('webglcontextrestored', handleResize, false);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('resize', handleResize);

    if (!isSoftwareGl) {
      renderer.compile(coastal.scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    let lastNow = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 90);
      }
    }

    function tick() {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min(0.08, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      if (!reducedMotionRef.current) {
        elapsed += dt;
      }

      smoothProgressRef.current = THREE.MathUtils.damp(
        smoothProgressRef.current,
        targetProgressRef.current,
        10.0,
        dt,
      );
      const t = smoothProgressRef.current;

      pointerRef.current.smoothX = THREE.MathUtils.damp(
        pointerRef.current.smoothX,
        pointerRef.current.x,
        4.0,
        dt,
      );
      pointerRef.current.smoothY = THREE.MathUtils.damp(
        pointerRef.current.smoothY,
        pointerRef.current.y,
        4.0,
        dt,
      );

      if (!orbitRef.current.dragging) {
        orbitRef.current.targetYaw = THREE.MathUtils.damp(orbitRef.current.targetYaw, 0, 0.45, dt);
        orbitRef.current.targetPitch = THREE.MathUtils.damp(
          orbitRef.current.targetPitch,
          0,
          0.45,
          dt,
        );
      }
      orbitRef.current.yaw = THREE.MathUtils.damp(
        orbitRef.current.yaw,
        orbitRef.current.targetYaw,
        6.0,
        dt,
      );
      orbitRef.current.pitch = THREE.MathUtils.damp(
        orbitRef.current.pitch,
        orbitRef.current.targetPitch,
        6.0,
        dt,
      );

      const pal = interpolatePalette(t);
      setColorFromRgb(coastal.sharedColors.paper, pal.paper);
      setColorFromRgb(coastal.sharedColors.ink, pal.ink);
      setColorFromRgb(coastal.sharedColors.accent, pal.accent);
      setColorFromRgb(coastal.sharedColors.skyTop, pal.skyTop);
      setColorFromRgb(coastal.sharedColors.skyHorizon, pal.skyHorizon);
      setColorFromRgb(coastal.sharedColors.waterTint, pal.waterTint);

      const cosElev = Math.cos(pal.sunElevation);
      _sunDir
        .set(
          Math.sin(pal.sunAzimuth) * cosElev,
          Math.sin(pal.sunElevation),
          -Math.cos(pal.sunAzimuth) * cosElev,
        )
        .normalize();

      const nightFactor = THREE.MathUtils.smoothstep(t, 0.72, 0.94);

      for (const mat of coastal.solidMaterials) {
        mat.uniforms.uSunDir.value.copy(_sunDir);
        mat.uniforms.uContrast.value = pal.ditherContrast;
        mat.uniforms.uNightFactor.value = nightFactor;
      }

      ripples.update(elapsed, reducedMotionRef.current);

      coastal.waterMaterial.uniforms.uSunDir.value.copy(_sunDir);
      coastal.waterMaterial.uniforms.uTime.value = elapsed;
      coastal.waterMaterial.uniforms.uNightFactor.value = nightFactor;

      coastal.skyMaterial.uniforms.uSunDir.value.copy(_sunDir);
      coastal.skyMaterial.uniforms.uNightFactor.value = nightFactor;

      coastal.animate(elapsed, t);

      sampleCameraPose(
        t,
        isMobileRef.current,
        container?.clientWidth || window.innerWidth,
        camera.aspect,
        _camPos,
        _camTarget,
      );

      const yaw =
        orbitRef.current.yaw + (isMobileRef.current ? 0 : pointerRef.current.smoothX * 0.08);
      const pitch =
        orbitRef.current.pitch + (isMobileRef.current ? 0 : -pointerRef.current.smoothY * 0.04);

      const relX = _camPos.x - _camTarget.x;
      const relZ = _camPos.z - _camTarget.z;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      _camPos.x = _camTarget.x + relX * cosY - relZ * sinY;
      _camPos.z = _camTarget.z + relX * sinY + relZ * cosY;
      _camPos.y = Math.max(1.15, _camPos.y + pitch * 3.0);

      camera.position.copy(_camPos);
      camera.lookAt(_camTarget);
      coastal.skyDome.position.copy(_camPos);

      renderer.render(coastal.scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('resize', handleResize);

      coastal.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#F4F1EA] text-[#191F2C]">
        <div className="max-w-sm border border-black/15 bg-white/90 p-6 text-sm">
          <p className="font-display text-base font-semibold">WebGL preview unavailable</p>
          <p className="mt-2 opacity-75">
            Your browser does not currently have WebGL enabled. You can still browse the full
            portfolio chapters below.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      aria-label="Interactive surface-stable fractal dithering coastal architecture scene"
      className="fixed inset-0 h-full w-full cursor-grab active:cursor-grabbing"
    />
  );
}
