import type {
  Company, CompanyPatch, Coords, EntriesQuery, InventoryInput, InventoryItem, MaterialUsage, NewEmployeeInput,
  SessionData, TeamMember, TeamMemberPatch, TimeEntry, WorkOrder, WorkOrderAdminPatch, WorkOrderInput, WorkOrderPatch,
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
