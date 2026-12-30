import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { buildGoldenPyramid, createPyramidTextures } from '../three/pyramidAssets';
import { PageRoute } from '../types/egyxos';
import { useLanguage } from '../i18n/LanguageContext';

interface FaceItem {
  label: string;
  route: PageRoute;
  subtitle: string;
}

const PYRAMID_FACES: FaceItem[] = [
  {
    label: 'Landmarks',
    route: 'landmarks',
    subtitle: '27 governorates & archaeological sites',
  },
  {
    label: 'Egy Arabic',
    route: 'arabic',
    subtitle: 'Everyday phrases for visitors',
  },
  {
    label: 'Hieroglyphics',
    route: 'hieroglyphics',
    subtitle: 'Signs, sounds & fun facts',
  },
  {
    label: 'Feedback',
    route: 'feedback',
    subtitle: 'Reviews, ideas & visitor tips',
  },
];

interface PyramidHeroProps {
  onNavigate: (route: PageRoute) => void;
}

const normalizeAngle = (angle: number) => {
  const twoPi = Math.PI * 2;
  return ((angle % twoPi) + twoPi) % twoPi;
};

const getActiveFaceIndex = (rotY: number): number => {
  // Face 0 points +Z at rotY = 0; rotating counter-clockwise (-rotY) shows 1, 2, 3
  const step = Math.PI / 2;
  const idx = Math.round(normalizeAngle(-rotY) / step) % 4;
  return idx;
};

