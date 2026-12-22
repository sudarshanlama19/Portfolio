import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface SectionDividerProps {
  variant?: 'diamond' | 'code' | 'glow' | 'minimal';
  className?: string;
}

export const SectionDivider: React.FC<SectionDividerProps> = ({
  variant = 'diamond',
  className = '',
}) => {
  const prefersReduced = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className={`relative w-full max-w-6xl mx-auto px-6 md:px-10 py-3 flex items-center justify-center overflow-hidden pointer-events-none select-none ${className}`}
    >
      <div className="relative w-full h-px flex items-center justify-center">
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#F5F5F0]/[0.12] to-transparent" />
        {!prefersReduced && (
          <motion.div
            className="absolute h-px w-40 bg-gradient-to-r from-transparent via-[#8B5CF6]/70 to-transparent"
            animate={{ x: ['-160%', '160%'], opacity: [0, 0.8, 0] }}
            transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
          />
        )}
      </div>

      <div className="relative z-10 px-4 bg-[#0B1221]">
        {variant === 'diamond' && (
          <span className="block w-1.5 h-1.5 rotate-45 border border-[#8B5CF6]/70 bg-[#0B1221]" />
        )}
        {variant === 'code' && (
          <span className="block w-4 h-px bg-[#8B5CF6]/60" />
        )}
        {variant === 'glow' && (
          <span className="block w-1.5 h-1.5 rounded-full bg-[#8B5CF6]/65" />
        )}
        {variant === 'minimal' && (
          <span className="flex items-center gap-1.5">
            <span className="w-1 h-1 rounded-full bg-[#F5F5F0]/20" />
            <span className="w-1 h-1 rounded-full bg-[#8B5CF6]/70" />
            <span className="w-1 h-1 rounded-full bg-[#F5F5F0]/20" />
          </span>
        )}
      </div>
    </div>
  );
};
