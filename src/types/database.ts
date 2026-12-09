// =============================================================================
//  TIPOS DE LA BASE DE DATOS · src/types/database.ts
// -----------------------------------------------------------------------------
//  Parte 1 — Esquema exacto de Postgres (supabase/migrations/*). Tipa el
//            cliente de Supabase: createClient<Database>(…) valida nombres de
//            tabla, columnas de .select(), .insert() y .update() al compilar.
//  Parte 2 — Tipos de dominio que usa la UI, DERIVADOS del esquema con Pick<>:
//            si cambia una columna en la BD, TypeScript avisa en toda la app.
//
//  Si añades una migración, actualiza la Parte 1 (o regenérala con
//  `supabase gen types typescript --linked` y adapta los nombres).
//  Solo tipos: este archivo no genera código JavaScript.
// =============================================================================

/** Valor JSON (columnas jsonb). */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

/** Fecha-hora ISO 8601 tal como la devuelve PostgREST (timestamptz). */
export type Timestamp = string;
/** Fecha 'YYYY-MM-DD' (columnas date). */
export type DateString = string;
export type UUID = string;

// =============================================================================
//  PARTE 1 · ESQUEMA
// =============================================================================

// --- Enums (create type … as enum) --------------------------------------------------

export type UserRole = 'admin' | 'employee';
export type TimeEntryStatus = 'working' | 'paused' | 'finished';
export type WorkOrderStatus = 'pending' | 'in_progress' | 'completed';

// --- Filas (lo que devuelve un SELECT *) -------------------------------------------------

export type CompanyRow = {
  id: UUID;
  name: string;
  logo_url: string | null;
  primary_color: string; // '#RRGGBB'
  tax_id: string | null; // CIF
  weekly_hours: number; // jornada ordinaria semanal
  created_at: Timestamp;
};

export type ProfileRow = {
  id: UUID; // = auth.users.id
  company_id: UUID;
  full_name: string;
  role: UserRole;
  hourly_rate: number | null;
  active: boolean;
  email: string | null;
  created_at: Timestamp;
};

export type TimeEntryRow = {
  id: UUID;
  company_id: UUID;
  user_id: UUID;
  clock_in: Timestamp;
  clock_out: Timestamp | null;
  status: TimeEntryStatus;
  lat: number | null;
  lng: number | null;
  notes: string | null;
  created_at: Timestamp;
  updated_at: Timestamp;
};

export type TimeBreakRow = {
  id: UUID;
  company_id: UUID;
  time_entry_id: UUID;
  started_at: Timestamp;
  ended_at: Timestamp | null;
};

export type WorkOrderRow = {
  id: UUID;
  company_id: UUID;
  title: string;
  client_name: string;
  address: string | null;
  assigned_to: UUID | null;
  status: WorkOrderStatus;
  description: string | null; // encargo (lo escribe el gerente)
  work_notes: string | null; // informe (lo escribe el operario)
  scheduled_date: DateString | null;
  hours_worked: number | null;
  photo_urls: string[]; // rutas en el bucket `work-files`
  signature_url: string | null;
  signed_by: string | null;
  signed_at: Timestamp | null;
  completed_at: Timestamp | null;
  created_by: UUID | null;
  created_at: Timestamp;
  updated_at: Timestamp;
};

export type InventoryItemRow = {
  id: UUID;
  company_id: UUID;
  name: string;
  sku: string | null;
  quantity: number;
  min_stock_alert: number;
  unit: string;
  supplier: string | null;
  unit_cost: number | null;
  created_at: Timestamp;
  updated_at: Timestamp;
};

export type StockMovementRow = {
  id: UUID;
  company_id: UUID;
  item_id: UUID;
  work_order_id: UUID | null;
  user_id: UUID;
  quantity_used: number; // > 0 consumo · < 0 entrada de mercancía
  notes: string | null;
  created_at: Timestamp;
};

export type AuditLogRow = {
  id: number;
  company_id: UUID;
  table_name: string;
  record_id: UUID;
  action: 'UPDATE' | 'DELETE';
  old_data: Json | null;
  new_data: Json | null;
  changed_by: UUID | null;
  changed_at: Timestamp;
};

