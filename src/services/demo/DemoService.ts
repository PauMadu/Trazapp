import type { DataService } from '../types';
import type {
  Company, Coords, InventoryItem, MaterialUsage, Profile, SessionData, TimeEntry, WorkOrder, WorkOrderPatch,
} from '../../lib/types';
import { uuid } from '../../lib/ids';
import { createDemoState, JAVIER, type DemoState } from './demoData';

/** Latencia simulada: suficiente para ver los estados de carga, sin hacer lenta la demo. */
const delay = (ms = 120) => new Promise((r) => setTimeout(r, ms));
const clone = <T,>(v: T): T => structuredClone(v);
const nowIso = () => new Date().toISOString();

/**
 * Implementación en memoria. Reproduce las MISMAS reglas que imponen RLS y los
 * triggers de la base de datos, para que la demo se comporte como producción.
 * Al recargar la página se reinicia (ideal para enseñarla varias veces).
 */
export class DemoService implements DataService {
  readonly mode = 'demo' as const;
  private state: DemoState = createDemoState();
  private userId = JAVIER;
  private listeners = new Set<() => void>();

  private emit() {
    this.listeners.forEach((cb) => cb());
  }

  private get me(): Profile {
    return this.state.profiles.find((p) => p.id === this.userId)!;
  }

  // --- Controles exclusivos de la demo (botón flotante) ---------------------------

  getDemoUsers(): Profile[] {
    return clone(this.state.profiles);
  }

  get activeUserId() {
    return this.userId;
  }

  setActiveUser(id: string) {
    this.userId = id;
    this.emit();
  }

  updateBranding(patch: Partial<Pick<Company, 'name' | 'primary_color' | 'logo_url'>>) {
    Object.assign(this.state.company, patch);
    this.emit();
  }

  reset() {
    this.state = createDemoState();
    this.emit();
  }

  // --- Sesión -------------------------------------------------------------------------

  async getSession(): Promise<SessionData | null> {
    await delay(60);
    return { profile: clone(this.me), company: clone(this.state.company) };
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

  private ownOrder(id: string) {
    const o = this.state.orders.find((x) => x.id === id && x.assigned_to === this.userId);
    if (!o) throw new Error('Parte no encontrado o no asignado a ti.');
    return o;
  }

  private ownOpenOrder(id: string) {
    const o = this.ownOrder(id);
    if (o.status === 'completed') throw new Error('El parte ya está cerrado y no se puede modificar.');
    return o;
  }

  private static toPublic({ completed_at: _c, ...o }: DemoState['orders'][number]): WorkOrder {
    return clone(o);
  }

  async listMyOpenOrders(): Promise<WorkOrder[]> {
    await delay();
    return this.state.orders
      .filter((o) => o.assigned_to === this.userId && o.status !== 'completed')
      .sort((a, b) => (a.scheduled_date ?? '9999').localeCompare(b.scheduled_date ?? '9999'))
      .map(DemoService.toPublic);
  }

  async getOrder(id: string): Promise<WorkOrder> {
    await delay(60);
    return DemoService.toPublic(this.ownOrder(id));
  }

  async updateOrder(id: string, patch: WorkOrderPatch): Promise<WorkOrder> {
    await delay();
    const o = this.ownOpenOrder(id);
    Object.assign(o, patch);
    if (patch.status === 'completed') o.completed_at = nowIso();
    return DemoService.toPublic(o);
  }

  async uploadOrderPhoto(order: WorkOrder, image: Blob): Promise<WorkOrder> {
    await delay(300);
    const o = this.ownOpenOrder(order.id);
    o.photo_urls.push(URL.createObjectURL(image)); // en demo la "ruta" es una URL local
    return DemoService.toPublic(o);
  }

  async getPhotoUrls(paths: string[]): Promise<Record<string, string>> {
    return Object.fromEntries(paths.map((p) => [p, p]));
  }

  async listOrderMaterials(orderId: string): Promise<MaterialUsage[]> {
    await delay();
    return this.state.movements
      .filter((m) => m.work_order_id === orderId && m.user_id === this.userId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((m) => {
        const it = this.state.inventory.find((i) => i.id === m.item_id)!;
        return { id: m.id, item_id: m.item_id, item_name: it.name, unit: it.unit, quantity_used: m.quantity_used, created_at: m.created_at };
      });
  }

  async addMaterial(orderId: string, itemId: string, quantity: number) {
    await delay();
    this.ownOpenOrder(orderId);
    if (!(quantity > 0)) throw new Error('La cantidad debe ser mayor que cero.');
    const it = this.state.inventory.find((i) => i.id === itemId);
    if (!it) throw new Error('Material no encontrado.');
    this.state.movements.push({
      id: uuid(), item_id: itemId, work_order_id: orderId, user_id: this.userId, quantity_used: quantity, created_at: nowIso(),
    });
    it.quantity = Math.round((it.quantity - quantity) * 100) / 100;
  }

  // --- Material ---------------------------------------------------------------------------

  async listInventory(): Promise<InventoryItem[]> {
    await delay();
    return clone([...this.state.inventory].sort((a, b) => a.name.localeCompare(b.name, 'es')));
  }
}
