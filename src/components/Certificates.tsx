import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Award, X, Calendar, Building2 } from 'lucide-react';
import { CERTIFICATES_DATA } from '../data/portfolioData.ts';
import type { CertificateItem } from '../types.ts';

export const Certificates: React.FC = () => {
  const [selectedCert, setSelectedCert] = useState<CertificateItem | null>(null);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedCert(null);
    };
    if (selectedCert) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', onKeyDown);
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedCert]);

  return (
    <section id="certificates" className="py-24 md:py-28 relative scroll-mt-10">
      <div className="max-w-6xl mx-auto px-6 md:px-10">
        <motion.div
          initial={prefersReduced ? undefined : { opacity: 0, y: 20 }}
          whileInView={prefersReduced ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 'some' }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-2xl mb-12"
        >
          <p className="text-sm font-medium text-[#B4A0FB] mb-2">
            Verified training
          </p>
          <h2 className="text-3xl sm:text-4xl font-display font-medium tracking-tight text-[#F5F5F0]">
            Certificates
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#A8B3C8]">
            Short courses and training completed alongside my regular academic work.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {CERTIFICATES_DATA.map((cert, index) => (
            <motion.button
              key={cert.id}
              type="button"
              onClick={() => setSelectedCert(cert)}
              initial={prefersReduced ? undefined : { opacity: 0, y: 20 }}
              whileInView={prefersReduced ? undefined : { opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 'some' }}
              transition={{ duration: 0.5, delay: index * 0.05, ease: [0.22, 1, 0.36, 1] }}
              className="group text-left rounded-2xl bg-[#121D36] border border-[#F5F5F0]/[0.11] hover:border-[#8B5CF6]/55 overflow-hidden transition-all duration-200 hover:-translate-y-1 cursor-pointer focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
            >
              {/* Tasteful editorial certificate folio plate (no garbled mockup text) */}
              <div className="relative aspect-[16/9] bg-[#172554] p-7 sm:p-8 flex flex-col justify-between border-b border-[#F5F5F0]/[0.1]">
                <div
                  aria-hidden="true"
                  className="absolute inset-4 rounded-xl border border-[#F5F5F0]/[0.14] pointer-events-none"
                />

                <div className="relative flex items-center justify-between text-xs text-[#CDD4E2]">
                  <span className="font-mono tracking-wider text-[#B4A0FB]">
                    Certificate of Completion
                  </span>
                  <Award className="w-4 h-4 text-[#B4A0FB]" />
                </div>

                <div className="relative">
                  <p className="font-display text-xl sm:text-2xl text-[#F5F5F0] leading-snug tracking-tight">
                    {cert.title}
                  </p>
                  <p className="mt-1.5 text-xs text-[#A8B3C8]">
                    Awarded to Sudarshan Lama
                  </p>
                </div>

                <div className="relative flex items-center justify-between text-[11px] font-mono text-[#A8B3C8] tabular-nums">
                  <span>{cert.issuer}</span>
                  <span>{cert.date}</span>
                </div>
              </div>

              {/* Clean unboxed details */}
              <div className="p-6 sm:p-7">
                <div className="flex items-center gap-2 text-xs text-[#9AA6BD] mb-2">
                  <span>{cert.issuer}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{cert.date}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#B4A0FB]">{cert.status}</span>
                </div>

                <h3 className="text-lg font-display font-medium text-[#F5F5F0] group-hover:text-[#C4B5FD] transition-colors">
                  {cert.title}
                </h3>

                <p className="mt-2.5 text-sm text-[#A8B3C8] leading-relaxed">
                  {cert.summary}
                </p>

                <span className="inline-block mt-4 text-xs font-medium text-[#B4A0FB] group-hover:underline underline-offset-4">
                  View details
                </span>
              </div>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Certificate Detail Modal */}
      <AnimatePresence>
        {selectedCert && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cert-modal-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setSelectedCert(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-xl rounded-2xl bg-[#121D36] border border-[#F5F5F0]/12 p-7 sm:p-8 text-[#F5F5F0] shadow-2xl"
            >
              <button
                onClick={() => setSelectedCert(null)}
                aria-label="Close certificate details"
                className="absolute top-5 right-5 p-2 rounded-lg text-[#9BA5BA] hover:text-[#F5F5F0] hover:bg-[#F5F5F0]/5 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <p className="font-mono text-xs text-[#A78BFA] mb-2">
                Certificate of Completion
              </p>
              <h3 id="cert-modal-title" className="text-2xl font-display font-medium text-[#F5F5F0] pr-8">
                {selectedCert.title}
              </h3>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-4 pb-5 border-b border-[#F5F5F0]/[0.1] text-xs text-[#A8B3C8]">
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-[#B4A0FB]" />
                  {selectedCert.issuer}
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                  <Calendar className="w-3.5 h-3.5 text-[#B4A0FB]" />
                  {selectedCert.date}
                </span>
              </div>

              <p className="mt-5 text-sm text-[#CDD4E2] leading-relaxed">
                {selectedCert.summary}
              </p>

              <div className="mt-5">
                <p className="text-xs font-medium text-[#9AA6BD] mb-2.5">
                  Areas covered
                </p>
                <ul className="space-y-2 text-sm text-[#CDD4E2]">
                  {selectedCert.topics.map((topic, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="w-1 h-1 rounded-full bg-[#8B5CF6] mt-2 shrink-0" aria-hidden="true" />
                      <span>{topic}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7 flex justify-end">
                <button
                  onClick={() => setSelectedCert(null)}
                  className="px-4 py-2 rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] text-xs font-semibold text-[#F5F5F0] transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
