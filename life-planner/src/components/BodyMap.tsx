// Figura humana (frente y espalda) con los grupos musculares que se iluminan, como en Strava.
// Cada trazo se dibuja a la izquierda y se refleja para el lado derecho.
type Part = { group: string; d: string; mirror?: boolean };

const FRONT: Part[] = [
  { group: 'Hombros', d: 'M30 34Q22 36 21 46Q24 52 31 50Q34 42 30 34Z', mirror: true },
  { group: 'Pecho', d: 'M49 38Q40 36 33 42Q33 54 40 58Q47 58 49 56Z', mirror: true },
  { group: 'Bíceps', d: 'M21 51Q18 58 17 72L24 74Q28 63 31 53Z', mirror: true },
  { group: 'Core', d: 'M49 60H43V94Q46 97 49 98Z', mirror: true },
  { group: 'Core', d: 'M35 62L42 60V94Q38 92 36 86Z', mirror: true },
  { group: 'Piernas', d: 'M36 100Q50 102 49 104L48 140Q42 146 38 138Q34 120 36 100Z', mirror: true },
  { group: 'Piernas', d: 'M39 148Q44 150 47 148L46 180L41 182Q38 165 39 148Z', mirror: true },
];
const BACK: Part[] = [
  { group: 'Espalda', d: 'M50 28L40 32L34 40Q42 44 50 56Q58 44 66 40L60 32Z' },
  { group: 'Hombros', d: 'M30 34Q22 36 21 46Q24 52 31 50Q34 42 30 34Z', mirror: true },
  { group: 'Espalda', d: 'M34 46Q32 62 38 80L48 84L49 58Q40 56 34 46Z', mirror: true },
  { group: 'Espalda', d: 'M44 84H56L57 98H43Z' },
  { group: 'Tríceps', d: 'M21 51Q18 58 17 72L24 74Q28 63 31 53Z', mirror: true },
  { group: 'Glúteos', d: 'M36 100Q50 97 50 102L50 118Q40 124 35 116Z', mirror: true },
  { group: 'Piernas', d: 'M36 122Q42 128 50 122L48 150Q42 154 38 148Z', mirror: true },
  { group: 'Piernas', d: 'M39 154Q44 156 47 154L46 184L41 186Q38 170 39 154Z', mirror: true },
];
// Silueta base (no muscular): cabeza, tronco, brazos y piernas
const BASE = 'M50 4a8 10 0 1 0 .01 0ZM46 22H54V28Q66 31 68 36L66 98Q50 104 34 98L32 36Q34 31 46 28Z M30 36L22 40L14 84L12 106L20 108L28 88L33 50Z M34 98L50 100L48 190L40 192L37 150Z';

export function BodyMap({ counts, label }: { counts: Record<string, number>; label: string }) {
  const fill = (g: string) => {
    const n = counts[g] ?? 0;
    // Más veces = más opaco y, a partir de la 3.ª, virando a burdeos (se nota un músculo cargado de más).
    return n
      ? { fill: `color-mix(in oklab, var(--color-primary-ink), var(--color-wine) ${Math.min(70, Math.max(0, n - 2) * 35)}%)`, fillOpacity: Math.min(1, 0.3 + n * 0.2) }
      : { fill: 'var(--color-line)', fillOpacity: 0.55 };
  };
  const view = (parts: Part[], dx: number) => (
    <g transform={`translate(${dx} 0)`}>
      <g fill="var(--color-sunken)" stroke="var(--color-line)" strokeWidth="1">
        <path d={BASE} />
        <path d={BASE} transform="translate(100 0) scale(-1 1)" />
      </g>
      {parts.map((p, i) => (
        <g key={i} {...fill(p.group)} style={{ transition: 'fill-opacity 500ms, fill 500ms' }}>
          <path d={p.d}><title>{p.group}</title></path>
          {p.mirror && <path d={p.d} transform="translate(100 0) scale(-1 1)"><title>{p.group}</title></path>}
        </g>
      ))}
    </g>
  );
  return (
    <figure className="mx-auto w-full max-w-72">
      <svg viewBox="0 0 220 200" className="w-full" role="img" aria-label={label}>
        {view(FRONT, 0)}
        {view(BACK, 120)}
      </svg>
      <figcaption className="mt-1 flex justify-around text-xs font-medium text-muted"><span>Frente</span><span>Espalda</span></figcaption>
      <div className="mt-3 flex items-center justify-center gap-2 text-xs text-muted" aria-hidden>
        <span>1×</span>
        <span className="h-2 w-24 rounded-full" style={{ background: 'linear-gradient(90deg, color-mix(in oklab, var(--color-primary-ink) 45%, transparent), var(--color-primary-ink) 60%, color-mix(in oklab, var(--color-primary-ink), var(--color-wine) 70%))' }} />
        <span>4×+</span>
      </div>
    </figure>
  );
}
