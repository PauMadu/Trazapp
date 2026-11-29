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

export const isLowStock = (item: InventoryItem) => item.quantity <= item.min_stock_alert;
