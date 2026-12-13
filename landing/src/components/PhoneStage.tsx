import { useCallback, useEffect, useRef, useState } from 'react';
import { useMotionValue, useReducedMotion, type MotionValue } from 'framer-motion';
import { LANG } from '../lib/lang';
import screen1 from '../assets/screens/1-fichar.webp';
import screen2 from '../assets/screens/2-parte.webp';
import screen3 from '../assets/screens/3-material.webp';
import poster0 from '../assets/screens/poster-0.webp';
import poster1 from '../assets/screens/poster-1.webp';
import poster2 from '../assets/screens/poster-2.webp';
import poster3 from '../assets/screens/poster-3.webp';

const SCREENS = [screen1, screen2, screen3];
/** Renders del propio móvil 3D en cada parada (scripts/posters.cjs): póster de carga y versión sin animación. */
const POSTERS = [poster0, poster1, poster2, poster3];
const STOPS = POSTERS.length;

const ALT = {
  es: ['Móvil con la app de Trazapp: pantalla de fichaje con la jornada en curso', 'Móvil con la app: parte de trabajo con fotos y material usado', 'Móvil con la app: material con una alerta de stock bajo'],
  va: ['Mòbil amb l’app de Trazapp: pantalla de fitxatge amb la jornada en curs', 'Mòbil amb l’app: part de treball amb fotos i material usat', 'Mòbil amb l’app: material amb un avís d’estoc baix'],
}[LANG];
const altFor = (stop: number) => ALT[Math.max(0, stop - 1)];

/**
 * Progreso del recorrido: k = 0 en el hero y 1, 2, 3 cuando el centro de cada paso cruza la «línea de lectura»
 * (centro de la pantalla en escritorio; zona bajo el móvil en pantallas pequeñas).
 */
export function useStoryProgress() {
  const els = useRef<(HTMLElement | null)[]>([]);
  const k = useMotionValue(0);
  const [stop, setStop] = useState(0);
  const anchor = useCallback((i: number) => (el: HTMLElement | null) => { els.current[i] = el; }, []);

  useEffect(() => {
    let centers: number[] = [];
    const line = () => window.innerHeight * (window.innerWidth >= 1024 ? 0.5 : 0.8);
    const measure = () => {
      centers = els.current.map((el, i) => {
        if (!el || i === 0) return line(); // k = 0 justo arriba del todo
        const r = el.getBoundingClientRect();
        return r.top + window.scrollY + r.height / 2;
      });
      update();
    };
    const update = () => {
      const s = window.scrollY + line();
      let v = 0;
      for (let i = 0; i < centers.length - 1; i++) {
        if (s >= centers[i + 1]) v = i + 1;
        else if (s > centers[i]) { v = i + (s - centers[i]) / (centers[i + 1] - centers[i]); break; }
        else break;
      }
      k.set(v);
      setStop(Math.round(v));
    };
    const ro = new ResizeObserver(measure);
    els.current.forEach((el) => el && ro.observe(el));
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', measure);
    measure();
    return () => { ro.disconnect(); window.removeEventListener('scroll', update); window.removeEventListener('resize', measure); };
  }, [k]);

  return { anchor, k, stop };
}

function hasWebGL() {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

/** Escenario sticky del móvil. Primero se ve el póster (render estático); el 3D se carga después y lo sustituye. */
export function PhoneStage({ k, stop }: { k: MotionValue<number>; stop: number }) {
  const reduce = useReducedMotion();
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (reduce || !hasWebGL()) return; // se queda con los pósters, que cambian por paso sin movimiento
    let disposed = false;
    let cleanup = () => {};
    const start = async () => {
      try {
        const { createPhoneScene } = await import('../lib/phoneScene');
        const canvas = canvasRef.current;
        const box = boxRef.current;
        if (disposed || !canvas || !box) return;
        const scene = await createPhoneScene(canvas, SCREENS, () => !disposed && setReady(true));
        if (disposed) return scene.dispose();
        const fit = () => scene.resize(box.clientWidth, box.clientHeight);
        fit();
        scene.setProgress(k.get());
        const unsub = k.on('change', (v) => scene.setProgress(v));
        const ro = new ResizeObserver(fit);
        ro.observe(box);
        const io = new IntersectionObserver(([e]) => scene.setActive(e.isIntersecting));
        io.observe(box);
        const onLost = () => setReady(false); // p. ej. iOS al pasar la pestaña a segundo plano
        canvas.addEventListener('webglcontextlost', onLost);
        const fine = window.matchMedia('(pointer: fine)').matches;
        const onMove = (e: PointerEvent) => scene.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
        if (fine) window.addEventListener('pointermove', onMove, { passive: true });
        cleanup = () => { unsub(); ro.disconnect(); io.disconnect(); window.removeEventListener('pointermove', onMove); canvas.removeEventListener('webglcontextlost', onLost); scene.dispose(); };
      } catch {
        // Sin 3D (GPU bloqueada, error de red…): la página sigue con los pósters.
      }
    };
    // Después de pintar la página y en un momento libre: el 3D nunca compite con la carga inicial.
    const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(() => void start(), { timeout: 2500 }) : setTimeout(() => void start(), 300));
    if (document.readyState === 'complete') idle();
    else window.addEventListener('load', idle, { once: true });
    return () => { disposed = true; window.removeEventListener('load', idle); cleanup(); };
  }, [reduce, k]);

  const posterStop = ready ? 0 : Math.min(stop, STOPS - 1);

  return (
    <div className="flex justify-center lg:sticky lg:top-0 lg:h-svh lg:items-center">
      <div ref={boxRef} className="relative aspect-[4/5] h-[46svh] max-w-full lg:h-auto lg:w-[min(100%,64svh,33.6rem)]">
        {/* Halo radial muy suave (#047857 al 6 %) detrás del móvil; el fondo sigue siendo liso */}
        <div
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-1/2 hidden size-[150%] -translate-x-1/2 -translate-y-1/2 rounded-full lg:block"
          style={{ background: 'radial-gradient(closest-side, rgb(4 120 87 / 0.07), transparent)' }}
        />
        <img
          src={POSTERS[posterStop]}
          alt={ready ? '' : altFor(stop)}
          aria-hidden={ready || undefined}
          width={800}
          height={1000}
          fetchPriority="high"
          className={`absolute inset-0 size-full object-contain transition-opacity duration-700 ${ready ? 'opacity-0' : 'opacity-100'}`}
        />
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={altFor(stop)}
          aria-hidden={!ready || undefined}
          className={`absolute inset-0 size-full transition-opacity duration-700 ${ready ? 'opacity-100' : 'opacity-0'}`}
        />
      </div>
      {/* En móvil el texto pasa por debajo del móvil: este degradado lo funde al entrar. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-full h-8 bg-gradient-to-b from-canvas lg:hidden" />
    </div>
  );
}
