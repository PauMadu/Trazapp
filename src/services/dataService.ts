import type { DataService } from './types';
import { DemoService } from './demo/DemoService';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

/**
 * `?demo` en la URL fuerza el modo demo aunque haya credenciales: útil para
 * enseñar la app desde el mismo despliegue sin tocar datos reales.
 */
const forceDemo = new URLSearchParams(window.location.search).has('demo');

export const isDemoMode = forceDemo || !url || !key;

/** Instancia de demo (null en producción). Da acceso a los controles del botón flotante. */
export const demoService = isDemoMode ? new DemoService() : null;

let instance: Promise<DataService> | null = null;

/**
 * Punto de entrada único a la capa de datos. supabase-js (~60 % del bundle) se
 * carga bajo demanda: en modo demo ni siquiera se descarga.
 */
export function loadDataService(): Promise<DataService> {
  instance ??= demoService
    ? Promise.resolve(demoService)
    : import('./supabaseService').then(({ SupabaseService }) => new SupabaseService(url!, key!));
  return instance;
}

export type { DataService };
