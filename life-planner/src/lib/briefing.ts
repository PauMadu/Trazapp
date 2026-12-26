// Resumen del día para leer en voz alta. Sin IA: no gasta preguntas y funciona aunque Gemini falle.
import type { Panel } from './assistant.ts';
import { dayKey, fromKey } from './dates.ts';
import { ADVICE, lastNight, readiness } from './garmin.ts';

const hhmm = (iso: string) => new Date(iso).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function briefing(p: Panel, name: string, weather: { temp: number; max: number; min: number; text: string } | null, now = new Date()): string {
  const today = dayKey(now);
  const hello = now.getHours() < 14 ? 'Buenos días' : now.getHours() < 21 ? 'Buenas tardes' : 'Buenas noches';
  const out = [`${hello}, ${name}. Hoy es ${now.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}.`];
  if (weather) out.push(`${weather.text}, ${weather.temp} grados, máxima de ${weather.max} y mínima de ${weather.min}.`);

  const sleep = p.garmin && lastNight(p.garmin, now);
  const battery = p.garmin?.now?.bodyBattery?.at(-1);
  if (sleep) out.push(`Has dormido ${sleep.hours.toLocaleString('es-ES')} horas${sleep.score ? `, con una nota de ${sleep.score}` : ''}${battery ? `. Body Battery, ${battery}` : ''}.`);

  const ready = p.garmin && readiness(p.garmin, now);
  if (ready) out.push(`${ADVICE[ready.level].title}.`);

  if (p.events === null) out.push('El calendario no está conectado.');
  else {
    const left = p.events
      .filter((e) => (e.allDay ? e.start <= today && e.end > today : dayKey(new Date(e.start)) === today && new Date(e.end) > now))
      .sort((a, b) => a.start.localeCompare(b.start));
    out.push(left.length
      ? `Te ${left.length === 1 ? 'queda' : 'quedan'} ${count(left.length, 'evento', 'eventos')}: ${left.map((e) => (e.allDay ? e.title : `a las ${hhmm(e.start)}, ${e.title}`)).join('; ')}.`
      : 'No te queda nada en el calendario.');
  }

  const tasks = p.tasks.filter((t) => !t.done && t.group === 'hoy');
  if (tasks.length) out.push(`Para hoy: ${tasks.map((t) => t.text).join('; ')}.`); // sin tareas, no se dice nada

  const next = Object.entries(p.exams).filter(([, d]) => d && d >= today).sort((a, b) => a[1]!.localeCompare(b[1]!))[0];
  if (next) {
    const days = Math.round((fromKey(next[1]!).getTime() - fromKey(today).getTime()) / 86_400_000);
    if (days <= 45) out.push(days ? `Faltan ${count(days, 'día', 'días')} para el examen de ${next[0]}.` : `Hoy tienes el examen de ${next[0]}. Mucha suerte.`);
  }
  return out.join('\n');
}
