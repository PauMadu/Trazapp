// Datos de demostración en memoria: mismo escenario que supabase/seed.sql
// ("Reformas Castellón S.L."), con fechas relativas al momento de abrir la app
// para que la demo siempre parezca "en directo".

import type { Company, InventoryItem, TeamMember, TimeEntry, WorkOrder } from '../../types/database';
import { toLocalYMD } from '../../lib/time';
import { DEMO_PHOTOS } from './demoPhotos';

export interface DemoMovement {
  id: string;
  item_id: string;
  work_order_id: string | null;
  user_id: string;
  quantity_used: number;
  notes?: string | null;
  created_at: string;
}

export interface DemoState {
  company: Company;
  profiles: TeamMember[];
  entries: TimeEntry[];
  orders: WorkOrder[];
  inventory: InventoryItem[];
  movements: DemoMovement[];
}

const COMPANY_ID = 'c0000000-0000-4000-8000-000000000001';
export const DEMO_ADMIN = 'a0000000-0000-4000-8000-000000000001';
export const JAVIER = 'e0000000-0000-4000-8000-000000000001';
export const MARCOS = 'e0000000-0000-4000-8000-000000000002';
export const ANDREA = 'e0000000-0000-4000-8000-000000000003';

const item = (n: number) => `b0000000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;
const order = (n: number) => `f0000000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;

