import React, { useRef } from 'react';
import { motion, useScroll, useTransform, useSpring, useReducedMotion } from 'framer-motion';
import { MapPin, ArrowUpRight } from 'lucide-react';
import { EDUCATION_DATA } from '../data/portfolioData.ts';
import type { EducationItem } from '../types.ts';

interface ChapterProps {
  item: EducationItem;
  index: number;
  prefersReduced: boolean | null;
}

const EducationChapter: React.FC<ChapterProps> = ({ item, index, prefersReduced }) => {
  const chapterRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: chapterRef,
    offset: ['start 90%', 'end 20%'],
  });

  const numberY = useTransform(scrollYProgress, [0, 1], prefersReduced ? [0, 0] : [26, -22]);
  const contentOpacity = useTransform(
    scrollYProgress,
    [0, 0.2, 0.85, 1],
    prefersReduced ? [1, 1, 1, 1] : [0.55, 1, 1, 0.85]
  );

  const isCurrent = item.period === 'Current';

  return (
    <article
      ref={chapterRef}
      className="relative grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-10 py-14 md:py-20 pl-10 md:pl-0"
    >
      {/* Timeline Node */}
      <div
        className="absolute left-0 md:left-1/3 md:-translate-x-1/2 top-16 md:top-22 flex items-center justify-center z-10"
        aria-hidden="true"
      >
        <span
          className={`block w-3 h-3 rounded-full border-2 transition-colors ${
            isCurrent
              ? 'bg-[#8B5CF6] border-[#8B5CF6] ring-4 ring-[#8B5CF6]/20'
              : 'bg-[#0B1221] border-[#8B5CF6]'
          }`}
        />
      </div>

      {/* Left Column: Chapter Numeral & Date with Subtle Scroll Parallax */}
      <div className="md:col-span-4 md:pr-12 md:text-right">
        <motion.div style={{ y: numberY }} className="will-change-transform">
          <span className="font-mono text-xs tracking-wider text-[#A78BFA] block mb-2">
            Chapter {item.chapter}
          </span>
          <span className="font-display text-3xl sm:text-4xl font-medium text-[#F5F5F0] tabular-nums block leading-none">
            {item.year}
          </span>
          <span className="text-xs text-[#9AA6BD] block mt-2">
            {item.period}
            {item.status ? ` · ${item.status}` : ''}
          </span>
        </motion.div>
      </div>

      {/* Right Column: Editorial Chapter Narrative */}
      <motion.div
        style={{ opacity: contentOpacity }}
        initial={prefersReduced ? undefined : { opacity: 0, y: 24 }}
        whileInView={prefersReduced ? undefined : { opacity: 1, y: 0 }}
        viewport={{ once: false, amount: 'some' }}
        transition={{ duration: 0.6, delay: index * 0.04, ease: [0.22, 1, 0.36, 1] }}
        className="md:col-span-8 md:pl-12 will-change-transform"
      >
        <p className="text-xs font-medium text-[#B4A0FB] mb-2">
          {item.chapterTitle}
        </p>

        <h3 className="text-2xl sm:text-3xl font-display font-medium text-[#F5F5F0] tracking-tight leading-snug">
          {item.institution}
        </h3>

        <p className="mt-1.5 text-base text-[#CDD4E2]">
          {item.degree}
        </p>

        {/* Quiet unboxed metadata line: GPA & Location */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-5 pb-5 border-b border-[#F5F5F0]/[0.11] text-sm">
          {item.gpa && (
            <div className="flex items-baseline gap-2">
              <span className="text-xs text-[#9AA6BD]">GPA</span>
              <span className="font-mono text-base font-medium text-[#F5F5F0] tabular-nums">
                {item.gpa}
              </span>
            </div>
          )}

          {item.gpa && item.address && (
            <span className="text-[#F5F5F0]/30" aria-hidden="true">·</span>
          )}

          {item.address && item.mapUrl && (
            <a
              href={item.mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-[#A8B3C8] hover:text-[#F5F5F0] transition-colors group"
              title={`Open on Google Maps: ${item.address}`}
            >
              <MapPin className="w-3.5 h-3.5 text-[#B4A0FB] shrink-0" />
              <span className="group-hover:underline underline-offset-4">{item.address}</span>
              <ArrowUpRight className="w-3 h-3 opacity-75 group-hover:opacity-100" />
            </a>
          )}
        </div>

        {/* Highlights */}
        <ul className="mt-5 space-y-2.5 text-sm sm:text-[15px] text-[#C5CCDC] leading-relaxed max-w-2xl">
          {item.highlights.map((highlight, hIdx) => (
            <li key={hIdx} className="flex items-start gap-3">
              <span className="w-1 h-1 rounded-full bg-[#8B5CF6] mt-2.5 shrink-0" aria-hidden="true" />
              <span>{highlight}</span>
            </li>
          ))}
        </ul>
      </motion.div>
    </article>
  );
};

export const Education: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const timelineRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: timelineRef,
    offset: ['start 75%', 'end 65%'],
  });

  const smoothLineScale = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    restDelta: 0.001,
  });

  return (
    <section
      id="education"
      ref={sectionRef}
      className="py-24 md:py-32 relative bg-[#0F182D] border-y border-[#F5F5F0]/[0.06] scroll-mt-10"
    >
      <div className="max-w-6xl mx-auto px-6 md:px-10">
        {/* Section Header */}
        <motion.div
          initial={prefersReduced ? undefined : { opacity: 0, y: 20 }}
          whileInView={prefersReduced ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 'some' }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-2xl mb-12 md:mb-16"
        >
          <p className="text-sm font-medium text-[#B4A0FB] mb-2">
            Academic path
          </p>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-display font-medium tracking-tight text-[#F5F5F0]">
            Education
          </h2>
          <p className="mt-4 text-sm sm:text-base text-[#A8B3C8] leading-relaxed">
            A look through the schools and studies that shaped how I approach technology and problem solving.
          </p>
        </motion.div>

        {/* Scroll-Driven Storytelling Timeline */}
        <div ref={timelineRef} className="relative">
          {/* Base vertical hairline rail */}
          <div
            className="absolute left-[5px] md:left-1/3 md:-translate-x-1/2 top-16 bottom-16 w-px bg-[#F5F5F0]/[0.12]"
            aria-hidden="true"
          />

          {/* Animated purple progress rail drawn on scroll */}
          <motion.div
            style={{
              scaleY: prefersReduced ? 1 : smoothLineScale,
              transformOrigin: 'top center',
            }}
            className="absolute left-[5px] md:left-1/3 md:-translate-x-1/2 top-16 bottom-16 w-px bg-[#8B5CF6] will-change-transform"
            aria-hidden="true"
          />

          <div className="divide-y divide-[#F5F5F0]/[0.06]">
            {EDUCATION_DATA.map((item, index) => (
              <EducationChapter
                key={item.id}
                item={item}
                index={index}
                prefersReduced={prefersReduced}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
