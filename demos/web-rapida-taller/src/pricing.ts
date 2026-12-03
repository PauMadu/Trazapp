// =============================================================================
//  CATÁLOGO Y CALCULADORA DE PRESUPUESTO
// -----------------------------------------------------------------------------
//  Precios orientativos con IVA incluido. Cada servicio declara sus opciones y
//  una función que devuelve el desglose; el total y el «desde» se calculan solos.
// =============================================================================
import type { LucideIcon } from 'lucide-react';
import { CircleGauge, ClipboardCheck, Disc3, Droplets, Gauge, Snowflake } from 'lucide-react';

export interface Option {
  id: string;
  label: string;
  hint?: string;
}

export interface Choice {
  id: string;
  label: string;
  options: Option[];
}

export interface Line {
  label: string;
  amount: number; // € IVA incluido (0 = incluido)
}

export type Selection = Record<string, string>;

export interface Service {
  id: string;
  name: string;
  short: string;
  description: string;
  icon: LucideIcon;
  /** Duración aproximada (se muestra al cliente). */
  duration: string;
  choices: Choice[];
  lines: (sel: Selection) => Line[];
}

const TYRE_PRICE: Record<string, Record<string, number>> = {
  r15: { eco: 49, mid: 64, premium: 89 },
  r17: { eco: 62, mid: 79, premium: 112 },
  r18: { eco: 84, mid: 109, premium: 159 },
};
const SIZE_LABEL: Record<string, string> = { r15: '14"–15"', r17: '16"–17"', r18: '18" o más' };
const RANGE_LABEL: Record<string, string> = { eco: 'económica', mid: 'calidad-precio', premium: 'premium' };

