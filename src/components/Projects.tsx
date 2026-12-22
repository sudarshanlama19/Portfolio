import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ExternalLink,
  Play,
  Github,
  Gamepad2,
  Monitor,
  RefreshCw,
  Layers,
  Code2,
  Sparkles,
  Smartphone,
  Tablet,
  Laptop,
  RotateCcw,
  Lock,
  Terminal,
  Cpu,
  X,
} from 'lucide-react';
import { FEATURED_PROJECT, PROJECTS_GALLERY } from '../data/portfolioData.ts';
import type { Project } from '../types.ts';
import { fadeInSlideUp, defaultViewport } from './MotionWrappers.tsx';
import { Magnetic } from './Magnetic.tsx';

interface ProjectCardProps {
  project: Project;
  onOpenPreview: (project: Project) => void;
}

const CARD_MAX_TILT = 4.2;
const CARD_LERP = 0.12;

const ProjectCard: React.FC<ProjectCardProps> = ({ project, onOpenPreview }) => {
  const readingTimeDisplay = project.readingTime || `${project.estimatedMinutes || 3} min read`;
  const hasLiveUrl = Boolean(project.liveUrl && project.liveUrl !== '#');

  const cardRef = useRef<HTMLElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const [isFinePointer, setIsFinePointer] = useState(false);

  const targetRef = useRef({ nx: 0, ny: 0, px: 50, py: 50, hover: 0 });
  const currentRef = useRef({ nx: 0, ny: 0, px: 50, py: 50, hover: 0 });
  const hoveredRef = useRef(false);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const fineMq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setIsFinePointer(fineMq.matches && !reducedMq.matches);
    update();
    fineMq.addEventListener?.('change', update);
    reducedMq.addEventListener?.('change', update);
    return () => {
      fineMq.removeEventListener?.('change', update);
      reducedMq.removeEventListener?.('change', update);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  const stepFrame = () => {
    const c = currentRef.current;
    const t = targetRef.current;

    c.nx += (t.nx - c.nx) * CARD_LERP;
    c.ny += (t.ny - c.ny) * CARD_LERP;
    c.px += (t.px - c.px) * CARD_LERP;
    c.py += (t.py - c.py) * CARD_LERP;
    c.hover += (t.hover - c.hover) * CARD_LERP;

    const rotateY = c.nx * 2 * CARD_MAX_TILT;
    const rotateX = -c.ny * 2 * CARD_MAX_TILT;

    if (cardRef.current) {
      cardRef.current.style.transform = `perspective(1200px) rotateX(${rotateX.toFixed(
        3
      )}deg) rotateY(${rotateY.toFixed(3)}deg) translate3d(0, ${(-c.hover * 3).toFixed(2)}px, 0)`;
      const sx = -c.nx * 14;
      const sy = 14 + c.ny * 10;
      const alpha = c.hover * 0.16;
      cardRef.current.style.boxShadow = `${sx.toFixed(1)}px ${sy.toFixed(
        1
      )}px 42px -12px rgba(139, 92, 246, ${alpha.toFixed(3)}), 0 18px 38px -18px rgba(0, 0, 0, ${(
        0.35 +
        c.hover * 0.2
      ).toFixed(2)})`;
    }

    if (imgRef.current) {
      const ix = -c.nx * 10;
      const iy = -c.ny * 8;
      const scale = 1 + c.hover * 0.035;
      imgRef.current.style.transform = `translate3d(${ix.toFixed(2)}px, ${iy.toFixed(
        2
      )}px, 0) scale(${scale.toFixed(3)})`;
    }

    if (spotlightRef.current) {
      spotlightRef.current.style.opacity = (c.hover * 0.85).toFixed(3);
      spotlightRef.current.style.background = `radial-gradient(420px circle at ${c.px.toFixed(
        1
      )}% ${c.py.toFixed(1)}%, rgba(139, 92, 246, 0.16) 0%, rgba(139, 92, 246, 0.04) 40%, transparent 72%)`;
    }

    const settled =
      !hoveredRef.current &&
      Math.abs(t.nx - c.nx) < 0.001 &&
      Math.abs(t.ny - c.ny) < 0.001 &&
      Math.abs(t.hover - c.hover) < 0.002;

    if (settled) {
      c.nx = 0;
      c.ny = 0;
      c.hover = 0;
      if (cardRef.current) {
        cardRef.current.style.transform = '';
        cardRef.current.style.boxShadow = '';
      }
      if (imgRef.current) imgRef.current.style.transform = '';
      if (spotlightRef.current) spotlightRef.current.style.opacity = '0';
      rafRef.current = null;
      return;
    }

    rafRef.current = window.requestAnimationFrame(stepFrame);
  };

  const ensureLoop = () => {
    if (rafRef.current === null && typeof window !== 'undefined') {
      rafRef.current = window.requestAnimationFrame(stepFrame);
    }
  };

  const updatePointer = (e: React.PointerEvent<HTMLElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const rx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ry = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    targetRef.current.nx = rx - 0.5;
    targetRef.current.ny = ry - 0.5;
    targetRef.current.px = rx * 100;
    targetRef.current.py = ry * 100;
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLElement>) => {
    if (!isFinePointer || e.pointerType !== 'mouse') return;
    hoveredRef.current = true;
    targetRef.current.hover = 1;
    updatePointer(e);
    ensureLoop();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!isFinePointer || e.pointerType !== 'mouse') return;
    if (!hoveredRef.current) {
      hoveredRef.current = true;
      targetRef.current.hover = 1;
    }
    updatePointer(e);
    ensureLoop();
  };

  const handlePointerLeave = () => {
    hoveredRef.current = false;
    targetRef.current.nx = 0;
    targetRef.current.ny = 0;
    targetRef.current.hover = 0;
    ensureLoop();
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={defaultViewport}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      style={{ perspective: '1200px' }}
    >
      <article
        ref={cardRef}
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="group relative rounded-2xl bg-[#121D36] border border-[#F5F5F0]/[0.11] hover:border-[#8B5CF6]/45 transition-colors duration-300 overflow-hidden will-change-transform"
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* Subtle cursor-following purple light */}
        <div
          ref={spotlightRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 opacity-0 will-change-[opacity]"
        />

        <div className="relative z-20 grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Visual Showcase */}
          <div className="lg:col-span-7 relative bg-[#0B1221] overflow-hidden min-h-[260px]">
            <img
              ref={imgRef}
              src={project.image}
              alt={project.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center will-change-transform transition-transform duration-300 ease-out"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B1221]/70 via-transparent to-transparent pointer-events-none" />
          </div>

          {/* Details Column */}
          <div className="lg:col-span-5 p-7 sm:p-9 flex flex-col justify-between">
            <div className="transition-transform duration-300 ease-out group-hover:-translate-y-0.5">
              {/* Quiet unboxed metadata */}
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#9AA6BD] mb-3">
                <span className="font-mono tabular-nums text-[#A78BFA]">{project.number}</span>
                <span aria-hidden="true">·</span>
                <span>{project.category}</span>
                <span aria-hidden="true">·</span>
                <span>{readingTimeDisplay}</span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-display font-medium text-[#F5F5F0] tracking-tight group-hover:text-white transition-colors">
                {project.title}
              </h3>
              <p className="text-sm text-[#B4A0FB] mt-1">
                {project.subtitle}
              </p>

              <p className="mt-4 text-sm text-[#CDD4E2] leading-relaxed">
                {project.description}
              </p>

              <ul className="mt-5 pt-5 border-t border-[#F5F5F0]/[0.1] space-y-2 text-sm text-[#A8B3C8]">
                {project.features.map((feature, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="w-1 h-1 rounded-full bg-[#8B5CF6] mt-2 shrink-0" aria-hidden="true" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <p className="mt-5 pt-4 border-t border-[#F5F5F0]/[0.1] text-xs font-mono text-[#A8B3C8] leading-relaxed">
                {project.technologies.join(' · ')}
              </p>
            </div>

            {/* Actions */}
            <div className="mt-7 flex flex-wrap items-center gap-2.5">
              {hasLiveUrl && (
                <Magnetic strength={0.2}>
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#8B5CF6] hover:bg-[#7C3AED] active:scale-[0.97] text-[#F5F5F0] rounded-lg text-xs font-semibold transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A78BFA]"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Launch</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </Magnetic>
              )}

              {hasLiveUrl && (
                <button
                  onClick={() => onOpenPreview(project)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-transparent hover:bg-[#F5F5F0]/[0.07] active:scale-[0.97] text-[#F5F5F0] border border-[#F5F5F0]/20 hover:border-[#8B5CF6]/50 text-xs font-medium transition-all cursor-pointer whitespace-nowrap"
                >
                  <Monitor className="w-3.5 h-3.5 text-[#A78BFA]" />
                  <span>Preview</span>
                </button>
              )}

              {project.githubUrl && (
                <Magnetic strength={0.2}>
                  <a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-2 rounded-lg active:scale-[0.97] transition-all whitespace-nowrap ${
                      hasLiveUrl
                        ? 'p-2.5 bg-transparent hover:bg-[#F5F5F0]/[0.07] text-[#CDD4E2] hover:text-[#F5F5F0] border border-[#F5F5F0]/15'
                        : 'px-4 py-2.5 bg-[#8B5CF6] hover:bg-[#7C3AED] text-[#F5F5F0] text-xs font-semibold'
                    }`}
                    aria-label="GitHub Repository"
                    title="View Source on GitHub"
                  >
                    <Github className="w-4 h-4" />
                    {!hasLiveUrl && <span>View on GitHub</span>}
                  </a>
                </Magnetic>
              )}
            </div>
          </div>
        </div>
      </article>
    </motion.div>
  );
};

export const Projects: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [showLiveEmbed, setShowLiveEmbed] = useState<boolean>(false);
  const [previewProject, setPreviewProject] = useState<Project>(FEATURED_PROJECT);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [previewOrientation, setPreviewOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [iframeKey, setIframeKey] = useState<number>(1);

  const categories = [
    { id: 'All', label: 'All', icon: Layers },
    { id: 'HTML', label: 'HTML', icon: Code2 },
    { id: 'CSS', label: 'CSS', icon: Sparkles },
    { id: 'JavaScript', label: 'JavaScript', icon: Code2 },
    { id: 'C', label: 'C', icon: Terminal },
    { id: 'AI', label: 'AI', icon: Sparkles },
    { id: 'Web Development', label: 'Web Dev', icon: Monitor },
    { id: 'Algorithms', label: 'Algorithms', icon: Cpu },
  ];

  const matchesCategory = (project: Project, catId: string) => {
    if (catId === 'All') return true;
    const lower = catId.toLowerCase();
    if (project.category.toLowerCase() === lower) return true;
    if (project.tags && project.tags.some((t) => t.toLowerCase() === lower)) return true;
    if (project.technologies.some((tech) => tech.toLowerCase().includes(lower))) return true;
    return false;
  };

  const filteredProjects = PROJECTS_GALLERY.filter((p) => matchesCategory(p, activeCategory));

  const getCategoryCount = (catId: string) =>
    PROJECTS_GALLERY.filter((p) => matchesCategory(p, catId)).length;

  const handleOpenPreview = (project: Project) => {
    if (!project.liveUrl || project.liveUrl === '#') return;
    setPreviewProject(project);
    setShowLiveEmbed(true);
  };

  return (
    <section
      id="projects"
      className="py-24 md:py-28 relative bg-[#0F182D] border-y border-[#F5F5F0]/[0.08] scroll-mt-10"
    >
      <div id="websites" className="absolute -top-10" />

      <div className="max-w-6xl mx-auto px-6 md:px-10">
        {/* Section Header */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={defaultViewport}
          variants={fadeInSlideUp}
          className="max-w-2xl mb-12"
        >
          <p className="text-sm font-medium text-[#B4A0FB] mb-2">
            Selected work
          </p>
          <h2 className="text-3xl sm:text-4xl font-display font-medium tracking-tight text-[#F5F5F0]">
            Projects
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#A8B3C8]">
            A featured build I keep refining as I learn more about front-end engineering and interactive browser apps.
          </p>
        </motion.div>

        {/* Category Filter Controls (hidden when only one project is displayed) */}
        {PROJECTS_GALLERY.length > 1 && (
          <div className="mb-10 flex flex-wrap items-center gap-1.5">
            {categories.map((cat) => {
              const Icon = cat.icon;
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#8B5CF6] text-[#F5F5F0]'
                      : 'bg-[#121D36] text-[#A8B3C8] hover:text-[#F5F5F0] border border-[#F5F5F0]/[0.1]'
                  }`}
                  aria-pressed={isActive}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{cat.label}</span>
                  <span className="font-mono text-[11px] opacity-85">{getCategoryCount(cat.id)}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Project Card(s) */}
        <div className="space-y-10">
          <AnimatePresence mode="popLayout">
            {filteredProjects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onOpenPreview={handleOpenPreview}
              />
            ))}
          </AnimatePresence>
        </div>

        {/* Multi-device Live Preview Modal */}
        <AnimatePresence>
          {showLiveEmbed && previewProject.liveUrl && (
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="preview-title"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-black/88 backdrop-blur-md"
              onClick={() => setShowLiveEmbed(false)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.2 }}
                className="relative w-full max-w-6xl h-[92vh] bg-[#0B1221] border border-[#F5F5F0]/15 rounded-2xl overflow-hidden shadow-2xl flex flex-col"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 sm:px-5 bg-[#080E1A] border-b border-[#F5F5F0]/[0.1] shrink-0">
                  <div className="flex items-center gap-2.5">
                    <Gamepad2 className="w-4 h-4 text-[#B4A0FB]" />
                    <div>
                      <h4 id="preview-title" className="text-xs sm:text-sm font-medium text-[#F5F5F0]">
                        {previewProject.title}
                      </h4>
                      <span className="text-[11px] text-[#9AA6BD] font-mono">
                        {previewProject.liveUrl}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 p-1 rounded-lg bg-[#121D36] border border-[#F5F5F0]/[0.1]">
                    {[
                      { id: 'desktop' as const, label: 'Desktop', icon: Laptop },
                      { id: 'tablet' as const, label: 'Tablet', icon: Tablet },
                      { id: 'mobile' as const, label: 'Mobile', icon: Smartphone },
                    ].map((d) => {
                      const Icon = d.icon;
                      return (
                        <button
                          key={d.id}
                          onClick={() => setPreviewDevice(d.id)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                            previewDevice === d.id
                              ? 'bg-[#8B5CF6] text-[#F5F5F0]'
                              : 'text-[#A8B3C8] hover:text-[#F5F5F0]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">{d.label}</span>
                        </button>
                      );
                    })}

                    {previewDevice !== 'desktop' && (
                      <button
                        onClick={() =>
                          setPreviewOrientation((prev) => (prev === 'portrait' ? 'landscape' : 'portrait'))
                        }
                        className="p-1.5 rounded-md text-[#A8B3C8] hover:text-[#F5F5F0] cursor-pointer"
                        title={`Rotate (${previewOrientation})`}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setIframeKey((k) => k + 1)}
                      className="p-2 rounded-lg bg-[#121D36] hover:bg-[#172554] text-[#CDD4E2] border border-[#F5F5F0]/15 cursor-pointer"
                      title="Reload preview"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>

                    <a
                      href={previewProject.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#8B5CF6] hover:bg-[#7C3AED] text-[#F5F5F0] rounded-lg text-xs font-medium"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Open tab</span>
                    </a>

                    <button
                      onClick={() => setShowLiveEmbed(false)}
                      className="p-2 rounded-lg bg-[#121D36] hover:bg-[#172554] text-[#CDD4E2] border border-[#F5F5F0]/15 cursor-pointer"
                      aria-label="Close preview"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex-1 w-full bg-[#060B14] flex items-center justify-center p-3 sm:p-6 overflow-hidden">
                  {previewDevice === 'desktop' && (
                    <div className="w-full h-full flex flex-col rounded-xl bg-[#0F182D] border border-[#F5F5F0]/12 overflow-hidden">
                      <div className="h-8 bg-[#121D36] border-b border-[#F5F5F0]/[0.1] px-3 flex items-center justify-between text-[11px] text-[#9AA6BD] shrink-0">
                        <span className="flex items-center gap-1.5 truncate">
                          <Lock className="w-3 h-3 text-[#B4A0FB]" />
                          <span className="truncate font-mono">{previewProject.liveUrl}</span>
                        </span>
                        <span className="font-mono hidden sm:inline">1280 × 800</span>
                      </div>
                      <iframe
                        key={`desktop-${iframeKey}`}
                        src={previewProject.liveUrl}
                        title="Desktop Preview"
                        className="flex-1 w-full border-0 bg-black"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                      />
                    </div>
                  )}

                  {previewDevice === 'tablet' && (
                    <div
                      className={`bg-[#0B1221] border-[10px] border-[#1B2642] rounded-[28px] flex flex-col overflow-hidden ${
                        previewOrientation === 'portrait'
                          ? 'w-[740px] max-w-full h-[95%]'
                          : 'w-[900px] max-w-full h-[76%]'
                      }`}
                    >
                      <iframe
                        key={`tablet-${iframeKey}-${previewOrientation}`}
                        src={previewProject.liveUrl}
                        title="Tablet Preview"
                        className="flex-1 w-full border-0 bg-black"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                      />
                    </div>
                  )}

                  {previewDevice === 'mobile' && (
                    <div
                      className={`bg-[#0B1221] border-[10px] border-[#1B2642] rounded-[36px] flex flex-col overflow-hidden ${
                        previewOrientation === 'portrait'
                          ? 'w-[375px] max-w-[95%] h-[96%]'
                          : 'w-[740px] max-w-[95%] h-[380px]'
                      }`}
                    >
                      <iframe
                        key={`mobile-${iframeKey}-${previewOrientation}`}
                        src={previewProject.liveUrl}
                        title="Mobile Preview"
                        className="flex-1 w-full border-0 bg-black"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                      />
                    </div>
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
};
