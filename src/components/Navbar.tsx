import React, { useState, useEffect } from 'react';
import {
  Menu,
  X,
  ArrowUpRight,
  Github,
  Linkedin,
  Instagram,
  Mail,
  FileText,
  ChevronRight,
} from 'lucide-react';
import { PERSONAL_INFO } from '../data/portfolioData.ts';
import { Magnetic } from './Magnetic.tsx';

interface NavbarProps {
  onOpenResume?: () => void;
  onReplayIntro?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenResume,
  onReplayIntro,
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');

  const navLinks = [
    { label: 'About', href: '#about', id: 'about' },
    { label: 'Education', href: '#education', id: 'education' },
    { label: 'Certificates', href: '#certificates', id: 'certificates' },
    { label: 'Skills', href: '#skills', id: 'skills' },
    { label: 'Projects', href: '#projects', id: 'projects' },
  ];

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 28);

      const sections = ['home', 'about', 'education', 'certificates', 'skills', 'projects', 'journey', 'contact'];
      const scrollPosition = window.scrollY + 180;

      for (const sectionId of sections) {
        const el = document.getElementById(sectionId);
        if (el) {
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollPosition >= top && scrollPosition < top + height) {
            setActiveSection(sectionId);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleNavLinkClick = () => {
    setMobileMenuOpen(false);
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-colors duration-200 ${
          isScrolled
            ? 'py-3.5 bg-[#0B1221]/92 backdrop-blur-md border-b border-[#F5F5F0]/[0.08]'
            : 'py-5 bg-transparent border-b border-transparent'
        }`}
      >
        <div className="max-w-6xl mx-auto px-6 md:px-10 flex items-center justify-between gap-8">
          {/* Zone 1: Clean single-line wordmark */}
          <a
            href="#home"
            onClick={handleNavLinkClick}
            className="text-lg font-display font-medium tracking-tight text-[#F5F5F0] hover:text-[#A78BFA] transition-colors whitespace-nowrap shrink-0"
          >
            Sudarshan Lama
          </a>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#CDD4E2]" aria-label="Primary">
            {navLinks.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <a
                  key={link.id}
                  href={link.href}
                  className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                    isActive ? 'text-[#F5F5F0]' : 'text-[#A8B3C8] hover:text-[#F5F5F0]'
                  }`}
                >
                  {link.label}
                  <span
                    className={`absolute bottom-0 left-0 right-0 h-[1.5px] bg-[#8B5CF6] transition-opacity duration-200 ${
                      isActive ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Primary action + mobile toggle */}
          <div className="flex items-center gap-3 shrink-0">
            <Magnetic strength={0.18}>
              <a
                href="#contact"
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#F5F5F0] bg-[#8B5CF6] hover:bg-[#7C3AED] active:scale-[0.97] rounded-lg transition-all whitespace-nowrap shrink-0"
              >
                <span>Connect</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </Magnetic>

            <button
              id="mobile-nav-toggle"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg text-[#C5CCDC] hover:text-[#F5F5F0] border border-[#F5F5F0]/10 hover:border-[#F5F5F0]/25 transition-colors cursor-pointer shrink-0"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-black/75 backdrop-blur-sm transition-opacity duration-200 lg:hidden ${
          mobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setMobileMenuOpen(false)}
        aria-hidden="true"
      />

      {/* Mobile Slide-in Drawer */}
      <aside
        id="mobile-nav-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Mobile Navigation Menu"
        className={`fixed top-0 right-0 bottom-0 z-50 w-full max-w-[300px] bg-[#0F182D] border-l border-[#F5F5F0]/10 shadow-2xl flex flex-col justify-between p-6 transition-transform duration-250 ease-out lg:hidden overflow-y-auto ${
          mobileMenuOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div>
          <div className="flex items-center justify-between pb-5 border-b border-[#F5F5F0]/10">
            <span className="text-base font-display font-medium text-[#F5F5F0]">
              Sudarshan Lama
            </span>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="p-1.5 rounded-lg text-[#9BA5BA] hover:text-[#F5F5F0] hover:bg-[#F5F5F0]/5 transition-colors cursor-pointer"
              aria-label="Close navigation menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex flex-col pt-4" id="mobile-navigation">
            {[
              { label: 'Digital ID', href: '#home', id: 'home' },
              ...navLinks,
              { label: 'Journey', href: '#journey', id: 'journey' },
              { label: 'Contact', href: '#contact', id: 'contact' },
            ].map((link) => {
              const isActive = activeSection === link.id;
              return (
                <a
                  key={link.id}
                  href={link.href}
                  onClick={handleNavLinkClick}
                  className={`flex items-center justify-between py-3 px-2 border-b border-[#F5F5F0]/[0.06] text-sm font-medium transition-colors ${
                    isActive
                      ? 'text-[#A78BFA]'
                      : 'text-[#C5CCDC] hover:text-[#F5F5F0]'
                  }`}
                >
                  <span>{link.label}</span>
                  <ChevronRight className={`w-4 h-4 ${isActive ? 'text-[#A78BFA]' : 'text-[#9AA6BD]'}`} />
                </a>
              );
            })}
          </nav>
        </div>

        <div className="pt-5 space-y-3">
          {onOpenResume && (
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenResume();
              }}
              className="w-full py-2.5 px-4 bg-[#172554] hover:bg-[#1E2E5C] text-[#F5F5F0] border border-[#F5F5F0]/15 rounded-lg font-medium text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <FileText className="w-3.5 h-3.5 text-[#B4A0FB]" />
              <span>View Résumé (PDF)</span>
            </button>
          )}

          {onReplayIntro && (
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onReplayIntro();
              }}
              className="w-full py-2 text-xs text-[#9AA6BD] hover:text-[#F5F5F0] transition-colors cursor-pointer"
            >
              Replay intro
            </button>
          )}

          <div className="flex items-center justify-center gap-2.5 pt-2">
            <a
              href={PERSONAL_INFO.socials.github}
              target="_blank"
              rel="noopener noreferrer"
              className="footer-social-btn"
              aria-label="GitHub"
            >
              <Github className="w-4 h-4" />
            </a>
            <a
              href={PERSONAL_INFO.socials.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="footer-social-btn"
              aria-label="LinkedIn"
            >
              <Linkedin className="w-4 h-4" />
            </a>
            <a
              href={PERSONAL_INFO.socials.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="footer-social-btn"
              aria-label="Instagram"
            >
              <Instagram className="w-4 h-4" />
            </a>
            <a
              href={`mailto:${PERSONAL_INFO.email}`}
              className="footer-social-btn"
              aria-label="Email"
            >
              <Mail className="w-4 h-4" />
            </a>
          </div>
        </div>
      </aside>
    </>
  );
};
