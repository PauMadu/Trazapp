import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { DataService } from '../dataService';
import { FunctionsHttpError } from '@supabase/supabase-js';
import type {
  Database,
  Company, CompanyPatch, Coords, EntriesQuery, InventoryInput, InventoryItem, MaterialUsage, NewEmployeeInput, Profile,
  SessionData, TeamMember, TeamMemberPatch, TimeEntry, WorkOrder, WorkOrderAdminPatch, WorkOrderInput, WorkOrderPatch,
} from '../../types/database';

const PHOTO_BUCKET = 'work-files';
const BRANDING_BUCKET = 'branding';
const ORDER_COLUMNS =
  'id, title, client_name, address, assigned_to, status, description, work_notes, scheduled_date, hours_worked, photo_urls, completed_at, created_at';
const COMPANY_COLUMNS = 'id, name, logo_url, primary_color, tax_id, weekly_hours';
// Coste y proveedor no se leen de la tabla: solo el gerente, por la vista inventory_costs.
const ITEM_COLUMNS = 'id, name, sku, quantity, min_stock_alert, unit';
const ENTRY_COLUMNS =
  'id, user_id, clock_in, clock_out, status, lat, lng, notes, time_breaks(id, time_entry_id, started_at, ended_at)';
const PAGE = 1000; // límite de filas por petición de PostgREST en Supabase

/** Lanza el error de PostgREST/Storage si lo hay (los mensajes de los triggers ya vienen en español). */
function check<T>(res: { data: T; error: unknown }): T {
  if (res.error) throw res.error;
  return res.data;
}

const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));

const mapCompany = (r: Record<string, unknown>): Company => ({
  ...(r as unknown as Company),
  weekly_hours: Number(r.weekly_hours ?? 40),
});

const mapItem = (r: Record<string, unknown>): InventoryItem => ({
  ...(r as unknown as InventoryItem),
  quantity: Number(r.quantity),
  min_stock_alert: Number(r.min_stock_alert),
  supplier: (r.supplier as string | null | undefined) ?? null,
  unit_cost: num(r.unit_cost),
});

const mapEntry = (r: TimeEntry): TimeEntry => ({ ...r, time_breaks: r.time_breaks ?? [] });

/** Descarga todas las páginas de una consulta (PostgREST corta en 1000 filas). */
async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) throw error;
    out.push(...(data ?? []));
    if (!data || data.length < PAGE) return out;
  }
}

function mapOrder(r: Record<string, unknown>): WorkOrder {
  return {
    ...(r as unknown as WorkOrder),
    hours_worked: num(r.hours_worked),
    photo_urls: (r.photo_urls as string[] | null) ?? [],
  };
}

export class SupabaseService implements DataService {
  readonly mode = 'supabase' as const;
  private sb: SupabaseClient<Database>;
  private session: SessionData | null = null;

  constructor(url: string, anonKey: string) {
    this.sb = createClient<Database>(url, anonKey, {
      auth: { persistSession: true, autoRefreshToken: true },
    });
  }

  private get me(): SessionData {
    if (!this.session) throw new Error('Sesión caducada. Vuelve a iniciar sesión.');
    return this.session;
  }

  // Sesión ---------------------------------------------------------------------

  async getSession(): Promise<SessionData | null> {
    const { data } = await this.sb.auth.getSession();
    const uid = data.session?.user.id;
    if (!uid) {
      this.session = null;
      return null;
    }
    const profile = check(
      await this.sb.from('profiles').select('id, company_id, full_name, role, active').eq('id', uid).maybeSingle(),
    ) as Profile | null;
    if (!profile || !profile.active) {
      await this.sb.auth.signOut();
      throw new Error('Tu usuario está desactivado o no pertenece a ninguna empresa. Habla con tu responsable.');
    }
    const company = mapCompany(
      check(await this.sb.from('companies').select(COMPANY_COLUMNS).eq('id', profile.company_id).single()) as Record<string, unknown>,
    );
    this.session = { profile, company };
    return this.session;
  }

