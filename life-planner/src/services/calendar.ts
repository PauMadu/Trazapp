// Agenda: misma interfaz para Google Calendar (real) y para el calendario local de ejemplo.
// Google se usa 100 % desde el navegador con Google Identity Services (token OAuth 2.0) y la API REST v3.

export type CalEvent = {
  id: string;
  calendarId?: string;   // calendario de Google al que pertenece (para editarlo/borrarlo)
  calendarName?: string;
  color?: string;        // color final a pintar (categoría o color del calendario)
  readOnly?: boolean;    // calendarios de solo lectura (festivos, suscripciones)
  title: string;
  start: string; // ISO; en eventos de día completo, 'YYYY-MM-DD'
  end: string;
  colorId?: string;
  description?: string;
  allDay?: boolean;
};
export type NewEvent = Omit<CalEvent, 'id'>;

export interface CalendarSource {
  list(from: Date, to: Date): Promise<{ events: CalEvent[]; errors: string[] }>;
  create(e: NewEvent): Promise<CalEvent>;
  update(id: string, patch: Partial<NewEvent>, calendarId?: string): Promise<CalEvent>;
  remove(id: string, calendarId?: string): Promise<void>;
}

/** Categorías = colores de evento de Google Calendar (colorId), así el color viaja con el evento. */
export const CATEGORIES = [
  { colorId: '7', name: 'Trabajo / freelance', color: '#039BE5' },
  { colorId: '9', name: 'Universidad', color: '#3F51B5' },
  { colorId: '6', name: 'Robótica', color: '#F4511E' },
  { colorId: '2', name: 'Clases particulares', color: '#33B679' },
  { colorId: '10', name: 'Deporte', color: '#0B8043' },
  { colorId: '5', name: 'Música', color: '#F6BF26' },
  { colorId: '4', name: 'Personal', color: '#E67C73' },
  { colorId: '8', name: 'Otro', color: '#616161' },
] as const;
export const categoryOf = (colorId?: string) => CATEGORIES.find((c) => c.colorId === colorId) ?? CATEGORIES[0];

// ---------------------------------------------------------------- Local (ejemplo)
const LS = 'lp:agenda-local';
const readLocal = (): CalEvent[] => JSON.parse(localStorage.getItem(LS) ?? 'null') ?? [];
const writeLocal = (evs: CalEvent[]) => localStorage.setItem(LS, JSON.stringify(evs));

export const localCalendar: CalendarSource = {
  async list(from, to) {
    return { events: readLocal().filter((e) => new Date(e.end) > from && new Date(e.start) < to), errors: [] };
  },
  async create(e) {
    const ev = { ...e, id: crypto.randomUUID() };
    writeLocal([...readLocal(), ev]);
    return ev;
  },
  async update(id, patch) {
    const evs = readLocal().map((e) => (e.id === id ? { ...e, ...patch } : e));
    writeLocal(evs);
    return evs.find((e) => e.id === id)!;
  },
  async remove(id) {
    writeLocal(readLocal().filter((e) => e.id !== id));
  },
};

// ---------------------------------------------------------------- Google
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
// calendarList.readonly: para leer la lista de calendarios (los que tienes marcados en Google)
const SCOPE = ['https://www.googleapis.com/auth/calendar.events', 'https://www.googleapis.com/auth/calendar.calendarlist.readonly'].join(' ');
const API = 'https://www.googleapis.com/calendar/v3';
const TOKEN_KEY = 'lp-gcal-token'; // localStorage: así sobrevive al cierre; caduca en ~1 h y se renueva en silencio
const HINT_KEY = 'lp-gcal-hint'; // correo de la cuenta, para que Google renueve sin preguntar cuál
const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;
const EVENT_HEX: Record<string, string> = Object.fromEntries(CATEGORIES.map((c) => [c.colorId, c.color]));

export const googleConfigured = Boolean(CLIENT_ID);

type Token = { value: string; exp: number };
let token: Token | null = JSON.parse(localStorage.getItem(TOKEN_KEY) ?? 'null');

export const googleConnected = () => !!token && token.exp > Date.now();

let gisLoading: Promise<void> | null = null;
function loadGis(): Promise<void> {
  gisLoading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('No se pudo cargar el inicio de sesión de Google.'));
    document.head.appendChild(s);
  });
  return gisLoading;
}

/** Pide a Google un token para esos permisos. Debe llamarse desde un clic (los navegadores bloquean popups sin gesto). */
export async function requestToken(scope: string, silent = false): Promise<Token> {
  if (!CLIENT_ID) throw new Error('Falta VITE_GOOGLE_CLIENT_ID en .env.local');
  await loadGis();
  return new Promise<Token>((resolve, reject) => {
    const client = google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope,
      hint: silent ? localStorage.getItem(HINT_KEY) ?? undefined : undefined,
      callback: (r) => {
        if (r.error || !r.access_token) return reject(new Error(r.error_description || 'Acceso denegado.'));
        resolve({ value: r.access_token, exp: Date.now() + (Number(r.expires_in) - 60) * 1000 });
      },
      error_callback: (e) => reject(new Error(e.type === 'popup_closed' ? 'Has cerrado la ventana de Google.' : `Google no dejó iniciar sesión (${e.type}). Revisa los orígenes autorizados.`)),
    });
    // shortcut: flujo implícito sin backend (sin refresh token); la renovación silenciosa puede fallar si Google pide interacción, y entonces queda «Reconectar».
    client.requestAccessToken({ prompt: silent ? 'none' : '' });
  });
}