/** PRNG determinista: mismos minutos de fichaje en cada demo. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createDemoState(now = new Date()): DemoState {
  const rnd = mulberry32(42);
  const at = (daysAgo: number, h: number, m: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() - daysAgo);
    d.setHours(h, m, 0, 0);
    return d.toISOString();
  };
  const ago = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString();
  const ymd = (offsetDays: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + offsetDays);
    return toLocalYMD(d);
  };

  // --- Fichajes: 2 semanas laborables + estado de hoy ----------------------------
  const entries: TimeEntry[] = [];
  const workers = [
    { id: JAVIER, h: 7, m: 50, lat: 39.9864, lng: -0.0513 },
    { id: MARCOS, h: 7, m: 55, lat: 39.981, lng: -0.0392 },
    { id: ANDREA, h: 8, m: 0, lat: 39.9435, lng: -0.1021 },
  ];
  let seq = 0;
  for (let daysAgo = 14; daysAgo >= 1; daysAgo--) {
    const day = new Date(now);
    day.setDate(day.getDate() - daysAgo);
    if (day.getDay() === 0 || day.getDay() === 6) continue;
    for (const w of workers) {
      const id = `demo-te-${++seq}`;
      entries.push({
        id,
        user_id: w.id,
        clock_in: at(daysAgo, w.h, w.m + Math.round(rnd() * 12)),
        clock_out: at(daysAgo, 16, Math.round(rnd() * 25)),
        status: 'finished',
        lat: w.lat + (rnd() - 0.5) * 0.01,
        lng: w.lng + (rnd() - 0.5) * 0.01,
        notes: rnd() < 0.12 ? 'Desplazamiento a almacén para recoger material' : null,
        time_breaks: [
          { id: `${id}-b`, time_entry_id: id, started_at: at(daysAgo, 10, 0), ended_at: at(daysAgo, 10, 30 + Math.round(rnd() * 5)) },
        ],
      });
    }
  }
  // Hoy: Javier trabajando, Marcos en pausa, Andrea sin fichar.
  entries.push(
    { id: 'demo-today-1', user_id: JAVIER, clock_in: ago(192), clock_out: null, status: 'working', lat: 39.98655, lng: -0.05102, notes: null, time_breaks: [] },
    {
      id: 'demo-today-2', user_id: MARCOS, clock_in: ago(161), clock_out: null, status: 'paused', lat: 39.9811, lng: -0.0393, notes: null,
      time_breaks: [{ id: 'demo-today-2-b', time_entry_id: 'demo-today-2', started_at: ago(12), ended_at: null }],
    },
  );

  // --- Partes ------------------------------------------------------------------------
  const base = { photo_urls: [] as string[], work_notes: null, hours_worked: null, completed_at: null };
  const orders: DemoState['orders'] = [
    {
      ...base, id: order(1), title: 'Reforma integral de baño', client_name: 'Carmen Soler Puig',
      address: 'C/ Enmedio, 24, 3ºB · Castellón', assigned_to: JAVIER, status: 'in_progress',
      description: 'Demolición del alicatado existente, sustitución de bañera por plato de ducha 120x80 y alicatado con porcelánico gris 60x60. Día 2 de 4.',
      work_notes: 'Demolición terminada y escombro retirado. Plato de ducha colocado y nivelado; mañana se empieza a alicatar.',
      hours_worked: 7.5, scheduled_date: ymd(0), created_at: ago(3 * 1440), photo_urls: [DEMO_PHOTOS.bathroom],
    },
    {
      ...base, id: order(2), title: 'Sustitución de bajante comunitaria', client_name: 'C.P. Edificio Ribalta',
      address: 'Av. Rey Don Jaime, 58 · Castellón', assigned_to: MARCOS, status: 'in_progress',
      description: 'Cambio de tramo de bajante de fibrocemento por PVC Ø110 entre 2ª y 4ª planta. Coordinar acceso con el presidente de la comunidad.',
      scheduled_date: ymd(0), created_at: ago(2 * 1440),
    },
    {
      ...base, id: order(3), title: 'Nuevo cuadro eléctrico en local comercial', client_name: 'Forn Sant Roc',
      address: 'C/ Sant Roc, 12 · Castelló de la Plana', assigned_to: ANDREA, status: 'pending',
      description: 'Sustituir cuadro antiguo por uno nuevo con 2 diferenciales y 8 magnetotérmicos. El local abre a las 6:00: empezar a partir de las 14:00.',
      scheduled_date: ymd(1), created_at: ago(1440),
    },
    {
      ...base, id: order(4), title: 'Reparación de humedades en fachada', client_name: 'Vicente Arnau Ortells',
      address: 'C/ Mayor, 7 · Vila-real', assigned_to: JAVIER, status: 'pending',
      description: 'Picado de revoco afectado, impermeabilización y enlucido. Revisar canalón antes de empezar.',
      scheduled_date: ymd(2), created_at: ago(1440),
    },
    {
      ...base, id: order(5), title: 'Medición y presupuesto de cocina', client_name: 'Hnos. Tena Rubio',
      address: 'C/ Mestre Serrano, 3 · El Grau de Castelló', assigned_to: null, status: 'pending',
      description: 'Visita para tomar medidas de cocina de 9 m². Sin asignar.', scheduled_date: ymd(4), created_at: ago(300),
    },
    {
      ...base, id: order(6), title: 'Cambio de grifería y termo eléctrico', client_name: 'Apartamentos Benicàssim Playa',
      address: 'Pg. Marítim, 33 · Benicàssim', assigned_to: MARCOS, status: 'completed',
      description: 'Sustitución del termo de 80 L y de dos grifos monomando de lavabo. Probado sin fugas.',
      hours_worked: 4.5, scheduled_date: ymd(-2), created_at: ago(6 * 1440), completed_at: at(2, 13, 5),
      photo_urls: [DEMO_PHOTOS.heater], work_notes: 'Termo y grifos cambiados. Probado 30 min sin fugas. El cliente da el visto bueno.',
    },
    {
      ...base, id: order(7), title: 'Revisión de instalación y boletín eléctrico', client_name: 'Mª José Collado Barrachina',
      address: 'C/ Gaibiel, 3 · Almassora', assigned_to: ANDREA, status: 'completed',
      description: 'Revisión completa, sustitución de 2 diferenciales y emisión de certificado de instalación.',
      hours_worked: 3, scheduled_date: ymd(-3), created_at: ago(7 * 1440), completed_at: at(3, 12, 35),
      photo_urls: [DEMO_PHOTOS.panel], work_notes: 'Cambiados 2 diferenciales. Mediciones de aislamiento correctas. Boletín entregado.',
    },
    {
      ...base, id: order(8), title: 'Pintura de oficina (120 m²)', client_name: 'Asesoría Gestiona Plana S.L.',
      address: 'C/ Herrero, 15, 1º · Castellón', assigned_to: JAVIER, status: 'completed',
      description: 'Dos manos de plástica blanca mate en paredes y techos. Protección de mobiliario y limpieza final.',
      hours_worked: 14, scheduled_date: ymd(-5), created_at: ago(9 * 1440), completed_at: at(4, 15, 45),
      photo_urls: [DEMO_PHOTOS.paint], work_notes: 'Dos manos en paredes y techos. Mobiliario protegido y limpieza final hecha.',
    },
    {
      ...base, id: order(9), title: 'Cambio de mecanismos y punto de luz', client_name: 'Pilar Monfort Ballester',
      address: 'C/ Ruiz Zorrilla, 9, 2º · Castellón', assigned_to: ANDREA, status: 'completed',
      description: 'Sustituir 6 enchufes y 4 interruptores del salón y añadir un punto de luz en la terraza.',
      work_notes: 'Mecanismos cambiados y punto de luz instalado con caja estanca. Todo probado.',
      hours_worked: 2.5, scheduled_date: ymd(0), created_at: ago(2 * 1440), completed_at: ago(95),
      photo_urls: [DEMO_PHOTOS.panel],
    },
  ];

  // --- Inventario (cantidades iniciales; los consumos se descuentan abajo) ----------
  const inventory: InventoryItem[] = [
    { id: item(1), name: 'Cemento cola C2TE gris (saco 25 kg)', sku: 'CEM-C2TE-25', quantity: 40, min_stock_alert: 10, unit: 'saco', supplier: 'Materiales Plana S.A.', unit_cost: 9.8 },
    { id: item(2), name: 'Porcelánico gris 60x60 rectificado', sku: 'POR-6060-GR', quantity: 85, min_stock_alert: 20, unit: 'm²', supplier: 'Cerámicas del Mijares', unit_cost: 18.5 },
    { id: item(3), name: 'Plato de ducha resina 120x80 blanco', sku: 'PLA-DUC-12080', quantity: 3, min_stock_alert: 1, unit: 'ud', supplier: 'Cerámicas del Mijares', unit_cost: 189.0 },
    { id: item(4), name: 'Tubo multicapa Ø16 mm', sku: 'TUB-MC-16', quantity: 150, min_stock_alert: 50, unit: 'm', supplier: 'Suministros Fontanería Grau', unit_cost: 1.35 },
    { id: item(5), name: 'Tubo PVC bajante Ø110 mm (barra 3 m)', sku: 'PVC-BAJ-110', quantity: 12, min_stock_alert: 4, unit: 'ud', supplier: 'Suministros Fontanería Grau', unit_cost: 14.2 },
    { id: item(6), name: 'Cable 2,5 mm² libre de halógenos', sku: 'CAB-25-LH', quantity: 300, min_stock_alert: 100, unit: 'm', supplier: 'Electro Castalia', unit_cost: 0.62 },
    { id: item(7), name: 'Interruptor diferencial 2P 40A 30mA', sku: 'DIF-40-30', quantity: 4, min_stock_alert: 3, unit: 'ud', supplier: 'Electro Castalia', unit_cost: 38.9 },
    { id: item(8), name: 'Pintura plástica blanca mate (cubo 15 L)', sku: 'PIN-BLA-15', quantity: 8, min_stock_alert: 4, unit: 'ud', supplier: 'Pinturas Maestrat', unit_cost: 42.0 },
    { id: item(9), name: 'Silicona sanitaria blanca 300 ml', sku: 'SIL-SAN-BL', quantity: 6, min_stock_alert: 12, unit: 'ud', supplier: 'Materiales Plana S.A.', unit_cost: 4.1 },
    { id: item(10), name: 'Termo eléctrico 80 L', sku: 'TER-80L', quantity: 1, min_stock_alert: 1, unit: 'ud', supplier: 'Suministros Fontanería Grau', unit_cost: 215.0 },
    { id: item(11), name: 'Grifo monomando de lavabo', sku: 'GRI-MON-LAV', quantity: 5, min_stock_alert: 2, unit: 'ud', supplier: 'Suministros Fontanería Grau', unit_cost: 36.5 },
    { id: item(12), name: 'Masilla de juntas gris (saco 5 kg)', sku: 'MAS-JUN-5', quantity: 14, min_stock_alert: 5, unit: 'saco', supplier: 'Materiales Plana S.A.', unit_cost: 7.25 },
  ];

  const mv = (n: number, itemN: number, orderN: number, user: string, qty: number, minutesAgo: number): DemoMovement => ({
    id: `demo-mv-${n}`, item_id: item(itemN), work_order_id: order(orderN), user_id: user, quantity_used: qty, created_at: ago(minutesAgo),
  });
  const movements: DemoMovement[] = [
    mv(1, 8, 8, JAVIER, 5, 5 * 1440),
    mv(2, 10, 6, MARCOS, 1, 2 * 1440),
    mv(3, 11, 6, MARCOS, 2, 2 * 1440),
    mv(4, 9, 6, MARCOS, 2, 2 * 1440),
    mv(5, 7, 7, ANDREA, 2, 3 * 1440),
    mv(6, 6, 7, ANDREA, 25, 3 * 1440),
    mv(7, 1, 1, JAVIER, 6, 1440),
    mv(8, 2, 1, JAVIER, 9.5, 1440),
    mv(9, 3, 1, JAVIER, 1, 1440),
    mv(10, 9, 1, JAVIER, 1, 120),
    mv(11, 5, 2, MARCOS, 3, 1440),
    mv(12, 6, 9, ANDREA, 12, 100),
  ];
  for (const m of movements) {
    const it = inventory.find((i) => i.id === m.item_id)!;
    it.quantity -= m.quantity_used;
  }

  return {
    company: { id: COMPANY_ID, name: 'Reformas Castellón S.L.', logo_url: null, primary_color: '#EA580C', tax_id: 'B12345678', weekly_hours: 40 },
    profiles: [
      { id: DEMO_ADMIN, company_id: COMPANY_ID, full_name: 'Laura Ferrer Monfort', role: 'admin', active: true, email: 'admin@reformascastellon.test', hourly_rate: null },
      { id: JAVIER, company_id: COMPANY_ID, full_name: 'Javier Beltrán Ribes', role: 'employee', active: true, email: 'javier@reformascastellon.test', hourly_rate: 18.5 },
      { id: MARCOS, company_id: COMPANY_ID, full_name: 'Marcos Gil Safont', role: 'employee', active: true, email: 'marcos@reformascastellon.test', hourly_rate: 17 },
      { id: ANDREA, company_id: COMPANY_ID, full_name: 'Andrea Vicent Llorens', role: 'employee', active: true, email: 'andrea@reformascastellon.test', hourly_rate: 17.5 },
    ],
    entries,
    orders,
    inventory,
    movements,
  };
}
