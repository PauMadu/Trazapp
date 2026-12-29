import { briefing } from './briefing';
import { withWatch } from './garmin';
import { corrected } from './strength';
import { addDays, dayKey, fromKey } from './dates';
import { EXAMS } from './study';
import { readPersisted } from './store';
import { type Panel } from './assistant';
import { googleCalendar, googleConnected } from '../services/calendar';
import { describeWeather, fetchWeather } from '../services/weather';
import type { Settings } from './settings';

// Resumen del día: el mismo que lee el asistente con «Resumen de hoy».
const watch = () => corrected(readPersisted('garmin', {}), readPersisted('gym-kg', {}), readPersisted('gym-edit', {}));

export async function readPanel(): Promise<Panel> {
  const now = new Date();
  let events: Panel['events'] = null;
  if (googleConnected()) {
    const today = fromKey(dayKey(now));
    events = await googleCalendar.list(today, addDays(today, 7)).then((r) => r.events, () => null);
  }
  return {
    events,
    tasks: readPersisted('tasks', []), projects: readPersisted('projects', []), trips: readPersisted('trips', []),
    gym: withWatch(readPersisted('gym', []), watch(), readPersisted('gym-hidden', [])), days: readPersisted('day-logs', {}), accounts: readPersisted('accounts', []),
    snaps: readPersisted('net-worth', []), jars: readPersisted('jars', []),
    exams: { ...EXAMS, ...readPersisted('study-exams', {}) },
    books: readPersisted('books', []), reading: readPersisted('reading-log', {}),
    goals: readPersisted('goals', []), dates: readPersisted('dates', []), garmin: watch(),
  };
}

export async function dailySummary(settings: Pick<Settings, 'name' | 'lat' | 'lon'>): Promise<string> {
  const [panel, w] = await Promise.all([readPanel(), fetchWeather(settings.lat, settings.lon).catch(() => null)]);
  return briefing(panel, settings.name, w && { ...w, text: describeWeather(w.code).text });
}

export const speak = (text: string) => {
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/\[\d+\]/g, ''));
  u.lang = 'es-ES';
  speechSynthesis.speak(u);
};

