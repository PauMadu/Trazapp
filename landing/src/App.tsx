import { LazyMotion, MotionConfig, domAnimation } from 'framer-motion';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { Solutions } from './components/Solutions';
import { Simulator } from './components/Simulator';
import { Comparison } from './components/Comparison';
import { Infrastructure } from './components/Infrastructure';
import { VideoSection } from './components/VideoSection';
import { RealProjects } from './components/RealProjects';
import { About } from './components/About';
import { Process } from './components/Process';
import { Faq } from './components/Faq';
import { FinalCta, Footer } from './components/Closing';
import { MobileWhatsApp } from './components/MobileWhatsApp';
import { LEGAL_PAGES, LegalPage, NotFoundPage, type LegalPath } from './components/Legal';

/** Landing de Trazapp. Textos y enlaces editables en src/config.ts. */
export default function App() {
  // Firebase reescribe todas las rutas a index.html; sin router: dos páginas legales y la landing.
  const path = window.location.pathname.replace(/\/$/, '');
  if (document.documentElement.dataset.page === '404') return <NotFoundPage />;
  if (path in LEGAL_PAGES) return <LegalPage path={path as LegalPath} />;

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <Navbar />
        <main>
          <Hero />
          <Solutions />
          <Simulator />
          <Comparison />
          <Infrastructure />
          <VideoSection />
          <RealProjects />
          <About />
          <Process />
          <Faq />
          <FinalCta />
        </main>
        <Footer />
        <MobileWhatsApp />
      </MotionConfig>
    </LazyMotion>
  );
}