  async signIn(email: string, password: string) {
    const { error } = await this.sb.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw error;
  }

  async signOut() {
    await this.sb.auth.signOut();
    this.session = null;
  }

  onAuthChange(cb: () => void) {
    const { data } = this.sb.auth.onAuthStateChange((event) => {
      // setTimeout: no se deben lanzar consultas dentro del propio callback de supabase-js.
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') setTimeout(cb, 0);
    });
    return () => data.subscription.unsubscribe();
  }

  // Fichaje --------------------------------------------------------------------

  async listMyEntriesSince(since: Date): Promise<TimeEntry[]> {
    const rows = check(
      await this.sb
        .from('time_entries')
        .select(ENTRY_COLUMNS)
        .eq('user_id', this.me.profile.id)
        .or(`clock_in.gte."${since.toISOString()}",status.neq.finished`)
        .order('clock_in', { ascending: false }),
    ) as TimeEntry[];
    return rows.map(mapEntry);
  }

  async clockIn(coords: Coords | null) {
    // La hora la fija el servidor (trigger time_entries_guard).
    check(await this.sb.from('time_entries').insert({ lat: coords?.lat ?? null, lng: coords?.lng ?? null }));
  }

  async startBreak(entryId: string) {
    check(await this.sb.from('time_breaks').insert({ time_entry_id: entryId }));
  }

  async endBreak(entryId: string) {
    check(
      await this.sb
        .from('time_breaks')
        .update({ ended_at: new Date().toISOString() }) // el servidor lo sustituye por now()
        .eq('time_entry_id', entryId)
        .is('ended_at', null),
    );
  }

  async clockOut(entryId: string) {
    check(
      await this.sb
        .from('time_entries')
        .update({ status: 'finished', clock_out: new Date().toISOString() }) // ídem
        .eq('id', entryId),
    );
  }

  // Partes -----------------------------------------------------------------------

  async listMyOpenOrders(): Promise<WorkOrder[]> {
    const rows = check(
      await this.sb
        .from('work_orders')
        .select(ORDER_COLUMNS)
        .eq('assigned_to', this.me.profile.id)
        .in('status', ['pending', 'in_progress'])
        .order('scheduled_date', { ascending: true, nullsFirst: false })
        .order('created_at', { ascending: true }),
    ) as Record<string, unknown>[];
    return rows.map(mapOrder);
  }

  async getOrder(id: string): Promise<WorkOrder> {
    return mapOrder(check(await this.sb.from('work_orders').select(ORDER_COLUMNS).eq('id', id).single()) as Record<string, unknown>);
  }

  async updateOrder(id: string, patch: WorkOrderPatch): Promise<WorkOrder> {
    const row = check(
      await this.sb.from('work_orders').update(patch).eq('id', id).select(ORDER_COLUMNS).maybeSingle(),
    );
    // RLS devuelve 0 filas (no error) si el parte ya se cerró o no es tuyo.
    if (!row) throw new Error('No se pudo guardar: el parte ya está cerrado o no está asignado a ti.');
    return mapOrder(row);
  }

  async uploadOrderPhoto(order: WorkOrder, image: Blob): Promise<WorkOrder> {
    const path = `${this.me.company.id}/${order.id}/${Date.now()}.jpg`;
    check(await this.sb.storage.from(PHOTO_BUCKET).upload(path, image, { contentType: 'image/jpeg' }));
    const row = check(
      await this.sb
        .from('work_orders')
        .update({ photo_urls: [...order.photo_urls, path] })
        .eq('id', order.id)
        .select(ORDER_COLUMNS)
        .maybeSingle(),
    );
    if (!row) {
      await this.sb.storage.from(PHOTO_BUCKET).remove([path]);
      throw new Error('No se pudo adjuntar la foto: el parte ya está cerrado.');
    }
    return mapOrder(row);
  }

