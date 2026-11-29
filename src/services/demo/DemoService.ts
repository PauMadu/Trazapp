import type { DataService } from '../dataService';
import type {
  Company, CompanyPatch, Coords, EntriesQuery, InventoryInput, InventoryItem, MaterialUsage, NewEmployeeInput,
  SessionData, TeamMember, TeamMemberPatch, TimeEntry, WorkOrder, WorkOrderAdminPatch, WorkOrderInput, WorkOrderPatch,
} from '../../types/database';
import { uuid } from '../../lib/ids';
import { createDemoState, JAVIER, type DemoState } from './demoData';

/** Latencia simulada: suficiente para ver los estados de carga, sin hacer lenta la demo. */
const delay = (ms = 120) => new Promise((r) => setTimeout(r, ms));
const clone = <T,>(v: T): T => structuredClone(v);
const nowIso = () => new Date().toISOString();
const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Implementación en memoria. Reproduce las MISMAS reglas que imponen RLS y los
 * triggers de la base de datos, para que la demo se comporte como producción.
 * Al recargar la página se reinicia (ideal para enseñarla varias veces).
 */
export class DemoService implements DataService {
  readonly mode = 'demo' as const;
  private state: DemoState = createDemoState();
  private userId = JAVIER;
  private lastEmployeeId = JAVIER;
  private listeners = new Set<() => void>();

  private emit() {
    this.listeners.forEach((cb) => cb());
  }

  private get me(): TeamMember {
    return this.state.profiles.find((p) => p.id === this.userId)!;
  }

  private get isAdmin() {
    return this.me.role === 'admin';
  }

  private requireAdmin() {
    if (!this.isAdmin) throw new Error('No tienes permiso para realizar esta acción.');
  }

  // --- Controles exclusivos de la demo (botón de demo) -------------------------------

  getDemoUsers(): TeamMember[] {
    return clone(this.state.profiles.filter((p) => p.active));
  }

  get activeUserId() {
    return this.userId;
  }

  setActiveUser(id: string) {
    if (this.state.profiles.find((p) => p.id === id)?.role === 'employee') this.lastEmployeeId = id;
    this.userId = id;
    this.emit();
  }

  /** Un toque: Gerente ⇄ último trabajador visto (por defecto, Javier). */
  toggleRole() {
    const active = this.state.profiles.filter((p) => p.active);
    if (this.isAdmin) {
      const back = active.find((p) => p.id === this.lastEmployeeId) ?? active.find((p) => p.role === 'employee');
      if (back) this.setActiveUser(back.id);
    } else {
      const admin = active.find((p) => p.role === 'admin');
      if (admin) this.setActiveUser(admin.id);
    }
  }

  updateBranding(patch: Partial<Pick<Company, 'name' | 'primary_color' | 'logo_url'>>) {
    Object.assign(this.state.company, patch);
    this.emit();
  }

  reset() {
    this.state = createDemoState();
    if (!this.state.profiles.some((p) => p.id === this.userId)) this.userId = JAVIER;
    this.emit();
  }

  // --- Sesión -------------------------------------------------------------------------

  async getSession(): Promise<SessionData | null> {
    await delay(60);
    const { email: _e, hourly_rate: _h, ...profile } = this.me;
    return { profile: clone(profile), company: clone(this.state.company) };
  }

  async signIn() {}
  async signOut() {}

