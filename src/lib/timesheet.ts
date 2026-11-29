// Cálculo del registro de jornada para el panel y el informe legal.
import { breakMs, startOfWeek, toLocalYMD, workedMs } from './time';
import type { TeamMember, TimeEntry } from '../types/database';

export interface TimesheetRow {
  entry: TimeEntry;
  userId: string;
  name: string;
  day: string; // YYYY-MM-DD local
  breakMs: number;
  workedMs: number;
  open: boolean; // jornada sin cerrar (incidencia si no es de hoy)
}

export interface EmployeeSummary {
  userId: string;
  name: string;
  days: number;
  workedMs: number;
  breakMs: number;
  overtimeMs: number;
  avgDailyMs: number;
  incidentCount: number; // jornadas sin fichaje de salida (excluye las de hoy, que siguen en curso)
  rows: TimesheetRow[]; // orden cronológico ascendente
}

const HOUR = 3_600_000;

/**
 * Horas extra: por cada semana ISO (lunes-domingo) y trabajador, lo que exceda
 * de la jornada ordinaria semanal de la empresa (`weeklyHours`). Si el rango
 * filtrado corta una semana, solo cuenta la parte incluida.
 */
export function buildTimesheet(entries: TimeEntry[], team: TeamMember[], weeklyHours: number, nowMs: number) {
  const names = new Map(team.map((m) => [m.id, m.full_name]));
  const rows: TimesheetRow[] = entries
    .map((e) => ({
      entry: e,
      userId: e.user_id,
      name: names.get(e.user_id) ?? 'Usuario eliminado',
      day: toLocalYMD(new Date(e.clock_in)),
      breakMs: breakMs(e, nowMs),
      workedMs: workedMs(e, nowMs),
      open: e.status !== 'finished',
    }))
    .sort((a, b) => a.entry.clock_in.localeCompare(b.entry.clock_in));

  const byUser = new Map<string, TimesheetRow[]>();
  for (const r of rows) byUser.set(r.userId, [...(byUser.get(r.userId) ?? []), r]);

  const summaries: EmployeeSummary[] = [...byUser.entries()].map(([userId, list]) => {
    const weeks = new Map<string, number>();
    for (const r of list) {
      const wk = toLocalYMD(startOfWeek(new Date(r.entry.clock_in)));
      weeks.set(wk, (weeks.get(wk) ?? 0) + r.workedMs);
    }
    const overtimeMs = [...weeks.values()].reduce((acc, w) => acc + Math.max(0, w - weeklyHours * HOUR), 0);
    const days = new Set(list.map((r) => r.day)).size;
    const today = toLocalYMD(new Date(nowMs));
    const worked = list.reduce((a, r) => a + r.workedMs, 0);
    return {
      userId,
      name: list[0].name,
      days,
      workedMs: worked,
      breakMs: list.reduce((a, r) => a + r.breakMs, 0),
      overtimeMs,
      avgDailyMs: days ? worked / days : 0,
      incidentCount: list.filter((r) => r.open && r.day !== today).length,
      rows: list,
    };
  });
  summaries.sort((a, b) => a.name.localeCompare(b.name, 'es'));

  const totals = summaries.reduce(
    (t, s) => ({ workedMs: t.workedMs + s.workedMs, overtimeMs: t.overtimeMs + s.overtimeMs, days: t.days + s.days }),
    { workedMs: 0, overtimeMs: 0, days: 0 },
  );
  return { rows, summaries, totals };
}

/** Horas decimales con coma (Excel en español): 7,50 */
export const decimalHours = (ms: number) => (ms / HOUR).toFixed(2).replace('.', ',');
