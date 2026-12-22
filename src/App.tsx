/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar.tsx';
import { Hero } from './components/Hero.tsx';
import { About } from './components/About.tsx';
import { Education } from './components/Education.tsx';
import { Certificates } from './components/Certificates.tsx';
import { Skills } from './components/Skills.tsx';
import { Projects } from './components/Projects.tsx';
import { Journey } from './components/Journey.tsx';
import { Contact } from './components/Contact.tsx';
import { Footer } from './components/Footer.tsx';
import { SectionDivider } from './components/SectionDivider.tsx';
import { InteractiveScene3D } from './components/InteractiveScene3D.tsx';
import { ScrollProgress } from './components/ScrollProgress.tsx';
import { OwnerAuthModal } from './components/OwnerAuthModal.tsx';
import { ResumeModal } from './components/ResumeModal.tsx';
import { CustomCursor } from './components/CustomCursor.tsx';
import { AIPortfolioAssistant } from './components/AIPortfolioAssistant.tsx';
import { CinematicIntro } from './components/CinematicIntro.tsx';
import { DigitalIdentityCard } from './components/DigitalIdentityCard.tsx';
import { OwnerProvider } from './context/OwnerContext.tsx';
import { PERSONAL_INFO } from './data/portfolioData.ts';
import { loadSavedProfilePhoto } from './utils/imageStorage.ts';
import { apiUrl } from './utils/api.ts';

function PortfolioApp() {
  const [profilePhoto, setProfilePhoto] = useState<string>(PERSONAL_INFO.profileImage);
  const [isResumeOpen, setIsResumeOpen] = useState(false);
  const [isIdCardOpen, setIsIdCardOpen] = useState(false);
  const [forceShowIntro, setForceShowIntro] = useState(false);

  // Ensure permanent dark mode & load saved custom profile photo
  useEffect(() => {
    document.documentElement.classList.add('dark');
    document.documentElement.removeAttribute('data-theme');
    try {
      localStorage.removeItem('sudarshan_theme');
    } catch {
      // Ignore storage access errors
    }

    (async () => {
      try {
        const saved = await loadSavedProfilePhoto();
        if (saved) {
          setProfilePhoto(saved);
          return;
        }

        const res = await fetch(apiUrl('/api/upload-profile'));
        if (res.ok) {
          const data = await res.json();
          if (data?.image && typeof data.image === 'string') {
            setProfilePhoto(data.image);
          }
        }
      } catch {
        // Static-only hosting or offline backend gracefully uses bundled portrait
      }
    })();
  }, []);

  return (
    <div className="min-h-screen bg-[#0B1221] text-[#F5F5F0] relative selection:bg-[#8B5CF6] selection:text-white">
      <CinematicIntro
        forceShow={forceShowIntro}
        onComplete={() => setForceShowIntro(false)}
      />

      <InteractiveScene3D />
      <CustomCursor />
      <ScrollProgress />

      <Navbar
        onOpenResume={() => setIsResumeOpen(true)}
        onReplayIntro={() => setForceShowIntro(true)}
      />

      <main className="relative z-10">
        <Hero
          profilePhoto={profilePhoto}
          onOpenResume={() => setIsResumeOpen(true)}
          onOpenIdCard={() => setIsIdCardOpen(true)}
        />

        <SectionDivider variant="diamond" />

        <About />

        <Education />

        <Certificates />

        <SectionDivider variant="minimal" />

        <Skills />

        <SectionDivider variant="code" />

        <Projects />

        <SectionDivider variant="glow" />

        <Journey />

        <SectionDivider variant="diamond" />

        <Contact />
      </main>

      <Footer onReplayIntro={() => setForceShowIntro(true)} />

      <AIPortfolioAssistant />

      <ResumeModal
        isOpen={isResumeOpen}
        onClose={() => setIsResumeOpen(false)}
      />

      <DigitalIdentityCard
        isOpen={isIdCardOpen}
        onClose={() => setIsIdCardOpen(false)}
        profilePhoto={profilePhoto}
      />

      <OwnerAuthModal />
    </div>
  );
}

export default function App() {
  return (
    <OwnerProvider>
      <PortfolioApp />
    </OwnerProvider>
  );
}