export async function connectGoogle(silent = false): Promise<void> {
  token = await requestToken(SCOPE, silent);
  localStorage.setItem(TOKEN_KEY, JSON.stringify(token));
}

export function disconnectGoogle() {
  if (token && window.google) google.accounts.oauth2.revoke(token.value, () => {});
  token = null;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(HINT_KEY);
}

async function gfetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  if (!googleConnected()) throw new Error('La sesión de Google ha caducado. Pulsa «Reconectar».');
  const res = await fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${token!.value}`, 'Content-Type': 'application/json', ...init.headers },
  });
  if (res.status === 401) {
    disconnectGoogle();
    throw new Error('La sesión de Google ha caducado. Pulsa «Reconectar».');
  }
  if (!res.ok) throw new Error(`Google Calendar respondió ${res.status}: ${(await res.text()).slice(0, 160)}`);
  return (res.status === 204 ? undefined : await res.json()) as T;
}

type GCal = { id: string; summary: string; backgroundColor?: string; accessRole: string; selected?: boolean; primary?: boolean };
type GEvent = {
  id: string; summary?: string; description?: string; colorId?: string;
  start: { dateTime?: string; date?: string }; end: { dateTime?: string; date?: string };
};
type CalInfo = Pick<GCal, 'id' | 'summary' | 'backgroundColor' | 'accessRole'>;

const fromG = (g: GEvent, cal: CalInfo): CalEvent => ({
  id: g.id,
  calendarId: cal.id,
  calendarName: cal.summary,
  title: g.summary ?? '(Sin título)',
  description: g.description,
  colorId: g.colorId,
  // Color del evento si tiene uno de la paleta; si no, el del calendario al que pertenece
  color: (g.colorId && EVENT_HEX[g.colorId]) || cal.backgroundColor || '#616161',
  readOnly: cal.accessRole === 'reader',
  allDay: !g.start.dateTime,
  start: g.start.dateTime ?? g.start.date!,
  end: g.end.dateTime ?? g.end.date!,
});
const toG = (e: Partial<NewEvent>) => ({
  ...(e.title !== undefined && { summary: e.title }),
  ...(e.description !== undefined && { description: e.description }),
  ...(e.colorId !== undefined && { colorId: e.colorId }),
  ...(e.start && { start: e.allDay ? { date: e.start } : { dateTime: e.start, timeZone: TZ } }),
  ...(e.end && { end: e.allDay ? { date: e.end } : { dateTime: e.end, timeZone: TZ } }),
});
const evUrl = (calendarId = 'primary', id?: string) =>
  `${API}/calendars/${encodeURIComponent(calendarId)}/events${id ? `/${encodeURIComponent(id)}` : ''}`;

export const googleCalendar: CalendarSource = {
  async list(from, to) {
    // Todos los calendarios marcados en tu lista de Google (no los ocultos) y sin los que solo ven disponibilidad
    const { items } = await gfetch<{ items: GCal[] }>(`${API}/users/me/calendarList`);
    const me = items.find((c) => c.primary)?.id;
    if (me) localStorage.setItem(HINT_KEY, me);
    const cals = items.filter((c) => c.selected !== false && c.accessRole !== 'freeBusyReader');
    const q = new URLSearchParams({
      timeMin: from.toISOString(), timeMax: to.toISOString(),
      singleEvents: 'true', orderBy: 'startTime', maxResults: '250',
    });
    // Un calendario que falle no tumba los demás: se avisa de cuál falló
    const results = await Promise.allSettled(cals.map((c) =>
      gfetch<{ items: GEvent[] }>(`${evUrl(c.id)}?${q}`).then((r) => r.items.map((g) => fromG(g, c))),
    ));
    const events: CalEvent[] = [];
    const errors: string[] = [];
    results.forEach((r, i) => (r.status === 'fulfilled' ? events.push(...r.value) : errors.push(cals[i].summary)));
    return { events, errors };
  },
  async create(e) {
    return fromG(await gfetch<GEvent>(evUrl(), { method: 'POST', body: JSON.stringify(toG(e)) }), { id: 'primary', summary: '', accessRole: 'owner' });
  },
  async update(id, patch, calendarId) {
    return fromG(await gfetch<GEvent>(evUrl(calendarId, id), { method: 'PATCH', body: JSON.stringify(toG(patch)) }), { id: calendarId ?? 'primary', summary: '', accessRole: 'owner' });
  },
  async remove(id, calendarId) {
    await gfetch(evUrl(calendarId, id), { method: 'DELETE' });
  },
};

// Tipos mínimos de Google Identity Services (solo lo que usamos)
declare global {
  // eslint-disable-next-line no-var
  var google: {
    accounts: {
      oauth2: {
        initTokenClient(cfg: {
          client_id: string; scope: string; hint?: string;
          callback: (r: { access_token?: string; expires_in?: string; error?: string; error_description?: string }) => void;
          error_callback?: (e: { type: string; message: string }) => void;
        }): { requestAccessToken(o?: { prompt?: string }): void };
        revoke(token: string, done: () => void): void;
      };
    };
  };
}