// Vistas (security_invoker: heredan el RLS de quien consulta)
export type TimeEntrySummaryRow = {
  id: UUID;
  company_id: UUID;
  user_id: UUID;
  full_name: string;
  work_date: DateString;
  clock_in: Timestamp;
  clock_out: Timestamp | null;
  status: TimeEntryStatus;
  break_minutes: number;
  worked_minutes: number;
  lat: number | null;
  lng: number | null;
  notes: string | null;
};

export type LowStockRow = InventoryItemRow;

// --- Insert / Update ----------------------------------------------------------------------
//  Opcional = la BD tiene DEFAULT o lo rellena un trigger (company_id y user_id
//  salen del JWT; las horas de fichaje las fija el servidor).

type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

export type CompanyInsert = Optional<CompanyRow, 'id' | 'logo_url' | 'primary_color' | 'tax_id' | 'weekly_hours' | 'created_at'>;
export type ProfileInsert = Optional<ProfileRow, 'role' | 'hourly_rate' | 'active' | 'email' | 'created_at'>;
export type TimeEntryInsert = Partial<TimeEntryRow>;
export type TimeBreakInsert = Optional<TimeBreakRow, 'id' | 'company_id' | 'started_at' | 'ended_at'>;
export type WorkOrderInsert = Optional<
  WorkOrderRow,
  | 'id' | 'company_id' | 'address' | 'assigned_to' | 'status' | 'description' | 'work_notes' | 'scheduled_date'
  | 'hours_worked' | 'photo_urls' | 'signature_url' | 'signed_by' | 'signed_at' | 'completed_at' | 'created_by'
  | 'created_at' | 'updated_at'
>;
export type InventoryItemInsert = Optional<
  InventoryItemRow,
  'id' | 'company_id' | 'sku' | 'quantity' | 'min_stock_alert' | 'unit' | 'supplier' | 'unit_cost' | 'created_at' | 'updated_at'
>;
export type StockMovementInsert = Optional<StockMovementRow, 'id' | 'company_id' | 'work_order_id' | 'user_id' | 'notes' | 'created_at'>;

// --- Relaciones (FKs compuestas (id, company_id)) — permiten los select anidados --------

type Rel<Name extends string, Cols extends string[], To extends string> = {
  foreignKeyName: Name;
  columns: Cols;
  isOneToOne: false;
  referencedRelation: To;
  referencedColumns: ['id', 'company_id'];
};

type Table<Row, Insert, Relationships extends unknown[] = []> = {
  Row: Row;
  Insert: Insert;
  Update: Partial<Insert>;
  Relationships: Relationships;
};

/** Tipo raíz para `createClient<Database>()`. Formato de `supabase gen types`. */
export type Database = {
  public: {
    Tables: {
      companies: Table<CompanyRow, CompanyInsert>;
      profiles: Table<ProfileRow, ProfileInsert>;
      time_entries: Table<
        TimeEntryRow,
        TimeEntryInsert,
        [Rel<'time_entries_user_id_company_id_fkey', ['user_id', 'company_id'], 'profiles'>]
      >;
      time_breaks: Table<
        TimeBreakRow,
        TimeBreakInsert,
        [Rel<'time_breaks_time_entry_id_company_id_fkey', ['time_entry_id', 'company_id'], 'time_entries'>]
      >;
      work_orders: Table<
        WorkOrderRow,
        WorkOrderInsert,
        [
          Rel<'work_orders_assigned_to_company_id_fkey', ['assigned_to', 'company_id'], 'profiles'>,
          Rel<'work_orders_created_by_company_id_fkey', ['created_by', 'company_id'], 'profiles'>,
        ]
      >;
      inventory_items: Table<InventoryItemRow, InventoryItemInsert>;
      stock_movements: Table<
        StockMovementRow,
        StockMovementInsert,
        [
          Rel<'stock_movements_item_id_company_id_fkey', ['item_id', 'company_id'], 'inventory_items'>,
          Rel<'stock_movements_work_order_id_company_id_fkey', ['work_order_id', 'company_id'], 'work_orders'>,
          Rel<'stock_movements_user_id_company_id_fkey', ['user_id', 'company_id'], 'profiles'>,
        ]
      >;
      audit_log: Table<AuditLogRow, { [_ in never]: never }>; // solo lectura: lo escriben los triggers
    };
    Views: {
      v_time_entries_summary: { Row: TimeEntrySummaryRow; Relationships: [] };
      v_low_stock: { Row: LowStockRow; Relationships: [] };
      inventory_costs: { Row: { id: string; supplier: string | null; unit_cost: number | null }; Relationships: [] };
    };
    Functions: { [_ in never]: never };
    Enums: {
      user_role: UserRole;
      time_entry_status: TimeEntryStatus;
      work_order_status: WorkOrderStatus;
    };
    CompositeTypes: { [_ in never]: never };
  };
}