  onAuthChange(cb: () => void) {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  // --- Fichaje --------------------------------------------------------------------------

  private ownEntry(id: string): TimeEntry {
    const e = this.state.entries.find((x) => x.id === id && x.user_id === this.userId);
    if (!e) throw new Error('Fichaje no encontrado.');
    if (e.status === 'finished') throw new Error('La jornada ya está finalizada.');
    return e;
  }

  async listMyEntriesSince(since: Date): Promise<TimeEntry[]> {
    await delay();
    return clone(
      this.state.entries
        .filter((e) => e.user_id === this.userId && (new Date(e.clock_in) >= since || e.status !== 'finished'))
        .sort((a, b) => b.clock_in.localeCompare(a.clock_in)),
    );
  }

  async clockIn(coords: Coords | null) {
    await delay();
    if (this.state.entries.some((e) => e.user_id === this.userId && e.status !== 'finished')) {
      throw new Error('Ya tienes una jornada abierta.');
    }
    this.state.entries.push({
      id: uuid(), user_id: this.userId, clock_in: nowIso(), clock_out: null, status: 'working',
      lat: coords?.lat ?? null, lng: coords?.lng ?? null, notes: null, time_breaks: [],
    });
  }

  async startBreak(entryId: string) {
    await delay();
    const e = this.ownEntry(entryId);
    if (e.status !== 'working') throw new Error('Solo puedes iniciar una pausa durante una jornada activa');
    e.time_breaks.push({ id: uuid(), time_entry_id: e.id, started_at: nowIso(), ended_at: null });
    e.status = 'paused';
  }

  async endBreak(entryId: string) {
    await delay();
    const e = this.ownEntry(entryId);
    const b = e.time_breaks.find((x) => !x.ended_at);
    if (!b) throw new Error('No hay ninguna pausa abierta.');
    b.ended_at = nowIso();
    e.status = 'working';
  }

  async clockOut(entryId: string) {
    await delay();
    const e = this.ownEntry(entryId);
    const t = nowIso();
    e.time_breaks.forEach((b) => (b.ended_at ??= t));
    e.clock_out = t;
    e.status = 'finished';
  }

  // --- Partes ---------------------------------------------------------------------------

  /** Admin: cualquier parte de la empresa. Empleado: solo los asignados (como RLS). */
  private visibleOrder(id: string) {
    const o = this.state.orders.find((x) => x.id === id && (this.isAdmin || x.assigned_to === this.userId));
    if (!o) throw new Error('Parte no encontrado o no asignado a ti.');
    return o;
  }

  private ownOpenOrder(id: string) {
    const o = this.visibleOrder(id);
    if (!this.isAdmin && o.status === 'completed') throw new Error('El parte ya está cerrado y no se puede modificar.');
    return o;
  }

  async listMyOpenOrders(): Promise<WorkOrder[]> {
    await delay();
    return clone(
      this.state.orders
        .filter((o) => o.assigned_to === this.userId && o.status !== 'completed')
        .sort((a, b) => (a.scheduled_date ?? '9999').localeCompare(b.scheduled_date ?? '9999')),
    );
  }

  async getOrder(id: string): Promise<WorkOrder> {
    await delay(60);
    return clone(this.visibleOrder(id));
  }

  async updateOrder(id: string, patch: WorkOrderPatch): Promise<WorkOrder> {
    await delay();
    const o = this.ownOpenOrder(id);
    if (patch.status && patch.status !== o.status) o.completed_at = patch.status === 'completed' ? nowIso() : null;
    Object.assign(o, patch);
    return clone(o);
  }

  async uploadOrderPhoto(order: WorkOrder, image: Blob): Promise<WorkOrder> {
    await delay(300);
    const o = this.ownOpenOrder(order.id);
    o.photo_urls.push(URL.createObjectURL(image)); // en demo la "ruta" es una URL local
    return clone(o);
  }

  async getPhotoUrls(paths: string[]): Promise<Record<string, string>> {
    return Object.fromEntries(paths.map((p) => [p, p]));
  }

  async listOrderMaterials(orderId: string): Promise<MaterialUsage[]> {
    await delay();
    return this.state.movements
      .filter((m) => m.work_order_id === orderId && (this.isAdmin || m.user_id === this.userId))
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((m) => {
        const it = this.state.inventory.find((i) => i.id === m.item_id)!;
        return { id: m.id, item_id: m.item_id, item_name: it.name, unit: it.unit, quantity_used: m.quantity_used, created_at: m.created_at };
      });
  }

  async addMaterial(orderId: string, itemId: string, quantity: number) {
    await delay();
    const o = this.ownOpenOrder(orderId);
    if (o.status === 'completed') throw new Error('El parte ya está cerrado y no se puede modificar.');
    if (!(quantity > 0)) throw new Error('La cantidad debe ser mayor que cero.');
    const it = this.state.inventory.find((i) => i.id === itemId);
    if (!it) throw new Error('Material no encontrado.');
    this.state.movements.push({
      id: uuid(), item_id: itemId, work_order_id: orderId, user_id: this.userId, quantity_used: quantity, created_at: nowIso(),
    });
    it.quantity = round2(it.quantity - quantity);
  }

  // --- Material ---------------------------------------------------------------------------

  async listInventory(): Promise<InventoryItem[]> {
    await delay();
    return clone([...this.state.inventory].sort((a, b) => a.name.localeCompare(b.name, 'es')));
  }

  // ======================= Panel de administración =======================

  async listTeam(): Promise<TeamMember[]> {
    await delay();
    this.requireAdmin();
    return clone([...this.state.profiles].sort((a, b) => a.full_name.localeCompare(b.full_name, 'es')));
  }

  async createEmployee(input: NewEmployeeInput) {
    await delay(300);
    this.requireAdmin();
    const email = input.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Email no válido');
    if (input.password.length < 8) throw new Error('La contraseña debe tener al menos 8 caracteres');
    if (this.state.profiles.some((p) => p.email === email)) throw new Error('Ya existe un usuario con ese email');
    this.state.profiles.push({
      id: uuid(), company_id: this.state.company.id, full_name: input.full_name.trim(), role: input.role,
      active: true, email, hourly_rate: input.hourly_rate,
    });
  }

  async updateTeamMember(id: string, patch: TeamMemberPatch) {
    await delay();
    this.requireAdmin();
    const p = this.state.profiles.find((x) => x.id === id);
    if (!p) throw new Error('No se encontró el empleado.');
    if (id === this.userId && ((patch.role && patch.role !== 'admin') || patch.active === false)) {
      throw new Error('No puedes quitarte el rol de gerente ni desactivarte a ti mismo');
    }
    Object.assign(p, patch);
  }

  async updateCompany(patch: CompanyPatch): Promise<Company> {
    await delay();
    this.requireAdmin();
    Object.assign(this.state.company, patch);
    this.emit(); // refresca la marca en toda la app
    return clone(this.state.company);
  }

  async uploadCompanyLogo(image: Blob): Promise<string> {
    await delay(250);
    this.requireAdmin();
    return URL.createObjectURL(image);
  }

  async listCompanyEntries({ from, to, userId, includeOpen }: EntriesQuery): Promise<TimeEntry[]> {
    await delay();
    this.requireAdmin();
    return clone(
      this.state.entries
        .filter((e) => {
          const t = new Date(e.clock_in);
          const inRange = t >= from && t < to;
          return (inRange || (includeOpen && e.status !== 'finished')) && (!userId || e.user_id === userId);
        })
        .sort((a, b) => b.clock_in.localeCompare(a.clock_in)),
    );
  }

  async listOrders(completedSince: Date): Promise<WorkOrder[]> {
    await delay();
    this.requireAdmin();
    return clone(
      this.state.orders
        .filter((o) => o.status !== 'completed' || (o.completed_at && new Date(o.completed_at) >= completedSince))
        .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    );
  }

  async createOrder(input: WorkOrderInput): Promise<WorkOrder> {
    await delay();
    this.requireAdmin();
    const o: WorkOrder = {
      ...input, id: uuid(), status: 'pending', work_notes: null, hours_worked: null, photo_urls: [],
      completed_at: null, created_at: nowIso(),
    };
    this.state.orders.push(o);
    return clone(o);
  }

  async updateOrderAdmin(id: string, patch: WorkOrderAdminPatch): Promise<WorkOrder> {
    await delay();
    this.requireAdmin();
    const o = this.visibleOrder(id);
    if (patch.status && patch.status !== o.status) o.completed_at = patch.status === 'completed' ? nowIso() : null;
    Object.assign(o, patch);
    return clone(o);
  }

  async deleteOrder(id: string) {
    await delay();
    this.requireAdmin();
    this.state.orders = this.state.orders.filter((o) => o.id !== id);
    this.state.movements.forEach((m) => {
      if (m.work_order_id === id) m.work_order_id = null; // como ON DELETE SET NULL
    });
  }

  private validateItem(input: Partial<InventoryInput>, exceptId?: string) {
    if (input.sku && this.state.inventory.some((i) => i.sku === input.sku && i.id !== exceptId)) {
      throw new Error('Ya existe otro producto con ese código (SKU).');
    }
  }

  async createItem(input: InventoryInput): Promise<InventoryItem> {
    await delay();
    this.requireAdmin();
    this.validateItem(input);
    const it: InventoryItem = { ...input, id: uuid() };
    this.state.inventory.push(it);
    return clone(it);
  }

  async updateItem(id: string, patch: Partial<InventoryInput>): Promise<InventoryItem> {
    await delay();
    this.requireAdmin();
    const it = this.state.inventory.find((i) => i.id === id);
    if (!it) throw new Error('No se encontró el producto.');
    this.validateItem(patch, id);
    Object.assign(it, patch);
    return clone(it);
  }

  async deleteItem(id: string) {
    await delay();
    this.requireAdmin();
    if (this.state.movements.some((m) => m.item_id === id)) {
      throw new Error('No se puede eliminar: tiene consumos registrados. Ponle stock 0 o cámbiale el nombre.');
    }
    this.state.inventory = this.state.inventory.filter((i) => i.id !== id);
  }

  async restockItem(id: string, quantity: number, notes: string | null) {
    await delay();
    this.requireAdmin();
    if (!(quantity > 0)) throw new Error('La cantidad debe ser mayor que cero.');
    const it = this.state.inventory.find((i) => i.id === id);
    if (!it) throw new Error('No se encontró el producto.');
    this.state.movements.push({
      id: uuid(), item_id: id, work_order_id: null, user_id: this.userId, quantity_used: -quantity, notes, created_at: nowIso(),
    });
    it.quantity = round2(it.quantity + quantity);
  }
}
