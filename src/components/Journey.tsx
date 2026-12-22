import React from 'react';
import { motion } from 'framer-motion';
import { MapPin, ArrowUpRight } from 'lucide-react';
import { JOURNEY_DATA } from '../data/portfolioData.ts';
import { fadeInSlideUp, defaultViewport } from './MotionWrappers.tsx';

export const Journey: React.FC = () => {
  return (
    <section id="journey" className="py-24 md:py-28 relative scroll-mt-10">
      <div className="max-w-6xl mx-auto px-6 md:px-10">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={defaultViewport}
          variants={fadeInSlideUp}
          className="max-w-2xl mb-14"
        >
          <p className="text-sm font-medium text-[#B4A0FB] mb-2">
            So far
          </p>
          <h2 className="text-3xl sm:text-4xl font-display font-medium tracking-tight text-[#F5F5F0]">
            Journey
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#A8B3C8]">
            Key steps along the way from school projects to studying IT and building on the web.
          </p>
        </motion.div>

        {/* Quiet horizontal/stacked hairline index contrasting with Education's vertical storytelling */}
        <div className="divide-y divide-[#F5F5F0]/[0.1] border-y border-[#F5F5F0]/[0.1]">
          {JOURNEY_DATA.map((milestone, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={defaultViewport}
              transition={{ duration: 0.48, delay: index * 0.04, ease: [0.22, 1, 0.36, 1] }}
              className="py-7 px-3 -mx-3 rounded-xl hover:bg-[#121D36]/45 transition-colors grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-8 items-baseline"
            >
              <div className="md:col-span-2 flex items-center gap-3">
                <span className="font-mono text-xs text-[#B4A0FB] tabular-nums">
                  {milestone.year}
                </span>
                {milestone.highlight && (
                  <span className="text-[11px] font-medium text-[#F5F5F0]">
                    · Current
                  </span>
                )}
              </div>

              <div className="md:col-span-4">
                {milestone.mapUrl ? (
                  <a
                    href={milestone.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-start gap-1.5 text-base font-medium text-[#F5F5F0] hover:text-[#C4B5FD] transition-colors group"
                  >
                    <span>{milestone.title}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 mt-1 shrink-0 opacity-75 group-hover:opacity-100" />
                  </a>
                ) : (
                  <h3 className="text-base font-medium text-[#F5F5F0]">
                    {milestone.title}
                  </h3>
                )}
                {milestone.address && (
                  <p className="mt-1 text-xs text-[#9AA6BD] flex items-center gap-1">
                    <MapPin className="w-3 h-3 shrink-0 text-[#B4A0FB]" />
                    <span className="truncate">{milestone.address}</span>
                  </p>
                )}
              </div>

              <p className="md:col-span-6 text-sm text-[#A8B3C8] leading-relaxed">
                {milestone.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