export const SERVICES: Service[] = [
  {
    id: 'tyres',
    name: 'Cambio de neumáticos',
    short: 'Neumáticos',
    description: 'Montaje, equilibrado y válvula nueva incluidos. Tenemos más de 300 medidas en stock.',
    icon: CircleGauge,
    duration: '45 min',
    choices: [
      { id: 'size', label: 'Medida de llanta', options: [
        { id: 'r15', label: '14"–15"', hint: 'Utilitarios' },
        { id: 'r17', label: '16"–17"', hint: 'Compactos y SUV' },
        { id: 'r18', label: '18" o más', hint: 'Berlinas y SUV grandes' },
      ] },
      { id: 'range', label: 'Gama', options: [
        { id: 'eco', label: 'Económica' },
        { id: 'mid', label: 'Calidad-precio', hint: 'La más pedida' },
        { id: 'premium', label: 'Premium', hint: 'Michelin, Continental…' },
      ] },
      { id: 'qty', label: 'Cuántos', options: [
        { id: '2', label: '2 ruedas' },
        { id: '4', label: '4 ruedas' },
      ] },
    ],
    lines: (s) => {
      const q = Number(s.qty);
      return [
        { label: `${q} neumáticos ${SIZE_LABEL[s.size]} · gama ${RANGE_LABEL[s.range]}`, amount: q * TYRE_PRICE[s.size][s.range] },
        { label: 'Montaje, equilibrado y válvula', amount: q * 15 },
        { label: 'Reciclaje del neumático usado', amount: q * 1.7 },
      ];
    },
  },
  {
    id: 'oil',
    name: 'Cambio de aceite y filtro',
    short: 'Aceite',
    description: 'Aceite homologado para tu motor, filtro nuevo y revisión de 25 puntos de regalo.',
    icon: Droplets,
    duration: '30 min',
    choices: [
      { id: 'car', label: 'Tu coche', options: [
        { id: 'small', label: 'Utilitario' },
        { id: 'mid', label: 'Compacto / SUV' },
        { id: 'big', label: 'Furgoneta / diésel grande' },
      ] },
      { id: 'oil', label: 'Aceite', options: [
        { id: 'std', label: 'Estándar' },
        { id: 'll', label: 'Long Life sintético', hint: 'Coches modernos' },
      ] },
    ],
    lines: (s) => {
      const base = { small: 69, mid: 89, big: 109 }[s.car as 'small' | 'mid' | 'big'];
      return [
        { label: 'Aceite y filtro de aceite', amount: base + (s.oil === 'll' ? 24 : 0) },
        { label: 'Revisión de 25 puntos', amount: 0 },
      ];
    },
  },
  {
    id: 'brakes',
    name: 'Frenos',
    short: 'Frenos',
    description: 'Pastillas de primera marca y, si hace falta, discos. Te enseñamos las piezas viejas.',
    icon: Disc3,
    duration: '1 h',
    choices: [
      { id: 'axle', label: 'Qué eje', options: [
        { id: 'front', label: 'Delantero' },
        { id: 'rear', label: 'Trasero' },
        { id: 'both', label: 'Los dos' },
      ] },
      { id: 'discs', label: 'Discos', options: [
        { id: 'no', label: 'Solo pastillas' },
        { id: 'yes', label: 'Pastillas + discos' },
      ] },
    ],
    lines: (s) => {
      const axles = s.axle === 'both' ? ['front', 'rear'] : [s.axle];
      const out: Line[] = [];
      for (const a of axles) {
        const name = a === 'front' ? 'delanteras' : 'traseras';
        out.push({ label: `Pastillas ${name} + mano de obra`, amount: a === 'front' ? 79 : 69 });
        if (s.discs === 'yes') out.push({ label: `Discos ${a === 'front' ? 'delanteros' : 'traseros'}`, amount: a === 'front' ? 110 : 95 });
      }
      return out;
    },
  },
  {
    id: 'itv',
    name: 'Pre-ITV',
    short: 'Pre-ITV',
    description: 'Revisamos todo lo que mira la ITV y, si quieres, te llevamos el coche a pasarla.',
    icon: ClipboardCheck,
    duration: '40 min',
    choices: [
      { id: 'take', label: '¿Lo llevamos a la ITV?', options: [
        { id: 'no', label: 'No, voy yo' },
        { id: 'yes', label: 'Sí, llevadlo vosotros' },
      ] },
    ],
    lines: (s) => [
      { label: 'Revisión pre-ITV completa', amount: 29 },
      ...(s.take === 'yes' ? [{ label: 'Llevar y recoger de la ITV (tasa ITV aparte)', amount: 25 }] : []),
    ],
  },
  {
    id: 'align',
    name: 'Alineado y equilibrado',
    short: 'Alineado',
    description: 'Alineado por láser 3D. Si el volante tira o vibra, se acaba el desgaste raro.',
    icon: Gauge,
    duration: '45 min',
    choices: [
      { id: 'type', label: 'Servicio', options: [
        { id: 'align', label: 'Solo alineado' },
        { id: 'both', label: 'Alineado + equilibrado 4 ruedas' },
      ] },
    ],
    lines: (s) => [
      { label: 'Alineado de dirección 3D', amount: 45 },
      ...(s.type === 'both' ? [{ label: 'Equilibrado de 4 ruedas', amount: 20 }] : []),
    ],
  },
  {
    id: 'ac',
    name: 'Carga de aire acondicionado',
    short: 'Aire acond.',
    description: 'Control de fugas y carga exacta del gas que lleva tu coche.',
    icon: Snowflake,
    duration: '1 h',
    choices: [
      { id: 'gas', label: 'Gas del coche', options: [
        { id: 'r134', label: 'R134a', hint: 'Coches hasta 2016' },
        { id: 'r1234', label: 'R1234yf', hint: 'Coches desde 2017' },
      ] },
      { id: 'clean', label: 'Higienización', options: [
        { id: 'no', label: 'No' },
        { id: 'yes', label: 'Sí, quitar olores' },
      ] },
    ],
    lines: (s) => [
      { label: `Carga de gas ${s.gas === 'r134' ? 'R134a' : 'R1234yf'} y control de fugas`, amount: s.gas === 'r134' ? 59 : 139 },
      ...(s.clean === 'yes' ? [{ label: 'Higienización del circuito', amount: 25 }] : []),
    ],
  },
];

export const EXTRAS: { id: string; label: string; hint: string; amount: number }[] = [
  { id: 'pickup', label: 'Recogida y entrega', hint: 'Te recogemos el coche en casa o en el trabajo', amount: 15 },
  { id: 'wash', label: 'Lavado exterior a mano', hint: 'Lo devolvemos limpio', amount: 9 },
];

/** Selección por defecto: la opción más habitual de cada pregunta. */
export function defaultSelection(service: Service): Selection {
  const pick: Record<string, string> = { size: 'r17', range: 'mid', qty: '4', car: 'mid' };
  return Object.fromEntries(service.choices.map((c) => [c.id, pick[c.id] ?? c.options[0].id]));
}

export const total = (lines: Line[]) => lines.reduce((a, l) => a + l.amount, 0);

/** Precio «desde»: el mínimo de todas las combinaciones posibles. */
export function fromPrice(service: Service): number {
  let combos: Selection[] = [{}];
  for (const c of service.choices) combos = combos.flatMap((s) => c.options.map((o) => ({ ...s, [c.id]: o.id })));
  return Math.min(...combos.map((s) => total(service.lines(s))));
}

export const euros = (n: number, decimals = n % 1 !== 0) =>
  n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: decimals ? 2 : 0, maximumFractionDigits: decimals ? 2 : 0 });
