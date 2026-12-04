import { useEffect, useState, type MouseEvent } from 'react';
import { AnimatePresence, m, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { ArrowRight, Coffee, LogIn, Square } from 'lucide-react';
import { DEMO_APP_URL } from '../config';
import { EASE } from '../lib/motion';

type Shift = 'off' | 'working' | 'paused';
const pad = (n: number) => String(n).padStart(2, '0');
const hms = (s: number) => `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;

/** «Reformas Castellón» en vivo: el visitante ficha, pausa y finaliza; el panel del gerente se actualiza. */
export function LiveDemo() {
  const reduce = useReducedMotion();
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const rotateX = useSpring(rx, { stiffness: 140, damping: 18 });
  const rotateY = useSpring(ry, { stiffness: 140, damping: 18 });

  const [shift, setShift] = useState<Shift>('off');
  const [worked, setWorked] = useState(0);
  const [hovered, setHovered] = useState(false); // deja de flotar mientras se usa

  useEffect(() => {
    if (shift !== 'working') return;
    const id = setInterval(() => setWorked((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [shift]);

  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    if (reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    ry.set(((e.clientX - r.left) / r.width - 0.5) * 9);
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * 9);
  };

  const team = [
    { name: 'Javier B.', you: true, on: shift !== 'off', paused: shift === 'paused' },
    { name: 'Marcos G.', you: false, on: true, paused: false },
    { name: 'Andrea V.', you: false, on: true, paused: false },
  ];
  const active = team.filter((t) => t.on).length;

  return (
    <div className="[perspective:1200px]">
      <m.div
        onMouseMove={onMove}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => { rx.set(0); ry.set(0); setHovered(false); }}
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        animate={reduce || hovered ? { y: 0 } : { y: [0, -6, 0] }}
        transition={reduce || hovered ? { duration: 0.4, ease: EASE } : { duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        className="card relative mx-auto max-w-md rounded-2xl p-5 sm:p-6"
      >
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-lg bg-accent font-display text-sm font-extrabold text-ink">RC</span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">Reformas Castellón</p>
            <p className="text-sm text-muted">Javier Beltrán · operario</p>
          </div>
          <span className="flex items-center gap-1.5 rounded-md bg-brand-soft px-2 py-1 text-sm font-semibold text-primary">
            <span className="size-1.5 rounded-full bg-primary" /> En vivo
          </span>
        </div>

        <div className="mt-5 rounded-xl border border-line bg-canvas p-5 text-center">
          <p className="text-sm font-medium text-muted">Tiempo trabajado hoy</p>
          <p className="mt-1 font-display text-5xl font-extrabold tracking-[-0.03em] tabular-nums sm:text-[3.5rem]">{hms(worked)}</p>
          <div className="mt-3 flex h-8 items-center justify-center">
            <AnimatePresence mode="wait" initial={false}>
              <m.p
                key={shift}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25 }}
                role="status"
                className={`inline-flex items-center gap-2 rounded-lg px-3 py-1 text-[15px] font-semibold ${
                  shift === 'working' ? 'bg-brand-soft text-primary' : shift === 'paused' ? 'bg-amber-50 text-accent-ink' : 'bg-white text-muted'
                }`}
              >
                <span className={`size-2 rounded-full ${shift === 'working' ? 'bg-primary' : shift === 'paused' ? 'bg-accent' : 'bg-zinc-400'}`} />
                {shift === 'working' ? 'Trabajando desde las 08:30' : shift === 'paused' ? 'En pausa' : 'Fuera de turno'}
              </m.p>
            </AnimatePresence>
          </div>
        </div>

        <div className="mt-4 h-14">
          <AnimatePresence mode="wait" initial={false}>
            {shift === 'off' ? (
              <m.button
                key="in"
                type="button"
                onClick={() => setShift('working')}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex h-14 w-full items-center justify-center gap-2 rounded-lg bg-primary text-lg font-bold text-white shadow-[0_10px_24px_-10px_rgb(4_120_87/0.7)] hover:bg-primary-hover"
              >
                <LogIn className="size-5" aria-hidden /> Fichar entrada (08:30)
              </m.button>
            ) : (
              <m.div key="on" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid h-14 grid-cols-2 gap-2">
                <m.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShift(shift === 'paused' ? 'working' : 'paused')}
                  className="flex items-center justify-center gap-2 rounded-lg border border-line bg-white font-semibold hover:border-zinc-300"
                >
                  <Coffee className="size-5 text-accent" aria-hidden /> {shift === 'paused' ? 'Reanudar' : 'Pausar'}
                </m.button>
                <m.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={() => { setShift('off'); setWorked(0); }}
                  className="flex items-center justify-center gap-2 rounded-lg border border-line bg-white font-semibold text-red-700 hover:border-red-200"
                >
                  <Square className="size-4 fill-current" aria-hidden /> Finalizar
                </m.button>
              </m.div>
            )}
          </AnimatePresence>
        </div>

        <div className="mt-5 border-t border-line pt-4">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-sm font-semibold text-muted">Panel del gerente · trabajando ahora</p>
            <m.p key={active} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="font-display text-lg font-extrabold tabular-nums">
              {active}/3
            </m.p>
          </div>
          <ul className="mt-2 flex flex-wrap gap-2">
            {team.map((t) => (
              <li
                key={t.name}
                className={`flex items-center gap-1.5 rounded-md border px-2 py-1 text-sm transition-colors duration-300 ${
                  t.you && t.on ? 'border-primary/30 bg-brand-soft text-primary' : 'border-line bg-white text-muted'
                }`}
              >
                <span className={`size-1.5 rounded-full ${!t.on ? 'bg-zinc-300' : t.paused ? 'bg-accent' : 'bg-primary'}`} />
                {t.name}{t.you && ' (tú)'}
              </li>
            ))}
          </ul>
        </div>
      </m.div>
      <p className="mt-5 text-center text-[15px] text-muted">
        Pruébalo: es la app real, simplificada.{' '}
        <a href={DEMO_APP_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary hover:underline">
          Abrir la demo completa <ArrowRight className="size-4" aria-hidden />
        </a>
      </p>
    </div>
  );
}