export const PyramidHero: React.FC<PyramidHeroProps> = ({ onNavigate }) => {
  const { t, lang } = useLanguage();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [activeFace, setActiveFace] = useState<number>(0);
  const [webglFailed, setWebglFailed] = useState<boolean>(false);

  // Mutable refs so UI updates never tear down the WebGL context
  const targetRotRef = useRef<number | null>(null);
  const rotYRef = useRef<number>(0.42); // Iconic 3/4 corner-forward view matching Ref 1!
  const isHoveringBtnRef = useRef<boolean>(false);
  const isDraggingRef = useRef<boolean>(false);
  const lastPointerXRef = useRef<number>(0);
  const velocityRef = useRef<number>(0);
  const activeFaceRef = useRef<number>(0);

  const rotateToFace = (index: number) => {
    const wrapped = ((index % 4) + 4) % 4;
    const baseTarget = -wrapped * (Math.PI / 2);
    // Find nearest angular equivalent to current rotation for smooth damping
    const current = rotYRef.current;
    const twoPi = Math.PI * 2;
    let delta = ((baseTarget - current) % twoPi + twoPi) % twoPi;
    if (delta > Math.PI) delta -= twoPi;
    targetRotRef.current = current + delta;
    velocityRef.current = 0;
    activeFaceRef.current = wrapped;
    setActiveFace(wrapped);
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    // Detect software WebGL strictly for rendering cost/pacing
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 560;
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.touchAction = 'pan-y';
    canvas.style.cursor = 'grab';

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    const onContextRestored = () => setWebglFailed(false);
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();

    // Studio environment map for crisp metallic capstone sheen
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 1.55, 7.65);
    camera.lookAt(0, 1.52, 0);

    // Balanced 3-point warm desert lighting rig matching Ref 1 lit-right / shaded-left faces
    const keyLight = new THREE.DirectionalLight(0xffdfb0, 2.85);
    keyLight.position.set(6.5, 5.2, 5.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -5;
    keyLight.shadow.camera.right = 5;
    keyLight.shadow.camera.top = 5;
    keyLight.shadow.camera.bottom = -5;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0xfff1dc, 0x4f3a25, 0.9);
    scene.add(hemiLight);

    const fillLight = new THREE.DirectionalLight(0xcddbf0, 0.62);
    fillLight.position.set(-6.0, 2.8, 3.0);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffd08a, 1.1);
    rimLight.position.set(-2.5, 4.5, -5.5);
    scene.add(rimLight);

    // Build stepped golden limestone pyramid
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const textures = createPyramidTextures(maxAnisotropy);
    const pyramid = buildGoldenPyramid(textures);
    pyramid.group.rotation.y = rotYRef.current;
    scene.add(pyramid.group);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Resize observer for exact responsive framing
    const handleResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || 560;
      camera.aspect = w / h;
      // Scale distance gently on narrow viewports so full pyramid stays majestic
      const zDist = w < 640 ? 9.1 : w < 1024 ? 8.1 : 7.45;
      camera.position.z = zDist;
      camera.position.y = w < 640 ? 1.65 : 1.55;
      camera.lookAt(0, w < 640 ? 1.52 : 1.48, 0);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    handleResize();
    window.addEventListener('resize', handleResize);

    // Interactive drag/swipe handlers
    const onPointerDown = (e: PointerEvent) => {
      isDraggingRef.current = true;
      lastPointerXRef.current = e.clientX;
      targetRotRef.current = null;
      velocityRef.current = 0;
      canvas.style.cursor = 'grabbing';
      canvas.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current) return;
      const dx = e.clientX - lastPointerXRef.current;
      lastPointerXRef.current = e.clientX;
      const deltaAngle = dx * 0.0085;
      rotYRef.current += deltaAngle;
      velocityRef.current = deltaAngle * 0.85;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;
      canvas.style.cursor = 'grab';
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer already released
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function tick(now = performance.now()) {
      if (disposed) return;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!isDraggingRef.current) {
        if (targetRotRef.current !== null) {
          rotYRef.current = THREE.MathUtils.damp(
            rotYRef.current,
            targetRotRef.current,
            6.5,
            dt
          );
          if (Math.abs(targetRotRef.current - rotYRef.current) < 0.002) {
            rotYRef.current = targetRotRef.current;
            targetRotRef.current = null;
          }
        } else if (Math.abs(velocityRef.current) > 0.0005) {
          rotYRef.current += velocityRef.current;
          velocityRef.current *= Math.pow(0.08, dt);
        } else if (!prefersReducedMotion && !isHoveringBtnRef.current) {
          // Continuous majestic slow rotation — showcases all 4 faces seamlessly
          rotYRef.current -= dt * 0.24;
        }
      }

      pyramid.group.rotation.y = rotYRef.current;

      const idx = getActiveFaceIndex(rotYRef.current);
      if (idx !== activeFaceRef.current) {
        activeFaceRef.current = idx;
        setActiveFace(idx);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(() => tick(performance.now()));
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick(performance.now());

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      pyramid.dispose();
      envTarget.dispose();
      renderer.dispose();
    };
  }, []);

  const faceLabels: Record<PageRoute, string> = {
    home: t.navHome,
    landmarks: t.navLandmarks,
    governorate: t.navLandmarks,
    'landmark-detail': t.navLandmarks,
    arabic: t.navArabic,
    hieroglyphics: t.navHieroglyphics,
    feedback: t.navFeedback,
  };
  const currentFace = PYRAMID_FACES[activeFace];

  return (
    <section
      className="relative flex flex-col items-center justify-end w-full flex-1 overflow-hidden select-none"
      style={{ minHeight: 'calc(100vh - 84px)' }}
      aria-label={`${t.brandName} — ${t.heroLine1} ${t.heroLine2}`}
    >
      {/* Background monumental heading — pyramid apex intentionally overlaps middle of "Ancient Egypt" as in Reference 1 */}
      <div className="pointer-events-none absolute inset-x-0 top-[6%] sm:top-[5%] md:top-[4%] z-0 flex flex-col items-center text-center px-4">
        <h1
          className="font-display font-extrabold text-[#0a0a0a] tracking-[-0.03em] leading-[0.94]"
          style={{
            fontSize: 'clamp(2.8rem, 7.6vw, 7.2rem)',
            textWrap: 'balance',
            fontFamily: lang === 'ar' ? 'var(--font-arabic)' : undefined,
          }}
        >
          <span className="block">{t.heroLine1}</span>
          <span className="block whitespace-nowrap">{t.heroLine2}</span>
        </h1>
      </div>

      {/* Dedicated Three.js 3D Pyramid Container (sits IN FRONT of the display text!) */}
      <div className="relative z-10 w-full flex-1 flex items-end justify-center mt-[84px] sm:mt-[96px] md:mt-[105px]">
        <div
          ref={mountRef}
          className="w-full h-[54vh] sm:h-[60vh] md:h-[65vh] min-h-[380px] max-h-[680px]"
          aria-label={`${t.heroLine1} ${t.heroLine2}`}
        />

        {/* Graceful non-WebGL SVG golden pyramid fallback */}
        {webglFailed && (
          <div className="absolute inset-0 flex items-end justify-center pointer-events-none">
            <svg
              viewBox="0 0 800 500"
              className="w-full max-w-[920px] h-auto"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="pyrLeft" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#8b6232" />
                  <stop offset="100%" stopColor="#462d13" />
                </linearGradient>
                <linearGradient id="pyrRight" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#efca84" />
                  <stop offset="100%" stopColor="#b57d36" />
                </linearGradient>
              </defs>
              <polygon points="400,20 70,500 375,500" fill="url(#pyrLeft)" />
              <polygon points="400,20 375,500 730,500" fill="url(#pyrRight)" />
            </svg>
          </div>
        )}

        {/* Side rotation chevrons (minimal affordances to cycle the 4 pyramid faces) */}
        <button
          type="button"
          onClick={() => rotateToFace(activeFace - 1)}
          aria-label={t.navHome}
          className="egyxos-focus absolute left-4 sm:left-8 md:left-12 bottom-[14%] sm:bottom-[15%] z-20 flex h-11 w-11 items-center justify-center rounded-full bg-[#f3ece0]/85 border border-[#0a0a0a]/20 text-[#0a0a0a] hover:bg-[#ba965e] hover:border-[#0a0a0a]/40 transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" strokeWidth={2.5} />
        </button>

        <button
          type="button"
          onClick={() => rotateToFace(activeFace + 1)}
          aria-label={t.navLandmarks}
          className="egyxos-focus absolute right-4 sm:right-8 md:right-12 bottom-[14%] sm:bottom-[15%] z-20 flex h-11 w-11 items-center justify-center rounded-full bg-[#f3ece0]/85 border border-[#0a0a0a]/20 text-[#0a0a0a] hover:bg-[#ba965e] hover:border-[#0a0a0a]/40 transition-colors cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" strokeWidth={2.5} />
        </button>

        {/* Signature floating obsidian black capsule CTA button over the lower front face (Ref 1) */}
        <div
          className="absolute left-1/2 -translate-x-1/2 bottom-[12%] sm:bottom-[13%] z-30 flex flex-col items-center gap-3"
          onMouseEnter={() => {
            isHoveringBtnRef.current = true;
          }}
          onMouseLeave={() => {
            isHoveringBtnRef.current = false;
          }}
        >
          <button
            type="button"
            onClick={() => onNavigate(currentFace.route)}
            className="egyxos-pill-black egyxos-focus font-display font-bold text-[1.1rem] sm:text-[1.28rem] md:text-[1.45rem] tracking-[0.005em] px-9 sm:px-12 py-3 sm:py-3.5 rounded-full whitespace-nowrap shrink-0 cursor-pointer min-w-[200px] sm:min-w-[235px]"
            style={lang === 'ar' ? { fontFamily: 'var(--font-arabic)' } : undefined}
          >
            {faceLabels[currentFace.route] || currentFace.label}
          </button>

          {/* Subtle interactive face selector links along the bottom edge */}
          <div className="flex items-center gap-3 sm:gap-5 px-4 py-1.5 rounded-full bg-[#f3ece0]/88 border border-[#0a0a0a]/12 text-xs sm:text-[13px] font-medium">
            {PYRAMID_FACES.map((face, i) => (
              <button
                key={face.route}
                type="button"
                onClick={() => {
                  if (i === activeFace) {
                    onNavigate(face.route);
                  } else {
                    rotateToFace(i);
                  }
                }}
                className={`egyxos-focus whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  i === activeFace
                    ? 'text-[#0a0a0a] font-bold underline underline-offset-4 decoration-2'
                    : 'text-[#5c5449] hover:text-[#0a0a0a]'
                }`}
                style={lang === 'ar' ? { fontFamily: 'var(--font-arabic)' } : undefined}
              >
                {faceLabels[face.route] || face.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
