// Datos de EJEMPLO para que la app se vea viva desde el primer día.
// Se sustituyen desde la propia interfaz (todo es editable) o restaurando una copia en Ajustes.
import { addDays, dayKey, startOfWeek } from '../lib/dates';

const today = new Date();
const ago = (n: number) => dayKey(addDays(today, -n));

export type Book = { id: string; title: string; author: string; color: string; finished: string };
export const sampleBooks: Book[] = [
  { id: 'b1', title: 'Hábitos atómicos', author: 'James Clear', color: '#D97706', finished: ago(80) },
  { id: 'b2', title: 'El problema de los tres cuerpos', author: 'Cixin Liu', color: '#1E3A8A', finished: ago(52) },
  { id: 'b3', title: 'Sapiens', author: 'Yuval N. Harari', color: '#B91C1C', finished: ago(30) },
  { id: 'b4', title: 'Clean Code', author: 'Robert C. Martin', color: '#15803D', finished: ago(9) },
];

/** Minutos leídos por día (para el mapa de calor). */
export const sampleReading: Record<string, number> = Object.fromEntries(
  Array.from({ length: 84 }, (_, i) => [ago(i), [0, 0, 10, 20, 30, 45, 15][(i * 7 + 3) % 7] * (i % 5 === 0 ? 0 : 1)]),
);

/** Sesiones de focus de los días anteriores de esta semana. */
export const sampleGarden: Record<string, number> = Object.fromEntries(
  Array.from({ length: (today.getDay() + 6) % 7 }, (_, i) => [ago(i + 1), [3, 2, 4, 1, 2, 3][i % 6]]),
);

/** Estado de ánimo de los últimos 60 días (deja huecos, como en la vida real). */
export const sampleMoods: Record<string, { m: number; note?: string }> = Object.fromEntries(
  Array.from({ length: 60 }, (_, i) => i + 1).filter((i) => i % 6 !== 0).map((i) => [ago(i), { m: [4, 5, 3, 4, 2, 4, 5, 3][i % 8] }]),
);

export const sampleHabits = ['Leer 20 min', 'Estirar', 'Practicar percusión', 'Sin pantallas después de las 23 h'];

export type Account = { id: string; name: string; type: AssetType; balance: number; invested?: number };
export type AssetType = 'banco' | 'cripto' | 'indexados' | 'efectivo';
export const sampleAccounts: Account[] = [
  { id: 'a1', name: 'Cuenta nómina (ejemplo)', type: 'banco', balance: 2350 },
  { id: 'a2', name: 'Cuenta remunerada (ejemplo)', type: 'banco', balance: 3000 },
  { id: 'a3', name: 'Fondo indexado MSCI World (ejemplo)', type: 'indexados', balance: 4120, invested: 3600 },
  { id: 'a4', name: 'Bitcoin (ejemplo)', type: 'cripto', balance: 860, invested: 1000 },
  { id: 'a5', name: 'Efectivo', type: 'efectivo', balance: 180 },
];
export const sampleSnapshots = [8900, 9150, 9020, 9480, 9800, 10110].map((total, i, arr) => ({
  date: dayKey(addDays(today, -30 * (arr.length - i))),
  total,
}));

export type SavingGoal = { id: string; name: string; target: number; saved: number };
export const sampleJars: SavingGoal[] = [
  { id: 'j1', name: 'Fondo de emergencia', target: 6000, saved: 3800 },
  { id: 'j2', name: 'Viaje de fin de carrera', target: 1200, saved: 275 },
];

export type WishItem = {
  id: string; name: string; category: string; priority: 'Alta' | 'Media' | 'Baja';
  price: number; saved: number; url?: string;
};
export const sampleWishlist: WishItem[] = [
  { id: 'w1', name: 'RTX para el PC (ejemplo)', category: 'PC', priority: 'Media', price: 620, saved: 180 },
  { id: 'w2', name: 'Zapatillas de running', category: 'Deporte', priority: 'Alta', price: 140, saved: 90 },
  { id: 'w3', name: 'Carburador Dell\'Orto para el Vespino', category: 'Vespino', priority: 'Alta', price: 75, saved: 20 },
  { id: 'w4', name: 'Monitor 27" 1440p', category: 'PC', priority: 'Baja', price: 290, saved: 0 },
];

export type ImportantDate = { id: string; name: string; date: string; yearly: boolean };
export const sampleDates: ImportantDate[] = [
  { id: 'd1', name: 'Cumpleaños de mamá (ejemplo)', date: '03-14', yearly: true },
  { id: 'd2', name: 'Entrega del TFG (ejemplo)', date: `${today.getFullYear() + 1}-06-15`, yearly: false },
  { id: 'd3', name: 'Nochevieja', date: '12-31', yearly: true },
];

export type Goal = { id: string; name: string; milestones: { label: string; done: boolean }[] };
export const sampleGoals: Goal[] = [
  {
    id: 'g1', name: 'Media maratón en 2027',
    milestones: [
      { label: 'Correr 5 km seguidos', done: true },
      { label: '10 km por debajo de 55 min', done: true },
      { label: 'Tirada larga de 16 km', done: false },
      { label: 'Simulacro de 18 km', done: false },
      { label: 'Cruzar la meta', done: false },
    ],
  },
  {
    id: 'g2', name: 'Restaurar el Vespino',
    milestones: [
      { label: 'Desmontar y catalogar piezas', done: true },
      { label: 'Motor revisado', done: false },
      { label: 'Pintura', done: false },
      { label: 'Papeles e ITV', done: false },
    ],
  },
];

export type GymSession = { id: string; date: string; minutes: number; type: string; muscles: string[] };
export const sampleGym: GymSession[] = [
  { id: 's1', date: ago(1), minutes: 60, type: 'Fuerza', muscles: ['Pecho', 'Tríceps', 'Hombros'] },
  { id: 's2', date: ago(3), minutes: 45, type: 'Running', muscles: ['Piernas'] },
  { id: 's3', date: ago(4), minutes: 65, type: 'Fuerza', muscles: ['Espalda', 'Bíceps'] },
  { id: 's4', date: ago(8), minutes: 90, type: 'Pádel', muscles: ['Piernas', 'Hombros'] },
  { id: 's5', date: ago(10), minutes: 60, type: 'Fuerza', muscles: ['Piernas', 'Core'] },
  { id: 's6', date: ago(16), minutes: 120, type: 'Ciclismo', muscles: ['Piernas'] },
];

/** Agenda local (se usa mientras Google Calendar no está conectado). */
export function sampleEvents() {
  const mon = startOfWeek(today);
  const at = (day: number, h: number, m = 0) => {
    const d = addDays(mon, day);
    d.setHours(h, m, 0, 0);
    return d.toISOString();
  };
  return [
    { id: 'e1', title: 'Clase de Visión por Computador', start: at(0, 9), end: at(0, 11), colorId: '9' },
    { id: 'e2', title: 'UJI Robotics: navegación del rover', start: at(1, 16), end: at(1, 19), colorId: '6' },
    { id: 'e3', title: 'Clase particular · mates 2º bach', start: at(2, 18), end: at(2, 19, 30), colorId: '2' },
    { id: 'e4', title: 'Gimnasio', start: at(3, 8), end: at(3, 9), colorId: '10' },
    { id: 'e5', title: 'Ensayo de percusión', start: at(4, 20), end: at(4, 22), colorId: '5' },
    { id: 'e6', title: 'Freelance: web cliente', start: at(2, 10), end: at(2, 13), colorId: '7' },
    { id: 'e7', title: 'Pádel', start: at(5, 11), end: at(5, 12, 30), colorId: '10' },
  ];
}
