import React, { useEffect, useRef, useState } from 'react';

interface InteractivePortrait3DProps {
  src: string;
  alt: string;
}

const MAX_TILT = 11; // Subtle, realistic 3D rotation in degrees
const LERP = 0.12; // Smooth 60 FPS easing factor

/**
 * Interactive 3D hover showcase for the existing profile photograph.
 * Uses direct DOM transforms inside requestAnimationFrame so React never
 * re-renders on pointermove. Preserves the photo, aspect ratio, and layout.
 */
export const InteractivePortrait3D: React.FC<InteractivePortrait3DProps> = ({
  src,
  alt,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const tiltLayerRef = useRef<HTMLDivElement>(null);
  const bgLayerRef = useRef<HTMLDivElement>(null);
  const ringLayerRef = useRef<HTMLDivElement>(null);
  const photoLayerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const lightRef = useRef<HTMLDivElement>(null);
  const rimRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);

  const [isFinePointer, setIsFinePointer] = useState<boolean>(false);
  const [isTouchActive, setIsTouchActive] = useState<boolean>(false);

  // Target and current interpolated values stored in refs (no re-renders per frame)
  const targetRef = useRef({
    nx: 0, // -0.5 .. 0.5
    ny: 0, // -0.5 .. 0.5
    px: 50, // 0 .. 100 (%)
    py: 50, // 0 .. 100 (%)
    hover: 0, // 0 .. 1
  });
  const currentRef = useRef({
    nx: 0,
    ny: 0,
    px: 50,
    py: 50,
    hover: 0,
    ringAngle: 0,
  });
  const rafIdRef = useRef<number | null>(null);
  const isHoveredRef = useRef<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const update = () => setIsFinePointer(mq.matches);
    update();

    if (mq.addEventListener) {
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }
    mq.addListener(update);
    return () => mq.removeListener(update);
  }, []);

  const applyFrame = () => {
    const c = currentRef.current;
    const t = targetRef.current;

    c.nx += (t.nx - c.nx) * LERP;
    c.ny += (t.ny - c.ny) * LERP;
    c.px += (t.px - c.px) * LERP;
    c.py += (t.py - c.py) * LERP;
    c.hover += (t.hover - c.hover) * LERP;

    // Gentle continuous orbital drift on the circular outline while hovered
    if (c.hover > 0.01) {
      c.ringAngle += 0.35 * c.hover;
    }

    const rotateY = c.nx * 2 * MAX_TILT; // Left mouse -> negative (tilts left), Right -> positive
    const rotateX = -c.ny * 2 * MAX_TILT; // Up mouse -> positive (tilts up), Down -> negative
    const scale = 1 + c.hover * 0.055;

    if (tiltLayerRef.current) {
      tiltLayerRef.current.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(
        3
      )}deg) rotateY(${rotateY.toFixed(3)}deg) scale3d(${scale.toFixed(
        4
      )}, ${scale.toFixed(4)}, 1)`;
    }

    // Deep decorative glow parallax (moves opposite at slower speed)
    if (bgLayerRef.current) {
      const bx = -c.nx * 10;
      const by = -c.ny * 10;
      bgLayerRef.current.style.transform = `translate3d(${bx.toFixed(
        2
      )}px, ${by.toFixed(2)}px, -18px) scale(${(1 + c.hover * 0.14).toFixed(
        3
      )})`;
      bgLayerRef.current.style.opacity = (0.25 + c.hover * 0.55).toFixed(3);
    }

    // Circular outline ring parallax layer (distinct speed & gentle spin)
    if (ringLayerRef.current) {
      const rx = -c.nx * 6;
      const ry = -c.ny * 6;
      const rScale = 1 + c.hover * 0.08;
      ringLayerRef.current.style.transform = `translate3d(${rx.toFixed(
        2
      )}px, ${ry.toFixed(2)}px, 8px) rotate(${c.ringAngle.toFixed(
        2
      )}deg) scale(${rScale.toFixed(3)})`;
      ringLayerRef.current.style.opacity = (0.45 + c.hover * 0.55).toFixed(3);
    }

    // Main portrait frame elevation & subtle shadow
    if (photoLayerRef.current) {
      const fx = c.nx * 3;
      const fy = c.ny * 3;
      photoLayerRef.current.style.transform = `translate3d(${fx.toFixed(
        2
      )}px, ${fy.toFixed(2)}px, 18px)`;
      const shadowY = 12 + c.ny * 10;
      const shadowX = -c.nx * 10;
      const shadowAlpha = 0.22 + c.hover * 0.28;
      photoLayerRef.current.style.boxShadow = `${shadowX.toFixed(
        1
      )}px ${shadowY.toFixed(
        1
      )}px 28px -6px rgba(139, 92, 246, ${shadowAlpha.toFixed(
        3
      )}), 0 10px 25px -8px rgba(23, 37, 84, 0.75)`;
    }

    // Subtle internal portrait parallax shift (kept tiny so image stays crisp & unclipped)
    if (imgRef.current) {
      const ix = -c.nx * 5;
      const iy = -c.ny * 5;
      const iScale = 1 + c.hover * 0.05;
      imgRef.current.style.transform = `translate3d(${ix.toFixed(
        2
      )}px, ${iy.toFixed(2)}px, 0) scale(${iScale.toFixed(3)})`;
    }

    // Mouse-following soft radial light gradient (#8B5CF6 + subtle white specular)
    if (lightRef.current) {
      lightRef.current.style.opacity = (c.hover * 0.9).toFixed(3);
      lightRef.current.style.background = `radial-gradient(circle 95px at ${c.px.toFixed(
        1
      )}% ${c.py.toFixed(
        1
      )}%, rgba(255, 255, 255, 0.18) 0%, rgba(139, 92, 246, 0.26) 38%, rgba(139, 92, 246, 0) 76%)`;
    }

    // Gentle rim highlight reacting to light angle around the portrait border
    if (rimRef.current) {
      rimRef.current.style.opacity = (c.hover * 0.85).toFixed(3);
      rimRef.current.style.background = `radial-gradient(circle 80px at ${c.px.toFixed(
        1
      )}% ${c.py.toFixed(
        1
      )}%, rgba(167, 139, 250, 0.55) 0%, rgba(139, 92, 246, 0.18) 45%, transparent 75%)`;
    }

    // Subtle scoped custom reticle indicator while hovering the portrait
    if (cursorRef.current) {
      cursorRef.current.style.opacity = (c.hover * 0.9).toFixed(3);
      cursorRef.current.style.left = `${c.px.toFixed(2)}%`;
      cursorRef.current.style.top = `${c.py.toFixed(2)}%`;
    }

    const settled =
      !isHoveredRef.current &&
      Math.abs(t.nx - c.nx) < 0.001 &&
      Math.abs(t.ny - c.ny) < 0.001 &&
      Math.abs(t.hover - c.hover) < 0.002;

    if (settled) {
      // Snap cleanly to rest and stop the rAF loop to save resources
      c.nx = 0;
      c.ny = 0;
      c.hover = 0;
      if (tiltLayerRef.current) tiltLayerRef.current.style.transform = '';
      if (bgLayerRef.current) {
        bgLayerRef.current.style.transform = 'translate3d(0, 0, -18px)';
        bgLayerRef.current.style.opacity = '0.25';
      }
      if (ringLayerRef.current) {
        ringLayerRef.current.style.transform = `translate3d(0, 0, 8px) rotate(${c.ringAngle.toFixed(2)}deg)`;
        ringLayerRef.current.style.opacity = '0.45';
      }
      if (photoLayerRef.current) {
        photoLayerRef.current.style.transform = 'translate3d(0, 0, 18px)';
        photoLayerRef.current.style.boxShadow = '';
      }
      if (imgRef.current) imgRef.current.style.transform = '';
      if (lightRef.current) lightRef.current.style.opacity = '0';
      if (rimRef.current) rimRef.current.style.opacity = '0';
      if (cursorRef.current) cursorRef.current.style.opacity = '0';
      rafIdRef.current = null;
      return;
    }

    rafIdRef.current = window.requestAnimationFrame(applyFrame);
  };

  const ensureLoop = () => {
    if (rafIdRef.current === null && typeof window !== 'undefined') {
      rafIdRef.current = window.requestAnimationFrame(applyFrame);
    }
  };

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null && typeof window !== 'undefined') {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, []);

  const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isFinePointer || e.pointerType !== 'mouse') return;
    isHoveredRef.current = true;
    targetRef.current.hover = 1;
    updateCoords(e);
    ensureLoop();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isFinePointer || e.pointerType !== 'mouse') return;
    if (!isHoveredRef.current) {
      isHoveredRef.current = true;
      targetRef.current.hover = 1;
    }
    updateCoords(e);
    ensureLoop();
  };

  const handlePointerLeave = () => {
    isHoveredRef.current = false;
    targetRef.current.nx = 0;
    targetRef.current.ny = 0;
    targetRef.current.hover = 0;
    ensureLoop();
  };

  const updateCoords = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const rawX = (e.clientX - rect.left) / rect.width;
    const rawY = (e.clientY - rect.top) / rect.height;
    const clampedX = Math.max(0, Math.min(1, rawX));
    const clampedY = Math.max(0, Math.min(1, rawY));

    targetRef.current.nx = clampedX - 0.5;
    targetRef.current.ny = clampedY - 0.5;
    targetRef.current.px = clampedX * 100;
    targetRef.current.py = clampedY * 100;
  };

  return (
    <div
      ref={containerRef}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onTouchStart={() => !isFinePointer && setIsTouchActive(true)}
      onTouchEnd={() => setIsTouchActive(false)}
      onTouchCancel={() => setIsTouchActive(false)}
      className="relative group shrink-0 w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 select-none"
      style={{
        perspective: '900px',
      }}
    >
      <div
        ref={tiltLayerRef}
        className={`relative w-full h-full will-change-transform ${
          !isFinePointer
            ? `transition-transform duration-300 ease-out ${
                isTouchActive ? 'scale-[1.03]' : 'scale-100'
              }`
            : ''
        }`}
        style={{
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Layer 0: Subtle ambient depth backdrop glow */}
        <div
          ref={bgLayerRef}
          aria-hidden="true"
          className="absolute -inset-2 rounded-full pointer-events-none opacity-25 will-change-transform"
          style={{
            background:
              'radial-gradient(circle, rgba(139, 92, 246, 0.42) 0%, rgba(23, 37, 84, 0.25) 55%, transparent 75%)',
            filter: 'blur(10px)',
            transform: 'translate3d(0, 0, -18px)',
          }}
        />

        {/* Layer 1: Decorative circular outline moving at distinct parallax speed */}
        <div
          ref={ringLayerRef}
          aria-hidden="true"
          className="absolute -inset-2.5 rounded-full pointer-events-none opacity-45 will-change-transform"
          style={{
            transform: 'translate3d(0, 0, 8px)',
          }}
        >
          <svg
            viewBox="0 0 120 120"
            className="w-full h-full overflow-visible"
            fill="none"
          >
            <defs>
              <linearGradient
                id="portrait-ring-grad"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.9" />
                <stop offset="50%" stopColor="#A78BFA" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#F5F5F0" stopOpacity="0.7" />
              </linearGradient>
            </defs>
            <circle
              cx="60"
              cy="60"
              r="56"
              stroke="url(#portrait-ring-grad)"
              strokeWidth="1.25"
              strokeDasharray="18 8 4 8"
              strokeLinecap="round"
            />
            <circle cx="60" cy="4" r="2.2" fill="#8B5CF6" />
            <circle cx="60" cy="116" r="1.6" fill="#A78BFA" opacity="0.85" />
          </svg>
        </div>

        {/* Layer 2: Main portrait container (preserves exact existing styling & photo) */}
        <div
          ref={photoLayerRef}
          className="relative w-full h-full rounded-2xl overflow-hidden border-2 border-[#8B5CF6]/70 shadow-xl bg-slate-900 will-change-transform"
          style={{
            transform: 'translate3d(0, 0, 18px)',
          }}
        >
          <img
            ref={imgRef}
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-full h-full object-cover will-change-transform"
          />

          {/* Original subtle bottom vignette */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#172554]/80 via-transparent to-transparent pointer-events-none" />

          {/* Layer 3: Mouse-following soft radial light effect */}
          <div
            ref={lightRef}
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none opacity-0 mix-blend-screen will-change-[opacity]"
          />

          {/* Subtle rim highlight overlay around portrait edges */}
          <div
            ref={rimRef}
            aria-hidden="true"
            className="absolute inset-0 rounded-2xl pointer-events-none opacity-0 p-[1px] will-change-[opacity]"
            style={{
              WebkitMask:
                'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
            }}
          />

          {/* Subtle scoped custom cursor lens indicator inside portrait bounds */}
          {isFinePointer && (
            <div
              ref={cursorRef}
              aria-hidden="true"
              className="pointer-events-none absolute w-7 h-7 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#8B5CF6]/75 bg-[#8B5CF6]/10 opacity-0 shadow-[0_0_12px_rgba(139,92,246,0.35)]"
            />
          )}
        </div>
      </div>
    </div>
  );
};
