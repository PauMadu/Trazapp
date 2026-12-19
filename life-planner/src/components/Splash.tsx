import { useEffect, useState } from 'react';

/** Bienvenida al abrir la app: la marca aparece y una línea fina se abre debajo. Un toque la salta. */
export function Splash({ name }: { name: string }) {
  const [gone, setGone] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const t = setTimeout(() => setGone(true), 2300);
    return () => clearTimeout(t);
  }, []);
  if (gone) return null;
  return (
    <div aria-hidden onPointerDown={() => setGone(true)} className="splash fixed inset-0 z-50 grid place-items-center bg-canvas px-8">
      <div className="w-full max-w-xs">
        <p className="splash-text font-display text-5xl leading-none whitespace-nowrap">Life Planner</p>
        <div className="splash-line my-5 h-px w-full bg-accent" />
        <p className="splash-text text-sm text-muted" style={{ animationDelay: '600ms' }}>Hola, {name}</p>
      </div>
    </div>
  );
}
