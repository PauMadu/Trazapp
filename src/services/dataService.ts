// =============================================================================
//  CAPA DE DATOS · src/services/dataService.ts
// -----------------------------------------------------------------------------
//  Un único contrato (DataService) con dos implementaciones intercambiables:
//
//    · SupabaseService  → producción. Postgres en la UE; los permisos los impone
//                          RLS en la base de datos, no el frontend.
//    · DemoService      → presentación comercial. Datos realistas en memoria con
//                          las MISMAS reglas que RLS y los triggers, y un botón
//                          flotante para alternar Gerente ⇄ Trabajador al instante.
//
//  Selección automática al arrancar:
//    VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY definidas → Supabase
//    falta alguna (o la URL lleva ?demo)                 → Demo
// =============================================================================
import type {
  Company, CompanyPatch, Coords, EntriesQuery, InventoryInput, InventoryItem, MaterialUsage, NewEmployeeInput,
  SessionData, TeamMember, TeamMemberPatch, TimeEntry, WorkOrder, WorkOrderAdminPatch, WorkOrderInput, WorkOrderPatch,
} from '../types/database';
import { DemoService } from './demo/DemoService';

// =============================================================================
//  1. CONTRATO ABSTRACTO
// -----------------------------------------------------------------------------
//  La UI solo conoce esta interfaz (vía useApp().service). Ninguna pantalla
//  importa supabase-js ni los datos de demo directamente.
// =============================================================================
export interface DataService {
  readonly mode: 'demo' | 'supabase';

  // Sesión ---------------------------------------------------------------------
  getSession(): Promise<SessionData | null>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  /** Se invoca cuando cambia el usuario (login/logout o cambio de rol en demo). */
  onAuthChange(cb: () => void): () => void;

  // Fichaje --------------------------------------------------------------------
  /** Fichajes propios desde `since` + cualquier jornada abierta. Orden: más reciente primero. */
  listMyEntriesSince(since: Date): Promise<TimeEntry[]>;
  clockIn(coords: Coords | null): Promise<void>;
  startBreak(entryId: string): Promise<void>;
  endBreak(entryId: string): Promise<void>;
  clockOut(entryId: string): Promise<void>;

  // Partes -----------------------------------------------------------------------
  listMyOpenOrders(): Promise<WorkOrder[]>;
  getOrder(id: string): Promise<WorkOrder>;
  updateOrder(id: string, patch: WorkOrderPatch): Promise<WorkOrder>;
  uploadOrderPhoto(order: WorkOrder, image: Blob): Promise<WorkOrder>;
  /** Ruta de Storage → URL visualizable (firmada en producción). */
  getPhotoUrls(paths: string[]): Promise<Record<string, string>>;
  listOrderMaterials(orderId: string): Promise<MaterialUsage[]>;
  addMaterial(orderId: string, itemId: string, quantity: number): Promise<void>;

  // Material ---------------------------------------------------------------------
  listInventory(): Promise<InventoryItem[]>;

  // ============ Panel de administración (solo rol admin; RLS lo impone) ============

  // Equipo y empresa
  listTeam(): Promise<TeamMember[]>;
  createEmployee(input: NewEmployeeInput): Promise<void>;
  updateTeamMember(id: string, patch: TeamMemberPatch): Promise<void>;
  updateCompany(patch: CompanyPatch): Promise<Company>;
  /** Sube el logo al bucket público `branding` y devuelve su URL. */
  uploadCompanyLogo(image: Blob, ext: string): Promise<string>;

  // Control horario
  listCompanyEntries(q: EntriesQuery): Promise<TimeEntry[]>;

  // Partes
  /** Abiertos + completados desde `completedSince`. */
  listOrders(completedSince: Date): Promise<WorkOrder[]>;
  createOrder(input: WorkOrderInput): Promise<WorkOrder>;
  updateOrderAdmin(id: string, patch: WorkOrderAdminPatch): Promise<WorkOrder>;
  deleteOrder(id: string): Promise<void>;

  // Inventario
  createItem(input: InventoryInput): Promise<InventoryItem>;
  updateItem(id: string, patch: Partial<InventoryInput>): Promise<InventoryItem>;
  deleteItem(id: string): Promise<void>;
  /** Entrada de mercancía: movimiento negativo (suma stock) con trazabilidad. */
  restockItem(id: string, quantity: number, notes: string | null): Promise<void>;
}


// =============================================================================
//  2. DETECCIÓN DEL MODO
// =============================================================================

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL?.trim();
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

/** `?demo` fuerza la demo aunque haya credenciales (enseñar sin tocar datos reales). */
const forceDemo = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('demo');

/** Build de demo de un solo archivo: constante en compilación, así supabase-js ni se empaqueta. */
const DEMO_BUILD = import.meta.env.VITE_ARTIFACT === 'true';

export const hasSupabaseCredentials = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
export const isDemoMode = DEMO_BUILD || forceDemo || !hasSupabaseCredentials;

if (isDemoMode && import.meta.env.DEV) {
  console.info(
    `[Trazapp] Modo DEMO (${forceDemo ? 'forzado con ?demo' : 'sin VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY'}). Datos en memoria.`,
  );
}


// =============================================================================
//  3. INSTANCIA
// =============================================================================

/**
 * Instancia de demo, o null en producción. La usa el botón flotante
 * (components/demo/DemoSwitcher) para cambiar de rol y de marca.
 */
export const demoService: DemoService | null = isDemoMode ? new DemoService() : null;

let instance: Promise<DataService> | null = null;

/**
 * Punto de entrada único. supabase-js (~60 % del peso de la app) se descarga
 * bajo demanda: en modo demo ni siquiera se pide al servidor.
 */
export function loadDataService(): Promise<DataService> {
  instance ??= DEMO_BUILD || demoService
    ? Promise.resolve(demoService!)
    : import('./supabase/SupabaseService').then(({ SupabaseService }) => new SupabaseService(SUPABASE_URL!, SUPABASE_ANON_KEY!));
  return instance;
}
