import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Code, Sparkles, Layout, Layers } from 'lucide-react';
import { SKILLS_DATA } from '../data/portfolioData.ts';
import { fadeInSlideUp, defaultViewport } from './MotionWrappers.tsx';

export const Skills: React.FC = () => {
  const [filter, setFilter] = useState<'all' | 'web' | 'programming' | 'ai' | 'design'>('all');

  const filteredSkills =
    filter === 'all'
      ? SKILLS_DATA
      : SKILLS_DATA.filter((s) => s.category === filter);

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case 'web':
        return <Layout className="w-4 h-4 text-[#B4A0FB]" />;
      case 'programming':
        return <Code className="w-4 h-4 text-[#B4A0FB]" />;
      case 'ai':
        return <Sparkles className="w-4 h-4 text-[#B4A0FB]" />;
      default:
        return <Layers className="w-4 h-4 text-[#B4A0FB]" />;
    }
  };

  const getCategoryLabel = (cat: string) => {
    switch (cat) {
      case 'web':
        return 'Web Development';
      case 'programming':
        return 'Programming';
      case 'ai':
        return 'AI & Workflows';
      default:
        return 'Tools';
    }
  };

  const tabs = [
    { id: 'all', label: 'All' },
    { id: 'web', label: 'Web' },
    { id: 'programming', label: 'Programming' },
    { id: 'ai', label: 'AI' },
    { id: 'design', label: 'Tools' },
  ] as const;

  return (
    <section id="skills" className="py-24 md:py-28 relative scroll-mt-10">
      <div className="max-w-6xl mx-auto px-6 md:px-10">
        {/* Section Header */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={defaultViewport}
          variants={fadeInSlideUp}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12"
        >
          <div>
            <p className="text-sm font-medium text-[#B4A0FB] mb-2">
              Technical stack
            </p>
            <h2 className="text-3xl sm:text-4xl font-display font-medium tracking-tight text-[#F5F5F0]">
              Skills
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#A8B3C8] max-w-xl">
              Tools and fundamentals I work with regularly as I study computer science and build web projects.
            </p>
          </div>

          {/* Segmented filter tabs */}
          <div className="flex items-center gap-1 p-1 bg-[#121D36] rounded-lg border border-[#F5F5F0]/[0.11] self-start md:self-auto overflow-x-auto max-w-full">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-all cursor-pointer whitespace-nowrap ${
                  filter === tab.id
                    ? 'bg-[#8B5CF6] text-[#F5F5F0]'
                    : 'text-[#A8B3C8] hover:text-[#F5F5F0] hover:bg-[#F5F5F0]/[0.05]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Clean 2-column ledger on desktop with subtle purple hover highlight */}
        <motion.div
          layout
          className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-2 border-t border-[#F5F5F0]/[0.11]"
        >
          <AnimatePresence mode="popLayout">
            {filteredSkills.map((skill, index) => {
              const filledSegments = Math.round((skill.percentage / 100) * 5);
              return (
                <motion.div
                  key={skill.name}
                  layout
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={defaultViewport}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.4, delay: index * 0.03, ease: [0.22, 1, 0.36, 1] }}
                  className="group relative py-6 px-3 -mx-3 rounded-xl border-b border-[#F5F5F0]/[0.1] hover:bg-[#121D36]/55 hover:border-[#8B5CF6]/45 transition-all duration-200 hover:-translate-y-0.5"
                >
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-[#121D36] border border-[#F5F5F0]/[0.11] group-hover:border-[#8B5CF6]/55 group-hover:bg-[#172554] flex items-center justify-center shrink-0 transition-colors">
                        {getCategoryIcon(skill.category)}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-base font-semibold text-[#F5F5F0] group-hover:text-[#C4B5FD] transition-colors truncate">
                          {skill.name}
                        </h3>
                        <p className="text-xs text-[#9AA6BD]">
                          {getCategoryLabel(skill.category)}
                        </p>
                      </div>
                    </div>

                    <span className="font-mono text-sm font-medium text-[#F5F5F0] group-hover:text-[#C4B5FD] tabular-nums shrink-0 pt-0.5 transition-colors">
                      {skill.percentage}%
                    </span>
                  </div>

                  <p className="text-sm text-[#A8B3C8] leading-relaxed mb-4 pl-11">
                    {skill.description}
                  </p>

                  {/* Visual progress bar + subtle 5-step segment dots (stable & readable) */}
                  <div className="pl-11 space-y-2">
                    <div
                      className="relative w-full h-1.5 rounded-full bg-[#172554]/90 overflow-hidden"
                      role="progressbar"
                      aria-valuenow={skill.percentage}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${skill.name} proficiency`}
                    >
                      <motion.div
                        initial={{ scaleX: 0 }}
                        whileInView={{ scaleX: skill.percentage / 100 }}
                        viewport={defaultViewport}
                        transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1], delay: index * 0.03 }}
                        style={{ transformOrigin: 'left center' }}
                        className="absolute inset-0 rounded-full bg-[#8B5CF6] group-hover:bg-[#A78BFA] transition-colors"
                      />
                    </div>

                    <div className="flex items-center gap-1.5" aria-hidden="true">
                      {[1, 2, 3, 4, 5].map((dot) => (
                        <span
                          key={dot}
                          className={`w-1.5 h-1.5 rounded-full transition-colors ${
                            dot <= filledSegments ? 'bg-[#A78BFA]' : 'bg-[#F5F5F0]/20'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
};
