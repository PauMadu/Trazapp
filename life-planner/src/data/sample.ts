// Datos de EJEMPLO para que la app se vea viva desde el primer día.
// Se sustituyen desde la propia interfaz (todo es editable) o restaurando una copia en Ajustes.

const today = new Date();

export type Book = { id: string; title: string; author?: string; color: string; finished: string };

export const sampleHabits = ['Leer 20 min', 'Estirar', 'Practicar percusión', 'Sin pantallas después de las 23 h'];

export type AssetType = 'banco' | 'cripto' | 'indexados' | 'efectivo' | 'coleccion';
export type Account = {
  id: string; name: string; type: AssetType; balance: number;
  invested?: number;      // coste total aportado (con comisiones)
  units?: number;         // cripto: unidades que tienes
  price?: number;         // cripto: precio actual en €
  change24h?: number;    // variación de las últimas 24 h (%)
  priceAt?: string;       // cuándo se actualizó el precio (ISO); sin valor = estimado al coste
  coingeckoId?: string;   // para «Actualizar precios»
  rate?: number;          // TAE % de cuentas remuneradas
  monthly?: number;       // plan de inversión mensual en €
  fundedFrom?: string;    // id de la cuenta de la que sale el plan (se resta el día 16)
  lastPlan?: string;      // último periodo («AAAA-MM») ya aportado
};
export type SavingGoal = { id: string; name: string; target: number; saved: number };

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

export type GymSession = { id: string; date: string; minutes: number; type: string; muscles: string[]; note?: string; watch?: boolean;
  garminId?: string; exercises?: import('../lib/strength').Exercise[]; load?: Record<string, number> };
