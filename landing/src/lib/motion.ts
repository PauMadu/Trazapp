import type { Variants } from 'framer-motion';

/** Curva de la casa: arranque decidido, llegada muy suave. Sin rebotes. */
export const EASE = [0.22, 1, 0.36, 1] as const;

export const stagger: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
};

export const rise: Variants = {
  hidden: { opacity: 0, y: 16, filter: 'blur(4px)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.7, ease: EASE } },
};

/** Aparición al entrar en pantalla. Úsalo en bloques concretos, nunca en una sección entera muy alta. */
export const reveal = (delay = 0) =>
  ({
    initial: { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.2 },
    transition: { duration: 0.75, ease: EASE, delay },
  }) as const;
