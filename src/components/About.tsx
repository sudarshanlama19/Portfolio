import React from 'react';
import { motion } from 'framer-motion';
import { PERSONAL_INFO, ABOUT_STATS } from '../data/portfolioData.ts';
import { fadeInSlideUp, defaultViewport } from './MotionWrappers.tsx';

export const About: React.FC = () => {
  return (
    <section id="about" className="py-24 md:py-28 relative scroll-mt-10">
      <div className="max-w-6xl mx-auto px-6 md:px-10">
        {/* Section Header */}
        <motion.div
          className="max-w-2xl mb-14"
          initial="hidden"
          whileInView="visible"
          viewport={defaultViewport}
          variants={fadeInSlideUp}
        >
          <p className="text-sm font-medium text-[#B4A0FB] mb-2">
            About
          </p>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-display font-medium tracking-tight text-[#F5F5F0] leading-tight">
            Learning by building things that actually work.
          </h2>
        </motion.div>

        {/* Asymmetric editorial grid: narrative left, facts ledger right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          <motion.div
            className="lg:col-span-7 space-y-5 text-base text-[#C5CCDC] leading-relaxed max-w-[65ch]"
            initial="hidden"
            whileInView="visible"
            viewport={defaultViewport}
            variants={fadeInSlideUp}
          >
            <p className="text-lg text-[#F5F5F0] leading-relaxed">
              {PERSONAL_INFO.bio}
            </p>
            <p>
              {PERSONAL_INFO.background}
            </p>
            <p>
              Outside of classes, I like figuring out how interfaces feel responsive and how simple game loops run in the browser. Right now my main goal is strengthening fundamentals in C while getting better at clean HTML, CSS, JavaScript, and modern front-end workflows.
            </p>
          </motion.div>

          {/* Clean hairline profile ledger */}
          <motion.aside
            className="lg:col-span-5 lg:border-l border-[#F5F5F0]/[0.11] lg:pl-10"
            initial="hidden"
            whileInView="visible"
            viewport={defaultViewport}
            variants={fadeInSlideUp}
          >
            <h3 className="text-xs font-medium text-[#9AA6BD] mb-4">
              At a glance
            </h3>
            <dl className="divide-y divide-[#F5F5F0]/[0.1] text-sm">
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#9AA6BD]">Program</dt>
                <dd className="text-[#F5F5F0] font-medium text-right">BIT · Semester 1</dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#9AA6BD]">Location</dt>
                <dd className="text-[#F5F5F0] text-right">Budhanilkantha, Kathmandu</dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#9AA6BD]">Grade 10 (SEE)</dt>
                <dd className="font-mono text-[#F5F5F0] tabular-nums text-right">3.62 GPA · 2024 AD</dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#9AA6BD]">Grade 12</dt>
                <dd className="font-mono text-[#F5F5F0] tabular-nums text-right">2.94 GPA · 2026 AD</dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#9AA6BD]">Focus</dt>
                <dd className="text-[#B4A0FB] text-right">Web &amp; AI Development</dd>
              </div>
            </dl>
          </motion.aside>
        </div>

        {/* Unboxed 4-column summary row */}
        <motion.div
          className="mt-16 pt-10 border-t border-[#F5F5F0]/[0.11] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8"
          initial="hidden"
          whileInView="visible"
          viewport={defaultViewport}
          variants={fadeInSlideUp}
        >
          {ABOUT_STATS.map((stat, index) => (
            <div key={index}>
              <p className="font-mono text-xs text-[#B4A0FB] mb-1.5">
                {stat.metric}
              </p>
              <h4 className="text-base font-medium text-[#F5F5F0] mb-1.5">
                {stat.title}
              </h4>
              <p className="text-sm text-[#A8B3C8] leading-relaxed">
                {stat.description}
              </p>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
};
