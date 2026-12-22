import React from 'react';
import { motion, type Variants } from 'framer-motion';

const smoothEase: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.06,
    },
  },
};

export const staggerFast: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.04,
    },
  },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      duration: 0.55,
      ease: smoothEase,
    },
  },
};

export const fadeInSlideUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
      ease: smoothEase,
    },
  },
};

export const maskReveal: Variants = {
  hidden: { opacity: 0, y: 18, clipPath: 'inset(0 0 18% 0)' },
  visible: {
    opacity: 1,
    y: 0,
    clipPath: 'inset(0 0 0% 0)',
    transition: {
      duration: 0.65,
      ease: smoothEase,
    },
  },
};

export const slideInLeft: Variants = {
  hidden: { opacity: 0, x: -26 },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.55,
      ease: smoothEase,
    },
  },
};

export const slideInRight: Variants = {
  hidden: { opacity: 0, x: 26 },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.55,
      ease: smoothEase,
    },
  },
};

export const fadeInScale: Variants = {
  hidden: { opacity: 0, scale: 0.96 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: {
      duration: 0.55,
      ease: smoothEase,
    },
  },
};

/**
 * Bidirectional viewport configuration:
 * Animates smoothly both when scrolling down and reversing when scrolling back up.
 * Uses `amount: 'some'` so tall mobile/tablet blocks never remain stuck hidden.
 */
export const defaultViewport = {
  once: false,
  amount: 'some' as const,
  margin: '-24px 0px -24px 0px',
};

interface MotionSectionProps {
  id?: string;
  className?: string;
  children: React.ReactNode;
}

export const MotionSection: React.FC<MotionSectionProps> = ({ id, className, children }) => {
  return (
    <motion.section
      id={id}
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={defaultViewport}
      variants={staggerContainer}
    >
      {children}
    </motion.section>
  );
};
