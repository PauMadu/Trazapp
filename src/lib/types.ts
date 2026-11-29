// Tipos de dominio. Reflejan las tablas de supabase/migrations (solo los campos
// que usa el frontend). Si cambias el esquema, actualiza también este archivo.

export type UserRole = 'admin' | 'employee';
export type TimeEntryStatus = 'working' | 'paused' | 'finished';
export type WorkOrderStatus = 'pending' | 'in_progress' | 'completed';

export interface Company {
  id: string;
  name: string;
  logo_url: string | null;
  primary_color: string;
  tax_id: string | null; // CIF, aparece en el informe legal
  weekly_hours: number; // jornada ordinaria semanal (horas extra = exceso)
}

export interface Profile {
  id: string;
  company_id: string;
  full_name: string;
  role: UserRole;
  active: boolean;
}

export interface TimeBreak {
  id: string;
  time_entry_id: string;
  started_at: string;
  ended_at: string | null;
}

export interface TimeEntry {
  id: string;
  user_id: string;
  clock_in: string;
  clock_out: string | null;
  status: TimeEntryStatus;
  lat: number | null;
  lng: number | null;
  notes: string | null;
  time_breaks: TimeBreak[];
}

export interface WorkOrder {
  id: string;
  title: string;
  client_name: string;
  address: string | null;
  assigned_to: string | null;
  status: WorkOrderStatus;
  description: string | null;
  work_notes: string | null;
  scheduled_date: string | null; // 'YYYY-MM-DD'
  hours_worked: number | null;
  photo_urls: string[]; // rutas dentro del bucket `work-files`
  completed_at: string | null;
  created_at: string;
}

export interface WorkOrderPatch {
  status?: WorkOrderStatus;
  work_notes?: string | null;
  hours_worked?: number | null;
}

export interface InventoryItem {
  id: string;
  name: string;
  sku: string | null;
  quantity: number;
  min_stock_alert: number;
  unit: string;
  supplier: string | null;
  unit_cost: number | null;
}

export interface MaterialUsage {
  id: string;
  item_id: string;
  item_name: string;
  unit: string;
  quantity_used: number;
  created_at: string;
}

export interface Coords {
  lat: number;
  lng: number;
  accuracy: number;
}

export interface SessionData {
  profile: Profile;
  company: Company;
}

// --- Panel de administración ------------------------------------------------------

export interface TeamMember extends Profile {
  email: string | null;
  hourly_rate: number | null;
}

export type TeamMemberPatch = Partial<Pick<TeamMember, 'full_name' | 'role' | 'hourly_rate' | 'active'>>;

export interface NewEmployeeInput {
  full_name: string;
  email: string;
  password: string;
  role: UserRole;
  hourly_rate: number | null;
}

export type CompanyPatch = Partial<Pick<Company, 'name' | 'logo_url' | 'primary_color' | 'tax_id' | 'weekly_hours'>>;

export interface WorkOrderInput {
  title: string;
  client_name: string;
  address: string | null;
  assigned_to: string | null;
  scheduled_date: string | null;
  description: string | null;
}

export type WorkOrderAdminPatch = Partial<WorkOrderInput> & { status?: WorkOrderStatus };

export interface InventoryInput {
  name: string;
  sku: string | null;
  unit: string;
  quantity: number;
  min_stock_alert: number;
  supplier: string | null;
  unit_cost: number | null;
}

export interface EntriesQuery {
  from: Date; // inclusive
  to: Date; // exclusive
  userId?: string | null;
  includeOpen?: boolean; // añade jornadas abiertas aunque empezaran antes de `from`
}

export const isLowStock = (item: InventoryItem) => item.quantity <= item.min_stock_alert;
