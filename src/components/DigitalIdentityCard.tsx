import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Github,
  Linkedin,
  Instagram,
  Mail,
  Download,
  ShieldCheck,
  MapPin,
  GraduationCap,
  RotateCw,
} from 'lucide-react';
import { PERSONAL_INFO } from '../data/portfolioData.ts';
import { SITE_URL } from '../config/siteConfig.ts';

interface DigitalIdentityCardProps {
  isOpen: boolean;
  onClose: () => void;
  profilePhoto?: string;
}

export const DigitalIdentityCard: React.FC<DigitalIdentityCardProps> = ({
  isOpen,
  onClose,
  profilePhoto = PERSONAL_INFO.profileImage,
}) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });

  const portfolioUrl = SITE_URL;
  const developerId = 'DEV-ID: SL-2026-BIT-NP';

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
    setTilt({ rotateX: -y * 14, rotateY: x * 14 });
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
      'TITLE:BIT Student & Web Developer',
      'ORG:Southwestern School of Management and Technology',
      'EMAIL;TYPE=INTERNET,WORK:' + PERSONAL_INFO.email,
      'TEL;TYPE=CELL,VOICE,WHATSAPP:+9779744690125',
      'URL:' + portfolioUrl,
      'NOTE:Bachelor in Information Technology (BIT) Semester 1 • C & Full-Stack Developer • AI Enthusiast',
      'ADR;TYPE=HOME,WORK:;;Budhanilkantha;Kathmandu;Bagmati Province;44600;Nepal',
      'END:VCARD'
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

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="id-card-title"
        className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-xl"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="relative w-full max-w-md"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Card Top Action Bar */}
          <div className="flex items-center justify-between mb-3 px-2">
            <span id="id-card-title" className="text-xs font-mono text-[#CDD4E2]">
              Digital Identity Card
            </span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setIsFlipped(!isFlipped)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors cursor-pointer text-xs flex items-center gap-1"
                title="Flip to QR Code / Back"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Flip</span>
              </button>
              <button
                onClick={onClose}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors cursor-pointer"
                aria-label="Close Digital ID Card"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 3D Flippable Identity Badge */}
          <div
            className="perspective-[1400px] w-full"
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
          >
            <motion.div
              animate={{
                rotateX: tilt.rotateX,
                rotateY: tilt.rotateY + (isFlipped ? 180 : 0),
              }}
              transition={{
                rotateX: { type: 'spring', damping: 20, stiffness: 240 },
                rotateY: { type: 'spring', damping: 20, stiffness: 240 },
              }}
              style={{ transformStyle: 'preserve-3d' }}
              className="relative w-full rounded-3xl bg-[#172554] border-2 border-[#8B5CF6]/50 shadow-[0_20px_60px_-15px_rgba(139,92,246,0.4)] overflow-hidden p-6 sm:p-7 select-none"
            >
              {/* Holographic Top Lanyard Punch Slot */}
              <div className="w-16 h-2 rounded-full bg-[#0F172A] border border-white/20 mx-auto mb-5 shadow-inner" />

              {/* FRONT OF ID CARD */}
              <div className={isFlipped ? 'hidden' : 'block'}>
                {/* Header Strip with Verified Chip */}
                <div className="flex items-center justify-between pb-4 mb-5 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-[#8B5CF6] flex items-center justify-center text-white font-black text-xs shadow-md shadow-[#8B5CF6]/40">
                      SL
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-300 font-mono tracking-wider block">REPUBLIC OF NEPAL</span>
                      <span className="text-xs font-bold text-white tracking-wide">DEVELOPER IDENTITY CARD</span>
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-950/90 border border-emerald-500/50 text-emerald-300 text-[10px] font-semibold">
                    <ShieldCheck className="w-3 h-3 text-emerald-400" />
                    <span>VERIFIED</span>
                  </div>
                </div>

                {/* Profile Photo & Primary Details Grid */}
                <div className="flex items-center gap-5 mb-5">
                  <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border-2 border-[#8B5CF6]/60 shadow-xl shrink-0 bg-[#0F172A]">
                    <img
                      src={profilePhoto}
                      alt={PERSONAL_INFO.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-blue-950/80 via-transparent to-transparent pointer-events-none" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-[#A78BFA] block mb-0.5 font-bold">
                      {developerId}
                    </span>
                    <h3 className="text-xl sm:text-2xl font-black font-display text-white uppercase tracking-tight truncate">
                      {PERSONAL_INFO.name}
                    </h3>
                    <p className="text-xs text-purple-200 font-medium mt-0.5 line-clamp-1">
                      BIT Student & Web Developer
                    </p>

                    <div className="mt-2.5 space-y-1 text-[11px] text-slate-200 font-sans">
                      <div className="flex items-center gap-1.5 text-slate-300">
                        <GraduationCap className="w-3.5 h-3.5 text-[#A78BFA] shrink-0" />
                        <span className="truncate">Southwestern School of Mgmt & Tech</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-300">
                        <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                        <span>Budhanilkantha, Kathmandu</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Skills & Badges Ribbon */}
                <div className="p-3 rounded-2xl bg-[#0F172A] border border-white/10 mb-5 text-[11px]">
                  <div className="flex items-center justify-between text-slate-300 mb-1.5 font-mono text-[10px]">
                    <span>CORE SPECIALIZATIONS</span>
                    <span className="text-[#A78BFA] font-bold">BIT SEMESTER 1</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {['C Systems', 'HTML5/CSS3', 'JavaScript', 'React', 'Gemini AI', 'Tailwind'].map((tech) => (
                      <span
                        key={tech}
                        className="px-2 py-0.5 rounded-md bg-[#172554] border border-[#8B5CF6]/40 text-purple-200 text-[10px] font-medium"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Quick Social Connect Strip */}
                <div className="flex items-center justify-between pt-3 border-t border-white/10 text-xs">
                  <div className="flex items-center gap-2">
                    <a
                      href={PERSONAL_INFO.socials.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-xl bg-white/10 hover:bg-[#8B5CF6] text-slate-200 hover:text-white transition-colors"
                      title="GitHub"
                    >
                      <Github className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href={PERSONAL_INFO.socials.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-xl bg-white/10 hover:bg-[#8B5CF6] text-slate-200 hover:text-white transition-colors"
                      title="LinkedIn"
                    >
                      <Linkedin className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href={PERSONAL_INFO.socials.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-xl bg-white/10 hover:bg-[#8B5CF6] text-slate-200 hover:text-white transition-colors"
                      title="Instagram"
                    >
                      <Instagram className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href="https://wa.me/9779744690125"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-xl bg-white/10 hover:bg-emerald-600 text-slate-200 hover:text-white transition-colors"
                      title="WhatsApp"
                    >
                      <Mail className="w-3.5 h-3.5" />
                    </a>
                  </div>

                  <button
                    onClick={() => setIsFlipped(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-semibold shadow-md active:scale-95 cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5 text-rose-300" />
                    <span>Address & Details</span>
                  </button>
                </div>
              </div>

              {/* BACK OF ID CARD (ADDRESS & VERIFICATION DETAILS) */}
              <div
                className={isFlipped ? 'block' : 'hidden'}
                style={{ transform: 'rotateY(180deg)' }}
              >
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#A78BFA]" />
                    <span className="text-xs font-bold text-white uppercase tracking-wider font-display">
                      Residential & Verification Details
                    </span>
                  </div>
                  <button
                    onClick={() => setIsFlipped(false)}
                    className="text-[11px] text-[#A78BFA] hover:text-white underline cursor-pointer"
                  >
                    ← Front
                  </button>
                </div>

                {/* Address Box (Budhanilkantha, Kathmandu) replacing QR Code */}
                <div className="p-5 rounded-2xl bg-[#0F172A] border border-[#8B5CF6]/40 text-white flex flex-col items-center justify-center mb-4 shadow-xl relative overflow-hidden text-center">
                  <div className="w-12 h-12 rounded-2xl bg-[#8B5CF6]/20 border border-[#8B5CF6]/30 flex items-center justify-center text-[#A78BFA] mb-2.5 shadow-inner">
                    <MapPin className="w-6 h-6 text-rose-400" />
                  </div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-[#A78BFA] font-bold mb-1">
                    PRIMARY RESIDENCE & LOCATION
                  </span>
                  <h4 className="text-lg font-black font-display text-white tracking-wide">
                    Budhanilkantha, Kathmandu
                  </h4>
                  <p className="text-xs text-slate-300 mt-1 font-sans">
                    Bagmati Province • Postal Code: 44600 • Nepal
                  </p>
                  <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#172554] border border-[#8B5CF6]/45 text-[#DDD6FE] text-[10px] font-semibold">
                    <ShieldCheck className="w-3 h-3 text-[#A78BFA]" />
                    <span>Verified Developer Base</span>
                  </div>
                </div>

                {/* Identity Verification Details */}
                <div className="space-y-1.5 text-xs text-slate-300 font-mono mb-4 bg-[#0F172A]/70 p-3 rounded-xl border border-white/5">
                  <div className="flex justify-between">
                    <span className="text-[#9AA6BD]">Student ID:</span>
                    <span className="text-[#F5F5F0] font-semibold">SW-BIT-2026</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#9AA6BD]">Email:</span>
                    <span className="text-[#B4A0FB] truncate max-w-[190px]">{PERSONAL_INFO.email}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#9AA6BD]">WhatsApp:</span>
                    <span className="text-emerald-300 font-bold">+977 9744690125</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#9AA6BD]">Address:</span>
                    <span className="text-amber-200 font-semibold">Budhanilkantha, Kathmandu</span>
                  </div>
                </div>

                {/* Action Button: Download vCard (Copy Link Removed) */}
                <button
                  onClick={downloadVCard}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-bold uppercase tracking-wider transition-all shadow-md shadow-[#8B5CF6]/30 active:scale-95 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Digital vCard</span>
                </button>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
