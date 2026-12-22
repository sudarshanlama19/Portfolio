import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Compass,
  Github,
  Linkedin,
  Instagram,
  Mail,
  Send,
  FileText,
  MapPin,
  GraduationCap,
  Download,
} from 'lucide-react';
import { PERSONAL_INFO } from '../data/portfolioData.ts';
import { staggerContainer, fadeInSlideUp } from './MotionWrappers.tsx';
import { InteractivePortrait3D } from './InteractivePortrait3D.tsx';
import { HeroParticles } from './HeroParticles.tsx';
import { Magnetic } from './Magnetic.tsx';
import { SITE_URL } from '../config/siteConfig.ts';

interface HeroProps {
  profilePhoto: string;
  onOpenResume?: () => void;
  onOpenIdCard?: () => void;
}

export const Hero: React.FC<HeroProps> = ({
  profilePhoto,
  onOpenResume,
}) => {
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });

  const roles = [
    'BIT Student',
    'Aspiring Web Developer',
    'AI Enthusiast',
    'C Programming Learner',
  ];
  const [roleIndex, setRoleIndex] = useState<number>(0);
  const [displayText, setDisplayText] = useState<string>('');
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const developerId = 'SL-2026-BIT-NP';
  const portfolioUrl = SITE_URL;

  useEffect(() => {
    const currentRole = roles[roleIndex];
    let timer: ReturnType<typeof setTimeout>;

    if (!isDeleting) {
      if (displayText.length < currentRole.length) {
        timer = setTimeout(() => {
          setDisplayText(currentRole.slice(0, displayText.length + 1));
        }, 80);
      } else {
        timer = setTimeout(() => {
          setIsDeleting(true);
        }, 1900);
      }
    } else {
      if (displayText.length > 0) {
        timer = setTimeout(() => {
          setDisplayText(currentRole.slice(0, displayText.length - 1));
        }, 38);
      } else {
        setIsDeleting(false);
        setRoleIndex((prev) => (prev + 1) % roles.length);
      }
    }

    return () => clearTimeout(timer);
  }, [displayText, isDeleting, roleIndex]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (
      typeof window !== 'undefined' &&
      (!window.matchMedia('(hover: hover) and (pointer: fine)').matches ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    ) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rotateX: -y * 5, rotateY: x * 5 });
  };

  const handleMouseLeave = () => {
    setTilt({ rotateX: 0, rotateY: 0 });
  };

  const downloadVCard = () => {
    const vCardData = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      'FN:Sudarshan Lama',
      'N:Lama;Sudarshan;;;',
      'TITLE:BIT Student & Aspiring Web Developer',
      'ORG:Southwestern School of Management and Technology',
      'EMAIL;TYPE=INTERNET,WORK:' + PERSONAL_INFO.email,
      'TEL;TYPE=CELL,VOICE,WHATSAPP:+9779744690125',
      'URL:' + portfolioUrl,
      'NOTE:Bachelor in Information Technology (BIT) Semester 1 · Purbanchal University',
      'ADR;TYPE=HOME,WORK:;;Budhanilkantha;Kathmandu;Bagmati Province;44600;Nepal',
      'END:VCARD',
    ].join('\r\n');

    const blob = new Blob([vCardData], { type: 'text/vcard;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Sudarshan_Lama_Developer_ID.vcf');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="home"
      className="relative min-h-[92vh] flex flex-col items-center justify-center pt-24 sm:pt-28 pb-16 overflow-hidden"
    >
      {/* Subtle Atmosphere */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <img
          src={PERSONAL_INFO.heroImage}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-[0.06]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B1221]/80 via-[#0B1221]/92 to-[#0B1221]" />
        <HeroParticles />
      </div>

      <motion.div
        className="relative z-10 max-w-4xl mx-auto px-5 sm:px-6 w-full flex flex-col items-center"
        initial="hidden"
        animate="visible"
        variants={staggerContainer}
      >
        {/* Subtle quiet lead line */}
        <motion.p
          variants={fadeInSlideUp}
          className="text-xs sm:text-sm text-[#A8B3C8] mb-5 text-center"
        >
          Digital identity · Budhanilkantha, Kathmandu
        </motion.p>

        {/* Digital Identity Card Centerpiece */}
        <motion.div
          className="w-full max-w-3xl"
          style={{ perspective: '1200px' }}
          variants={fadeInSlideUp}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        >
          <motion.div
            animate={{
              rotateX: tilt.rotateX,
              rotateY: tilt.rotateY,
            }}
            transition={{
              rotateX: { type: 'spring', damping: 24, stiffness: 220 },
              rotateY: { type: 'spring', damping: 24, stiffness: 220 },
            }}
            style={{ transformStyle: 'preserve-3d' }}
            className="relative w-full rounded-2xl bg-[#121D36] border border-[#F5F5F0]/12 shadow-2xl shadow-black/40 p-6 sm:p-8 md:p-10 text-left"
          >
            {/* Minimal card slot */}
            <div className="w-16 h-1.5 rounded-full bg-[#0B1221] border border-[#F5F5F0]/10 mx-auto mb-7" aria-hidden="true" />

            {/* Card header */}
            <div className="flex flex-wrap items-center justify-between pb-5 mb-7 border-b border-[#F5F5F0]/[0.08] gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#172554] border border-[#F5F5F0]/12 flex items-center justify-center text-[#F5F5F0] font-display font-medium text-sm">
                  SL
                </div>
                <div>
                  <span className="text-[11px] text-[#9AA6BD] block leading-tight">
                    Nepal
                  </span>
                  <span className="text-sm font-medium text-[#F5F5F0] leading-tight">
                    Developer Identity Card
                  </span>
                </div>
              </div>

              <span className="font-mono text-xs text-[#A8B3C8] tabular-nums">
                {developerId}
              </span>
            </div>

            {/* Main Content Grid: Portrait + Identity | Address */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-7 items-center mb-7">
              {/* Profile Photo (with Interactive 3D Hover) & Primary Identification */}
              <div className="md:col-span-7 flex items-center gap-5 sm:gap-6">
                <InteractivePortrait3D
                  src={profilePhoto}
                  alt={PERSONAL_INFO.name}
                />

                <div className="flex-1 min-w-0">
                  <h1 className="text-2xl sm:text-3xl font-display font-medium text-[#F5F5F0] tracking-tight leading-tight">
                    Sudarshan Lama
                  </h1>
                  <p className="text-sm text-[#C5CCDC] mt-1">
                    {displayText || 'BIT Student'}
                    <span className="inline-block w-[1.5px] h-3.5 bg-[#8B5CF6] ml-0.5 align-middle animate-cursor-blink" aria-hidden="true" />
                  </p>

                  <div className="mt-3 flex items-center gap-1.5 text-xs text-[#A8B3C8]">
                    <GraduationCap className="w-3.5 h-3.5 text-[#B4A0FB] shrink-0" />
                    <span className="truncate">Southwestern School of Mgmt &amp; Tech</span>
                  </div>
                </div>
              </div>

              {/* Right Column: Residential Address (no QR code, no copy link) */}
              <div className="md:col-span-5 md:pl-6 md:border-l border-[#F5F5F0]/[0.11] space-y-4">
                <div>
                  <span className="text-xs text-[#9AA6BD] block mb-1">
                    Location
                  </span>
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-[#B4A0FB] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm sm:text-base font-medium text-[#F5F5F0] leading-snug">
                        Budhanilkantha, Kathmandu
                      </p>
                      <p className="text-xs text-[#9AA6BD] mt-0.5">
                        Bagmati Province · 44600 · Nepal
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#F5F5F0]/[0.11] text-xs">
                  <div>
                    <span className="text-[#9AA6BD] block">Student ID</span>
                    <span className="font-mono text-[#F5F5F0] tabular-nums">SW-BIT-2026</span>
                  </div>
                  <div>
                    <span className="text-[#9AA6BD] block">University</span>
                    <span className="text-[#F5F5F0] truncate block">Purbanchal Univ.</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Quiet Focus Strip */}
            <div className="py-3.5 border-y border-[#F5F5F0]/[0.11] mb-7 text-xs text-[#A8B3C8] flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span>C Programming</span>
                <span className="text-[#F5F5F0]/30">·</span>
                <span>HTML &amp; CSS</span>
                <span className="text-[#F5F5F0]/30">·</span>
                <span>JavaScript</span>
                <span className="text-[#F5F5F0]/30">·</span>
                <span>React</span>
                <span className="text-[#F5F5F0]/30">·</span>
                <span>AI Tools</span>
              </div>
              <span className="font-mono text-[#B4A0FB] tabular-nums">BIT Semester 1</span>
            </div>

            {/* Bottom Actions & Social Links */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2 justify-center sm:justify-start">
                <a
                  href={PERSONAL_INFO.socials.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-btn"
                  title="GitHub: @sudarshanlama19"
                  aria-label="GitHub Profile"
                >
                  <Github className="w-4 h-4" />
                </a>
                <a
                  href={PERSONAL_INFO.socials.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-btn"
                  title="LinkedIn: Sudarshan Lama"
                  aria-label="LinkedIn Profile"
                >
                  <Linkedin className="w-4 h-4" />
                </a>
                <a
                  href={PERSONAL_INFO.socials.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-btn"
                  title="Instagram: @_lama_sudarshan"
                  aria-label="Instagram Profile"
                >
                  <Instagram className="w-4 h-4" />
                </a>
                <a
                  href="https://wa.me/9779744690125"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-btn"
                  title="WhatsApp: +977 9744690125"
                  aria-label="WhatsApp Connect"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2zm.01 1.67c4.54 0 8.24 3.7 8.24 8.24 0 2.2-.86 4.28-2.42 5.83a8.188 8.188 0 0 1-5.82 2.41c-1.45 0-2.88-.39-4.13-1.12l-.3-.18-3.07.81.82-2.99-.19-.31a8.217 8.217 0 0 1-1.26-4.45c0-4.54 3.7-8.24 8.24-8.24zm-4.71 4.31c-.19 0-.41.01-.58.19-.18.18-.7.68-.7 1.66s.72 1.93.82 2.06c.1.14 1.4 2.14 3.39 3 1.99.87 1.99.58 2.35.54.36-.03 1.17-.48 1.33-.94.17-.46.17-.86.12-.94-.05-.08-.18-.13-.37-.22s-1.17-.58-1.35-.64c-.18-.07-.31-.1-.44.1-.13.19-.51.64-.63.78-.11.13-.23.15-.42.06s-.8-.3-1.53-.94c-.57-.51-.95-1.13-1.06-1.32-.11-.19-.01-.3.08-.39.09-.08.19-.22.29-.33.09-.11.13-.19.19-.31.06-.13.03-.24-.02-.33-.04-.1-.44-1.07-.61-1.46-.16-.39-.33-.33-.48-.34-.12-.01-.27-.01-.42-.01z" />
                  </svg>
                </a>
                <a
                  href={`mailto:${PERSONAL_INFO.email}`}
                  className="footer-social-btn"
                  title={`Email: ${PERSONAL_INFO.email}`}
                  aria-label="Direct Email"
                >
                  <Mail className="w-4 h-4" />
                </a>
              </div>

              <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2">
                <Magnetic strength={0.18}>
                  <button
                    onClick={downloadVCard}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] active:scale-[0.97] text-[#F5F5F0] text-xs font-semibold transition-all cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Save contact</span>
                  </button>
                </Magnetic>

                {onOpenResume && (
                  <Magnetic strength={0.18}>
                    <button
                      onClick={onOpenResume}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-transparent hover:bg-[#F5F5F0]/[0.07] active:scale-[0.97] text-[#F5F5F0] border border-[#F5F5F0]/20 hover:border-[#8B5CF6]/55 text-xs font-medium transition-all cursor-pointer whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#B4A0FB]" />
                      <span>Résumé</span>
                    </button>
                  </Magnetic>
                )}

                <a
                  href="#projects"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-transparent hover:bg-[#F5F5F0]/[0.07] active:scale-[0.97] text-[#CDD4E2] hover:text-[#F5F5F0] border border-[#F5F5F0]/15 text-xs font-medium transition-all whitespace-nowrap"
                >
                  <Compass className="w-3.5 h-3.5 text-[#B4A0FB]" />
                  <span>Projects</span>
                </a>

                <a
                  href="#contact"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-transparent hover:bg-[#F5F5F0]/[0.07] active:scale-[0.97] text-[#CDD4E2] hover:text-[#F5F5F0] border border-[#F5F5F0]/15 text-xs font-medium transition-all whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5 text-[#B4A0FB]" />
                  <span>Connect</span>
                </a>
              </div>
            </div>
          </motion.div>
        </motion.div>

        {/* Quiet 3-column facts row below card */}
        <motion.div
          className="mt-10 grid grid-cols-3 gap-6 max-w-xl w-full text-center"
          variants={fadeInSlideUp}
        >
          <div>
            <span className="text-xs text-[#9AA6BD] block mb-0.5">Program</span>
            <span className="text-sm font-medium text-[#F5F5F0]">BIT Sem 1</span>
          </div>
          <div>
            <span className="text-xs text-[#9AA6BD] block mb-0.5">Grade 10 SEE</span>
            <span className="text-sm font-mono font-medium text-[#F5F5F0] tabular-nums">GPA 3.62</span>
          </div>
          <div>
            <span className="text-xs text-[#9AA6BD] block mb-0.5">Focus</span>
            <span className="text-sm font-medium text-[#F5F5F0]">Web &amp; AI</span>
          </div>
        </motion.div>

        {/* Quiet scroll cue */}
        <motion.a
          variants={fadeInSlideUp}
          href="#about"
          className="mt-10 text-xs text-[#9AA6BD] hover:text-[#F5F5F0] transition-colors inline-flex flex-col items-center gap-2 group"
          aria-label="Scroll down to About"
        >
          <span>Scroll to explore</span>
          <span className="block w-px h-7 bg-gradient-to-b from-[#8B5CF6]/90 to-transparent transition-transform duration-300 group-hover:translate-y-1" aria-hidden="true" />
        </motion.a>
      </motion.div>
    </section>
  );
};
