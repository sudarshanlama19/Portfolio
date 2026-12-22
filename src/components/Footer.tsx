import React from 'react';
import { ArrowUp, Github, Linkedin, Instagram, Mail, Lock } from 'lucide-react';
import { PERSONAL_INFO } from '../data/portfolioData.ts';
import { useOwner } from '../context/OwnerContext.tsx';

interface FooterProps {
  onReplayIntro?: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onReplayIntro }) => {
  const { isOwner, openAuthModal, openDashboard } = useOwner();
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="py-14 bg-[#080E1A] border-t border-[#F5F5F0]/[0.08] text-[#9BA5BA]">
      <div className="max-w-6xl mx-auto px-6 md:px-10">
        <div className="flex flex-col md:flex-row items-center justify-between gap-8 pb-10 border-b border-[#F5F5F0]/[0.08]">
          <div className="text-center md:text-left">
            <a
              href="#home"
              className="text-2xl font-display font-medium tracking-tight text-[#F5F5F0] hover:text-[#A78BFA] transition-colors inline-block mb-1"
            >
              Sudarshan Lama
            </a>
            <p className="text-sm text-[#9AA6BD]">
              BIT Student · Budhanilkantha, Kathmandu
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href={PERSONAL_INFO.socials.github}
              target="_blank"
              rel="noopener noreferrer"
              className="footer-social-btn"
              aria-label="GitHub Profile"
              title="GitHub: sudarshanlama19"
            >
              <Github className="w-4 h-4" />
            </a>
            <a
              href={PERSONAL_INFO.socials.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="footer-social-btn"
              aria-label="LinkedIn Profile"
              title="LinkedIn: Sudarshan Lama"
            >
              <Linkedin className="w-4 h-4" />
            </a>
            <a
              href={PERSONAL_INFO.socials.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="footer-social-btn"
              aria-label="Instagram Profile"
              title="Instagram: _lama_sudarshan"
            >
              <Instagram className="w-4 h-4" />
            </a>
            <a
              href="https://wa.me/9779744690125"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-social-btn"
              aria-label="WhatsApp (+977 9744690125)"
              title="WhatsApp: +977 9744690125"
            >
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2zm.01 1.67c4.54 0 8.24 3.7 8.24 8.24 0 2.2-.86 4.28-2.42 5.83a8.188 8.188 0 0 1-5.82 2.41c-1.45 0-2.88-.39-4.13-1.12l-.3-.18-3.07.81.82-2.99-.19-.31a8.217 8.217 0 0 1-1.26-4.45c0-4.54 3.7-8.24 8.24-8.24zm-4.71 4.31c-.19 0-.41.01-.58.19-.18.18-.7.68-.7 1.66s.72 1.93.82 2.06c.1.14 1.4 2.14 3.39 3 1.99.87 1.99.58 2.35.54.36-.03 1.17-.48 1.33-.94.17-.46.17-.86.12-.94-.05-.08-.18-.13-.37-.22s-1.17-.58-1.35-.64c-.18-.07-.31-.1-.44.1-.13.19-.51.64-.63.78-.11.13-.23.15-.42.06s-.8-.3-1.53-.94c-.57-.51-.95-1.13-1.06-1.32-.11-.19-.01-.3.08-.39.09-.08.19-.22.29-.33.09-.11.13-.19.19-.31.06-.13.03-.24-.02-.33-.04-.1-.44-1.07-.61-1.46-.16-.39-.33-.33-.48-.34-.12-.01-.27-.01-.42-.01z" />
              </svg>
            </a>
            <a
              href={`mailto:${PERSONAL_INFO.email}`}
              className="footer-social-btn"
              aria-label="Email Sudarshan"
              title={`Email: ${PERSONAL_INFO.email}`}
            >
              <Mail className="w-4 h-4" />
            </a>
          </div>

          <button
            onClick={scrollToTop}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#121D36] hover:bg-[#172554] text-[#F5F5F0] border border-[#F5F5F0]/12 hover:border-[#8B5CF6]/50 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            aria-label="Scroll back to top"
          >
            <span>Back to top</span>
            <ArrowUp className="w-3.5 h-3.5 text-[#A78BFA]" />
          </button>
        </div>

        <div className="pt-7 flex flex-col sm:flex-row items-center justify-between text-xs text-[#9AA6BD] gap-3">
          <p>© {new Date().getFullYear()} Sudarshan Lama</p>
          <div className="flex items-center gap-5">
            {onReplayIntro && (
              <button
                onClick={onReplayIntro}
                className="text-[#A8B3C8] hover:text-[#F5F5F0] transition-colors cursor-pointer"
              >
                Replay intro
              </button>
            )}
            <button
              onClick={isOwner ? openDashboard : openAuthModal}
              className="inline-flex items-center gap-1 text-[#9AA6BD] hover:text-[#F5F5F0] transition-colors cursor-pointer"
              aria-label={isOwner ? 'Open owner dashboard' : 'Owner sign in'}
            >
              <Lock className="w-3 h-3" />
              <span>{isOwner ? 'Dashboard' : 'Owner'}</span>
            </button>
            <span>Kathmandu, Nepal</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
