import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { PERSONAL_INFO } from '../data/portfolioData.ts';

interface CinematicIntroProps {
  onComplete?: () => void;
  forceShow?: boolean;
}

export const CinematicIntro: React.FC<CinematicIntroProps> = ({ onComplete, forceShow = false }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleDismiss = useCallback(() => {
    setIsVisible(false);
    try {
      sessionStorage.setItem('sudarshan_intro_seen', 'true');
    } catch {
      // sessionStorage may be blocked in strict iframe/privacy contexts
    }
    document.body.style.overflow = '';
    if (onComplete) onComplete();
  }, [onComplete]);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced && !forceShow) return;

    let hasSeen = false;
    try {
      hasSeen = Boolean(sessionStorage.getItem('sudarshan_intro_seen'));
    } catch {
      hasSeen = false;
    }

    if (!hasSeen || forceShow) {
      setIsVisible(true);
      document.body.style.overflow = 'hidden';

      const startTime = Date.now();
      const duration = 2600;

      const interval = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const currentProgress = Math.min((elapsed / duration) * 100, 100);
        setProgress(currentProgress);

        if (elapsed >= duration) {
          clearInterval(interval);
          handleDismiss();
        }
      }, 30);

      return () => {
        clearInterval(interval);
        document.body.style.overflow = '';
      };
    }
  }, [forceShow, handleDismiss]);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          key="cinematic-intro"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B1221] text-[#F5F5F0] overflow-hidden select-none"
        >
          <button
            onClick={handleDismiss}
            className="absolute top-6 right-6 sm:top-8 sm:right-10 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium text-[#CDD4E2] hover:text-[#F5F5F0] border border-[#F5F5F0]/15 hover:border-[#8B5CF6]/60 transition-colors cursor-pointer z-20"
          >
            <span>Skip</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <div className="relative z-10 flex flex-col items-center text-center px-6 max-w-xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="w-16 h-16 rounded-2xl bg-[#172554] border border-[#F5F5F0]/15 flex items-center justify-center mb-7"
            >
              <span className="text-2xl font-display font-medium text-[#F5F5F0] tracking-tight">
                SL
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.55 }}
              className="text-4xl sm:text-5xl md:text-6xl font-display font-medium tracking-tight text-[#F5F5F0] mb-3"
            >
              Sudarshan Lama
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35, duration: 0.5 }}
              className="text-sm sm:text-base text-[#A8B3C8] mb-9"
            >
              {PERSONAL_INFO.tagline}
            </motion.p>

            <div className="w-48 h-px bg-[#F5F5F0]/12 overflow-hidden">
              <div
                className="h-full bg-[#8B5CF6] transition-[width] duration-75 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
