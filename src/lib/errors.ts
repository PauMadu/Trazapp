/** Traduce errores de Supabase/PostgREST/red a mensajes comprensibles para el operario. */
export function errorMessage(e: unknown): string {
  if (typeof e === 'string') return e;
  const err = e as { message?: string; code?: string } | null;
  const msg = err?.message ?? '';
  const code = err?.code ?? '';

  if (code === '23505' && msg.includes('time_entries_one_open_per_user'))
    return 'Ya tienes una jornada abierta.';
  if (code === '23505' && msg.includes('time_breaks_one_open_per_entry'))
    return 'Ya tienes una pausa en marcha.';
  if (code === '23503' && msg.includes('stock_movements'))
    return 'No se puede eliminar: tiene consumos registrados. Ponle stock 0 o cámbiale el nombre.';
  if (code === '23505' && msg.includes('inventory_items_company_id_sku_key'))
    return 'Ya existe otro producto con ese código (SKU).';
  if (code === '42501' || /row-level security|permission denied/i.test(msg))
    return msg && !/row-level security|permission denied/i.test(msg)
      ? msg // mensajes en español lanzados por nuestros triggers
      : 'No tienes permiso para realizar esta acción.';
  if (/Failed to fetch|NetworkError|Load failed/i.test(msg))
    return 'Sin conexión. Revisa la cobertura e inténtalo de nuevo.';
  if (/Invalid login credentials/i.test(msg)) return 'Email o contraseña incorrectos.';
  return msg || 'Ha ocurrido un error inesperado.';
}
