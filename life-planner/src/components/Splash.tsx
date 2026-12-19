import { useEffect, useState } from 'react';
import { Sprout } from 'lucide-react';

/** Bienvenida al abrir la app: el sol sale, aparece el nombre y todo se desvanece. Un toque la salta. */
export function Splash({ name }: { name: string }) {
  const [gone, setGone] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const t = setTimeout(() => setGone(true), 2200);
    return () => clearTimeout(t);
  }, []);
  if (gone) return null;
  return (
    <div aria-hidden onPointerDown={() => setGone(true)} className="splash fixed inset-0 z-50 grid place-items-center bg-canvas">
      <div className="text-center">
        <div className="splash-sun mx-auto grid size-24 place-items-center rounded-full bg-accent text-white shadow-sm">
          <Sprout size={44} strokeWidth={2.25} />
        </div>
        <p className="splash-text mt-5 font-display text-3xl font-extrabold tracking-tight">Life Planner</p>
        <p className="splash-text mt-1 text-muted">Hola, {name}</p>
      </div>
    </div>
  );
}
