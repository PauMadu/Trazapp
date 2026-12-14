import { useEffect, useState } from 'react';
import { AnimatePresence, m, useMotionValueEvent, useScroll } from 'framer-motion';
import { MessageCircle } from 'lucide-react';
import { MSG } from '../config';
import { wa } from '../lib/whatsapp';
import { EASE } from '../lib/motion';
import { t } from '../lib/lang';

/**
 * Solo móvil (< 768 px): botón discreto de WhatsApp abajo a la derecha que aparece al dejar atrás
 * el hero y se oculta cuando el CTA final ya está en pantalla (no compiten dos botones iguales).
 */
export function MobileWhatsApp() {
  const { scrollY } = useScroll();
  const [pastHero, setPastHero] = useState(false);
  const [ctaVisible, setCtaVisible] = useState(false);

  useMotionValueEvent(scrollY, 'change', () => {
    const hero = document.getElementById('inicio');
    setPastHero(!!hero && hero.getBoundingClientRect().bottom < 0);
  });

  useEffect(() => {
    const cta = document.getElementById('contacto');
    if (!cta) return;
    const io = new IntersectionObserver(([e]) => setCtaVisible(e.isIntersecting), { threshold: 0.1 });
    io.observe(cta);
    return () => io.disconnect();
  }, []);

  const show = pastHero && !ctaVisible;

  return (
    <AnimatePresence>
      {show && (
        <m.a
          href={wa(MSG.general)}
          target="_blank"
          rel="noopener noreferrer"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.35, ease: EASE }}
          whileTap={{ scale: 0.97 }}
          data-testid="mobile-wa"
          className="fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 inline-flex min-h-12 items-center gap-2 rounded-xl bg-primary px-4 font-semibold text-white shadow-[0_12px_28px_-10px_rgb(4_120_87/0.7)] md:hidden"
        >
          <MessageCircle className="size-5" aria-hidden /> {t('Hablar por WhatsApp', 'Parlar per WhatsApp')}
        </m.a>
      )}
    </AnimatePresence>
  );
}
