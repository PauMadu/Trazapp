// Lo que el asistente puede proponer. Nada se crea sin que la persona lo confirme.
import type { Group } from './tasks.ts';

export type Action =
  | { kind: 'task'; text: string; group: Group }
  | { kind: 'event'; title: string; start: string; end: string };

/** Valida los argumentos que envía la IA; si algo no cuadra, se descarta. */
export function toAction(name: string, args: unknown): Action | null {
  const a = (args ?? {}) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, 200) : '');
  if (name === 'add_task') {
    const text = str(a.text);
    const group = (['hoy', 'semana', 'pendiente'] as const).find((g) => g === a.group) ?? 'pendiente';
    return text ? { kind: 'task', text, group } : null;
  }
  if (name === 'add_event') {
    const title = str(a.title), date = str(a.date), from = str(a.start), to = str(a.end);
    const time = /^([01]\d|2[0-3]):[0-5]\d$/;
    if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !time.test(from)) return null;
    const start = new Date(`${date}T${from}`);
    let end = time.test(to) ? new Date(`${date}T${to}`) : new Date(start.getTime() + 3_600_000);
    if (Number.isNaN(start.getTime())) return null;
    if (end <= start) end = new Date(start.getTime() + 3_600_000);
    return { kind: 'event', title, start: start.toISOString(), end: end.toISOString() };
  }
  return null;
}
