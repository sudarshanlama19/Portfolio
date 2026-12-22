import React, { useEffect, useRef, useState } from 'react';
import { motion, useSpring } from 'framer-motion';

interface MagneticProps {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}

/**
 * Subtle magnetic hover interaction for buttons and links.
 * Uses compositor-only transform springs and disables itself on
 * touch/coarse-pointer devices and when reduced motion is preferred.
 */
export const Magnetic: React.FC<MagneticProps> = ({
  children,
  className = '',
  strength = 0.22,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);

  const springX = useSpring(0, { stiffness: 320, damping: 24, mass: 0.45 });
  const springY = useSpring(0, { stiffness: 320, damping: 24, mass: 0.45 });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const fineMq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setEnabled(fineMq.matches && !reducedMq.matches);
    update();

    fineMq.addEventListener?.('change', update);
    reducedMq.addEventListener?.('change', update);
    return () => {
      fineMq.removeEventListener?.('change', update);
      reducedMq.removeEventListener?.('change', update);
    };
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!enabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    const maxOffset = 7;

    springX.set(Math.max(-maxOffset, Math.min(maxOffset, dx * strength)));
    springY.set(Math.max(-maxOffset, Math.min(maxOffset, dy * strength)));
  };

  const handleMouseLeave = () => {
    springX.set(0);
    springY.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ x: springX, y: springY }}
      className={`inline-flex ${className}`}
    >
      {children}
    </motion.div>
  );
};
