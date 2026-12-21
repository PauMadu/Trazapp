import { useEffect, useState } from 'react';
import { addDays, fromKey } from '../../lib/dates';
import { readPersisted, usePersisted } from '../../lib/store';
import { STUDY_END, STUDY_START } from '../../lib/study';
import { connectGoogle, googleCalendar, googleConfigured, googleConnected, localCalendar, type CalEvent } from '../../services/calendar';

// Una sola lectura del calendario compartida por Hoy y el panel de la Agenda (caché de 5 min).
let cache: { at: number; events: CalEvent[] } | null = null;
let inflight: Promise<void> | null = null;
let renewTried = false;
const subs = new Set<() => void>();

function refresh(force = false): Promise<void> {
  if (!force && cache && Date.now() - cache.at < 5 * 60_000) return Promise.resolve();
  if (inflight) return inflight;
  const source = googleConnected() ? googleCalendar : localCalendar;
  inflight = source
    .list(fromKey(STUDY_START), addDays(fromKey(STUDY_END), 1))
    .then((r) => { cache = { at: Date.now(), events: r.events }; })
    .catch(() => { cache ??= { at: 0, events: [] }; })
    .finally(() => { inflight = null; subs.forEach((f) => f()); });
  return inflight;
}

export function useStudyEvents() {
  const [, tick] = useState(0);
  useEffect(() => {
    const f = () => tick((n) => n + 1);
    subs.add(f);
    refresh();
    const id = setInterval(() => refresh(), 60_000);
    // Misma renovación silenciosa de Google que el Plan: al abrir y, si el navegador la bloquea, en el primer toque.
    let off: (() => void) | undefined;
    if (!renewTried && readPersisted('gcal-wanted', false) && !googleConnected() && googleConfigured) {
      renewTried = true;
      const renew = () => connectGoogle(true).then(() => refresh(true), () => {});
      renew();
      window.addEventListener('pointerdown', renew, { once: true });
      off = () => window.removeEventListener('pointerdown', renew);
    }
    return () => { subs.delete(f); clearInterval(id); off?.(); };
  }, []);
  return { events: cache?.events ?? [], loaded: !!cache, connected: googleConnected(), reload: () => refresh(true) };
}

/** Bloques marcados como hechos (por id de evento). Se sincroniza con el resto de datos. */
export function useStudyDone() {
  const [done, setDone] = usePersisted<Record<string, boolean>>('study-done', {});
  const toggle = (id: string) => setDone((d) => { const n = { ...d }; if (n[id]) delete n[id]; else n[id] = true; return n; });
  return [done, toggle] as const;
}
