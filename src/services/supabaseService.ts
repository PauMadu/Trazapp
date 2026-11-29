import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { DataService } from './types';
import type {
  Company, Coords, InventoryItem, MaterialUsage, Profile, SessionData, TimeEntry, WorkOrder, WorkOrderPatch,
} from '../lib/types';

const PHOTO_BUCKET = 'work-files';
const ORDER_COLUMNS =
  'id, title, client_name, address, assigned_to, status, description, work_notes, scheduled_date, hours_worked, photo_urls, created_at';

/** Lanza el error de PostgREST/Storage si lo hay (los mensajes de los triggers ya vienen en español). */
function check<T>(res: { data: T; error: unknown }): T {
  if (res.error) throw res.error;
  return res.data;
}

const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));

function mapOrder(r: Record<string, unknown>): WorkOrder {
  return {
    ...(r as unknown as WorkOrder),
    hours_worked: num(r.hours_worked),
    photo_urls: (r.photo_urls as string[] | null) ?? [],
  };
}

export class SupabaseService implements DataService {
  readonly mode = 'supabase' as const;
  private sb: SupabaseClient;
  private session: SessionData | null = null;

  constructor(url: string, anonKey: string) {
    this.sb = createClient(url, anonKey, {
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
    const company = check(
      await this.sb.from('companies').select('id, name, logo_url, primary_color').eq('id', profile.company_id).single(),
    ) as Company;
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
        .select('id, user_id, clock_in, clock_out, status, lat, lng, notes, time_breaks(id, time_entry_id, started_at, ended_at)')
        .eq('user_id', this.me.profile.id)
        .or(`clock_in.gte."${since.toISOString()}",status.neq.finished`)
        .order('clock_in', { ascending: false }),
    ) as TimeEntry[];
    return rows.map((r) => ({ ...r, time_breaks: r.time_breaks ?? [] }));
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
    const rows = check(
      await this.sb.from('inventory_items').select('id, name, sku, quantity, min_stock_alert, unit').order('name'),
    ) as InventoryItem[];
    return rows.map((r) => ({ ...r, quantity: Number(r.quantity), min_stock_alert: Number(r.min_stock_alert) }));
  }
}
