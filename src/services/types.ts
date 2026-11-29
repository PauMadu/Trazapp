import type {
  Coords, InventoryItem, MaterialUsage, SessionData, TimeEntry, WorkOrder, WorkOrderPatch,
} from '../lib/types';

/**
 * Contrato único de acceso a datos. La UI solo habla con esta interfaz; detrás
 * hay dos implementaciones intercambiables:
 *   · SupabaseService → producción (RLS hace cumplir los permisos en la BD).
 *   · DemoService     → datos en memoria con las mismas reglas de negocio.
 */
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
}