// =============================================================================
//  PARTE 2 · TIPOS DE DOMINIO (lo que maneja la UI)
// =============================================================================

export type Company = Pick<CompanyRow, 'id' | 'name' | 'logo_url' | 'primary_color' | 'tax_id' | 'weekly_hours'>;

/** Perfil de la sesión (sin datos sensibles como la tarifa). */
export type Profile = Pick<ProfileRow, 'id' | 'company_id' | 'full_name' | 'role' | 'active'>;

/** Persona del equipo vista por el gerente. */
export type TeamMember = Profile & Pick<ProfileRow, 'email' | 'hourly_rate'>;

export type TimeBreak = Pick<TimeBreakRow, 'id' | 'time_entry_id' | 'started_at' | 'ended_at'>;

export type TimeEntry = Pick<TimeEntryRow, 'id' | 'user_id' | 'clock_in' | 'clock_out' | 'status' | 'lat' | 'lng' | 'notes'> & {
  time_breaks: TimeBreak[];
};

export type WorkOrder = Pick<
  WorkOrderRow,
  | 'id' | 'title' | 'client_name' | 'address' | 'assigned_to' | 'status' | 'description' | 'work_notes'
  | 'scheduled_date' | 'hours_worked' | 'photo_urls' | 'completed_at' | 'created_at'
>;

export type InventoryItem = Pick<
  InventoryItemRow,
  'id' | 'name' | 'sku' | 'quantity' | 'min_stock_alert' | 'unit' | 'supplier' | 'unit_cost'
>;

/** Consumo de material de un parte, con el nombre del artículo ya resuelto. */
export interface MaterialUsage {
  id: UUID;
  item_id: UUID;
  item_name: string;
  unit: string;
  quantity_used: number;
  created_at: Timestamp;
}

export interface SessionData {
  profile: Profile;
  company: Company;
}

export interface Coords {
  lat: number;
  lng: number;
  accuracy: number; // metros
}

// --- Entradas de formularios / mutaciones ---------------------------------------------------

/** Lo que el operario puede cambiar de su parte (el trigger work_orders_guard bloquea el resto). */
export type WorkOrderPatch = Partial<Pick<WorkOrderRow, 'status' | 'work_notes' | 'hours_worked'>>;

/** Cabecera del parte: solo la edita el gerente. */
export type WorkOrderInput = Pick<WorkOrderRow, 'title' | 'client_name' | 'address' | 'assigned_to' | 'scheduled_date' | 'description'>;

export type WorkOrderAdminPatch = Partial<WorkOrderInput> & Partial<Pick<WorkOrderRow, 'status'>>;

export type InventoryInput = Pick<
  InventoryItemRow,
  'name' | 'sku' | 'unit' | 'quantity' | 'min_stock_alert' | 'supplier' | 'unit_cost'
>;

export type CompanyPatch = Partial<Pick<CompanyRow, 'name' | 'logo_url' | 'primary_color' | 'tax_id' | 'weekly_hours'>>;

export type TeamMemberPatch = Partial<Pick<ProfileRow, 'full_name' | 'role' | 'hourly_rate' | 'active'>>;

/** Alta de empleado (Edge Function create-employee). */
export interface NewEmployeeInput {
  full_name: string;
  email: string;
  password: string; // mínimo 8 caracteres
  role: UserRole;
  hourly_rate: number | null;
}

/** Consulta de fichajes del panel. */
export interface EntriesQuery {
  from: Date; // inclusive
  to: Date; // exclusive
  userId?: UUID | null;
  /** Incluye jornadas abiertas aunque empezaran antes de `from`. */
  includeOpen?: boolean;
}
