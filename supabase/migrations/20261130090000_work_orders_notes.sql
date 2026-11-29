-- =============================================================================
--  TRAZAPP · 03 · NOTAS DEL TRABAJADOR EN EL PARTE
-- -----------------------------------------------------------------------------
--  `description` = lo que pide la oficina (lo escribe el gerente).
--  `work_notes`  = lo que el operario cuenta que ha hecho.
--  Separarlos evita que el trabajador sobrescriba el encargo original.
--  El trigger work_orders_guard ya permite al empleado editar esta columna
--  (no forma parte de la "cabecera" bloqueada).
-- =============================================================================

alter table public.work_orders
  add column if not exists work_notes text
  check (char_length(work_notes) <= 4000);

comment on column public.work_orders.work_notes is
  'Notas del trabajo realizado, escritas por el operario asignado.';