  async getPhotoUrls(paths: string[]): Promise<Record<string, string>> {
    if (paths.length === 0) return {};
    const signed = check(await this.sb.storage.from(PHOTO_BUCKET).createSignedUrls(paths, 60 * 60));
    const out: Record<string, string> = {};
    for (const s of signed ?? []) if (s.path && s.signedUrl) out[s.path] = s.signedUrl;
    return out;
  }

  async listOrderMaterials(orderId: string): Promise<MaterialUsage[]> {
    const rows = check(
      await this.sb
        .from('stock_movements')
        .select('id, item_id, quantity_used, created_at, inventory_items(name, unit)')
        .eq('work_order_id', orderId)
        .order('created_at', { ascending: false }),
    ) as unknown as Array<{
      id: string; item_id: string; quantity_used: number; created_at: string;
      inventory_items: { name: string; unit: string } | null;
    }>;
    return rows.map((r) => ({
      id: r.id,
      item_id: r.item_id,
      item_name: r.inventory_items?.name ?? 'Material',
      unit: r.inventory_items?.unit ?? 'ud',
      quantity_used: Number(r.quantity_used),
      created_at: r.created_at,
    }));
  }

  async addMaterial(orderId: string, itemId: string, quantity: number) {
    // El trigger apply_stock_movement descuenta el stock en la misma transacción.
    check(
      await this.sb.from('stock_movements').insert({ work_order_id: orderId, item_id: itemId, quantity_used: quantity }),
    );
  }

  // Material ---------------------------------------------------------------------

  async listInventory(): Promise<InventoryItem[]> {
    const rows = await fetchAll<Record<string, unknown>>((from, to) =>
      this.sb.from('inventory_items').select(ITEM_COLUMNS).order('name').order('id').range(from, to),
    );
    return this.withCosts(rows.map(mapItem));
  }

  /** Añade coste y proveedor (solo el gerente puede leerlos). */
  private async withCosts(items: InventoryItem[]): Promise<InventoryItem[]> {
    if (this.me.profile.role !== 'admin' || items.length === 0) return items;
    const costs =
      items.length === 1
        ? check(await this.sb.from('inventory_costs').select('id, supplier, unit_cost').eq('id', items[0].id))
        : await fetchAll<{ id: string; supplier: string | null; unit_cost: unknown }>((from, to) =>
            this.sb.from('inventory_costs').select('id, supplier, unit_cost').order('id').range(from, to),
          );
    const byId = new Map((costs ?? []).map((c) => [c.id, c]));
    return items.map((i) => {
      const c = byId.get(i.id);
      return c ? { ...i, supplier: c.supplier, unit_cost: num(c.unit_cost) } : i;
    });
  }

  // ======================= Panel de administración =======================

  async listTeam(): Promise<TeamMember[]> {
    const rows = check(
      await this.sb
        .from('profiles')
        .select('id, company_id, full_name, role, active, email, hourly_rate')
        .eq('company_id', this.me.company.id)
        .order('full_name'),
    ) as Record<string, unknown>[];
    return rows.map((r) => ({ ...(r as unknown as TeamMember), hourly_rate: num(r.hourly_rate) }));
  }

  async createEmployee(input: NewEmployeeInput) {
    const { error } = await this.sb.functions.invoke('create-employee', { body: input });
    if (!error) return;
    if (error instanceof FunctionsHttpError) {
      const body = (await error.context.json().catch(() => null)) as { error?: string } | null;
      throw new Error(body?.error ?? 'No se pudo dar de alta al empleado.');
    }
    throw new Error('No se pudo contactar con el servicio de altas. ¿Está desplegada la función create-employee?');
  }

  async updateTeamMember(id: string, patch: TeamMemberPatch) {
    const row = check(await this.sb.from('profiles').update(patch).eq('id', id).select('id').maybeSingle());
    if (!row) throw new Error('No se encontró el empleado.');
  }

