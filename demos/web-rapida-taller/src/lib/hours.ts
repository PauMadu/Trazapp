import { HOURS, TIMEZONE } from '../config';

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** Día de la semana (0 = domingo) y minuto del día en la hora del negocio, esté donde esté el visitante. */
export function businessNow(date = new Date()): { dow: number; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TIMEZONE, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  const dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  return { dow, minutes: Number(get('hour')) * 60 + Number(get('minute')) };
}

export interface OpenStatus {
  open: boolean;
  text: string;
}

export function openStatus(date = new Date()): OpenStatus {
  const { dow, minutes } = businessNow(date);
  for (const [a, b] of HOURS[dow].slots) {
    if (minutes >= toMin(a) && minutes < toMin(b)) return { open: true, text: `Abierto ahora · cierra a las ${b}` };
  }
  const laterToday = HOURS[dow].slots.find(([a]) => toMin(a) > minutes);
  if (laterToday) return { open: false, text: `Cerrado ahora · abre hoy a las ${laterToday[0]}` };
  for (let k = 1; k <= 7; k++) {
    const d = (dow + k) % 7;
    const first = HOURS[d].slots[0];
    if (first) {
      const when = k === 1 ? 'mañana' : `el ${HOURS[d].day.toLowerCase()}`;
      return { open: false, text: `Cerrado ahora · abre ${when} a las ${first[0]}` };
    }
  }
  return { open: false, text: 'Cerrado' };
}

export interface DayOption {
  id: string; // YYYY-MM-DD
  short: string; // "Hoy", "Mañana", "Jue 4"
  long: string; // "jueves 4 de diciembre"
  hasAfternoon: boolean;
}

/** Próximos días con horario de apertura (hoy solo si aún queda algún tramo por empezar o en curso). */
export function nextOpenDays(count = 6, date = new Date()): DayOption[] {
  const { minutes } = businessNow(date);
  const out: DayOption[] = [];
  for (let k = 0; out.length < count && k < 14; k++) {
    const d = new Date(date.getTime() + k * 86_400_000);
    const { dow } = businessNow(d);
    const slots = HOURS[dow].slots;
    if (!slots.length) continue;
    if (k === 0 && toMin(slots[slots.length - 1][1]) - 60 <= minutes) continue; // hoy ya no da tiempo
    const fmt = (o: Intl.DateTimeFormatOptions) => d.toLocaleDateString('es-ES', { timeZone: TIMEZONE, ...o });
    const short = k === 0 ? 'Hoy' : k === 1 ? 'Mañana' : fmt({ weekday: 'short', day: 'numeric' }).replace('.', '');
    out.push({
      id: fmt({ year: 'numeric', month: '2-digit', day: '2-digit' }),
      short: short.charAt(0).toUpperCase() + short.slice(1),
      long: fmt({ weekday: 'long', day: 'numeric', month: 'long' }),
      hasAfternoon: slots.length > 1,
    });
  }
  return out;
}

export const todayIndex = () => businessNow().dow;
