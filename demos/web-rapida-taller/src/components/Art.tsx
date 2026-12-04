// Ilustraciones vectoriales propias: sin imágenes externas (carga instantánea).

/** Rueda de perfil: neumático con taco, llanta de 5 radios. `spin` en grados. */
export function Tyre({ spin = 0, className = '' }: { spin?: number; className?: string }) {
  const treads = Array.from({ length: 40 }, (_, i) => i * 9);
  const spokes = Array.from({ length: 5 }, (_, i) => i * 72);
  return (
    <svg viewBox="-200 -200 400 400" className={className} aria-hidden>
      <defs>
        <radialGradient id="rim" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#eef1f5" />
          <stop offset="1" stopColor="#9aa3ae" />
        </radialGradient>
        <radialGradient id="rubber" cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#3a3e47" />
          <stop offset="1" stopColor="#111318" />
        </radialGradient>
      </defs>
      <g className="tyre-spin" style={{ transform: `rotate(${spin}deg)` }}>
        {treads.map((a) => (
          <rect key={a} x="-14" y="-196" width="28" height="22" rx="4" fill="#1b1e24" transform={`rotate(${a})`} />
        ))}
        <circle r="178" fill="url(#rubber)" />
        <circle r="150" fill="none" stroke="#2c3038" strokeWidth="3" />
        <circle r="128" fill="url(#rim)" />
        <circle r="116" fill="#2a2e36" />
        {spokes.map((a) => (
          <path
            key={a}
            transform={`rotate(${a})`}
            d="M-14 -24 L-30 -108 Q0 -120 30 -108 L14 -24 Z"
            fill="url(#rim)"
            stroke="#7d8692"
            strokeWidth="1.5"
          />
        ))}
        <circle r="34" fill="url(#rim)" stroke="#7d8692" strokeWidth="2" />
        {spokes.map((a) => (
          <circle key={a} cx="0" cy="-20" r="4.5" fill="#4b525d" transform={`rotate(${a + 36})`} />
        ))}
        <circle r="10" fill="#ffc20e" />
      </g>
    </svg>
  );
}

/** Logotipo: rueda simplificada + nombre. */
export function Logo({ name, dark = false }: { name: string; dark?: boolean }) {
  const [first, ...rest] = name.split(' ');
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="-20 -20 40 40" className="size-9 shrink-0" aria-hidden>
        <circle r="19" fill={dark ? '#ffc20e' : '#16181d'} />
        <circle r="10" fill="none" stroke={dark ? '#16181d' : '#ffc20e'} strokeWidth="4" />
        <circle r="3" fill={dark ? '#16181d' : '#ffc20e'} />
      </svg>
      <span className={`font-display text-lg leading-none font-extrabold tracking-tight ${dark ? 'text-white' : 'text-ink'}`}>
        {first} <span className={dark ? 'text-primary' : 'text-accent-ink'}>{rest.join(' ')}</span>
      </span>
    </span>
  );
}

/** Plano esquemático de la zona (sin mapas externos: válido en cualquier entorno). */
export function MapArt() {
  return (
    <svg viewBox="0 0 600 380" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden>
      <rect width="600" height="380" fill="#e9ebe6" />
      {/* manzanas */}
      {[[30, 30, 150, 90], [200, 30, 120, 90], [340, 20, 230, 100], [30, 150, 110, 200], [160, 150, 170, 80], [360, 150, 210, 70], [160, 250, 170, 110], [360, 250, 90, 110], [470, 250, 110, 110]].map(([x, y, w, h], i) => (
        <rect key={i} x={x} y={y} width={w} height={h} rx="6" fill="#f7f7f3" />
      ))}
      <path d="M450 250 h120 v110 h-120 z" fill="#d6e6cf" />
      {/* calles */}
      <path d="M0 135 H600 M0 240 H600 M150 0 V380 M345 0 V380" stroke="#fff" strokeWidth="14" />
      {/* carretera principal */}
      <path d="M-20 330 C 120 300, 260 200, 345 190 S 520 160, 620 60" fill="none" stroke="#ffd54d" strokeWidth="22" strokeLinecap="round" />
      <path d="M-20 330 C 120 300, 260 200, 345 190 S 520 160, 620 60" fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="14 12" />
      <text x="470" y="96" fontSize="15" fontWeight="600" fill="#5b5f68" transform="rotate(-28 470 96)">Ctra. d'Alcora</text>
      {/* chincheta */}
      <g transform="translate(345 175)">
        <ellipse cx="0" cy="18" rx="16" ry="5" fill="#000" opacity=".18" />
        <path d="M0 16 C -26 -14, -22 -48, 0 -48 S 26 -14, 0 16 Z" fill="#16181d" />
        <circle cy="-26" r="10" fill="#ffc20e" />
      </g>
    </svg>
  );
}
