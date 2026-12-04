import { LazyMotion, MotionConfig, domAnimation } from 'framer-motion';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { Solutions } from './components/Solutions';
import { Simulator } from './components/Simulator';
import { Comparison } from './components/Comparison';
import { Infrastructure } from './components/Infrastructure';
import { VideoSection } from './components/VideoSection';
import { RealProjects } from './components/RealProjects';
import { Process } from './components/Process';
import { Faq } from './components/Faq';
import { FinalCta, Footer } from './components/Closing';
import { MobileWhatsApp } from './components/MobileWhatsApp';

/** Landing de Trazapp. Textos y enlaces editables en src/config.ts. */
export default function App() {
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