  async updateCompany(patch: CompanyPatch): Promise<Company> {
    const company = mapCompany(
      check(
        await this.sb.from('companies').update(patch).eq('id', this.me.company.id).select(COMPANY_COLUMNS).single(),
      ) as Record<string, unknown>,
    );
    this.session = { ...this.me, company };
    return company;
  }

  async uploadCompanyLogo(image: Blob, ext: string): Promise<string> {
    // Nombre único: evita que navegadores y CDN sigan mostrando el logo anterior.
    const path = `${this.me.company.id}/logo-${Date.now()}.${ext}`;
    check(await this.sb.storage.from(BRANDING_BUCKET).upload(path, image, { contentType: image.type || undefined }));
    return this.sb.storage.from(BRANDING_BUCKET).getPublicUrl(path).data.publicUrl;
  }

  async listCompanyEntries({ from, to, userId, includeOpen }: EntriesQuery): Promise<TimeEntry[]> {
    const rows = await fetchAll<TimeEntry>((a, b) => {
      let q = this.sb.from('time_entries').select(ENTRY_COLUMNS);
      q = includeOpen
        ? q.or(`and(clock_in.gte."${from.toISOString()}",clock_in.lt."${to.toISOString()}"),status.neq.finished`)
        : q.gte('clock_in', from.toISOString()).lt('clock_in', to.toISOString());
      if (userId) q = q.eq('user_id', userId);
      return q.order('clock_in', { ascending: false }).order('id').range(a, b) as unknown as PromiseLike<{
        data: TimeEntry[] | null; error: unknown;
      }>;
    });
    return rows.map(mapEntry);
  }

  async listOrders(completedSince: Date): Promise<WorkOrder[]> {
    const rows = await fetchAll<Record<string, unknown>>((a, b) =>
      this.sb
        .from('work_orders')
        .select(ORDER_COLUMNS)
        .or(`status.neq.completed,completed_at.gte."${completedSince.toISOString()}"`)
        .order('created_at', { ascending: false })
        .order('id')
        .range(a, b),
    );
    return rows.map(mapOrder);
  }

  async createOrder(input: WorkOrderInput): Promise<WorkOrder> {
    return mapOrder(
      check(await this.sb.from('work_orders').insert(input).select(ORDER_COLUMNS).single()) as Record<string, unknown>,
    );
  }

  async updateOrderAdmin(id: string, patch: WorkOrderAdminPatch): Promise<WorkOrder> {
    const row = check(await this.sb.from('work_orders').update(patch).eq('id', id).select(ORDER_COLUMNS).maybeSingle());
    if (!row) throw new Error('No se encontró el parte.');
    return mapOrder(row as Record<string, unknown>);
  }

  async deleteOrder(id: string) {
    check(await this.sb.from('work_orders').delete().eq('id', id));
  }

  async createItem(input: InventoryInput): Promise<InventoryItem> {
    const row = check(await this.sb.from('inventory_items').insert(input).select(ITEM_COLUMNS).single());
    return (await this.withCosts([mapItem(row as Record<string, unknown>)]))[0];
  }

  async updateItem(id: string, patch: Partial<InventoryInput>): Promise<InventoryItem> {
    const row = check(await this.sb.from('inventory_items').update(patch).eq('id', id).select(ITEM_COLUMNS).maybeSingle());
    if (!row) throw new Error('No se encontró el producto.');
    return (await this.withCosts([mapItem(row as Record<string, unknown>)]))[0];
  }

  async deleteItem(id: string) {
    check(await this.sb.from('inventory_items').delete().eq('id', id));
  }

  async restockItem(id: string, quantity: number, notes: string | null) {
    // quantity_used negativo = entrada; el trigger suma al stock.
    check(await this.sb.from('stock_movements').insert({ item_id: id, quantity_used: -quantity, notes }));
  }
}
