import { useCallback, useEffect, useRef, useState } from 'react';
import { CalendarDays, Check, ChevronLeft, ChevronRight, CloudOff, Link2, Link2Off, Loader2, RefreshCw, Trash2 } from 'lucide-react';
import { PlanSummary } from './agenda/PlanSummary';
import { useNarrow } from '../lib/useNarrow';
import { addDays, dayKey, fmtTime, fromKey, snapMinutes, startOfWeek } from '../lib/dates';
import { layoutLanes } from '../lib/agenda';
import { usePersisted } from '../lib/store';
import { useNow } from '../lib/useNow';
import {
  CATEGORIES, categoryOf, connectGoogle, disconnectGoogle, googleCalendar, googleConfigured, googleConnected,
  localCalendar, type CalEvent, type CalendarSource,
} from '../services/calendar';
import { Modal, Segmented } from '../components/ui';
import { colorOfTitle, studyActive } from '../lib/study';
import { SubjectLegend } from './study/SubjectLegend';
import { useStudyDone } from './study/useStudy';

/** Color final de un evento: asignatura (modo exámenes) > color de Google > categoría. */
const evColor = (e: CalEvent) => colorOfTitle(e.title) ?? e.color ?? categoryOf(e.colorId).color;

const H_START = 6;
const H_END = 24;
const PX = 52; // px por hora
const STEP = 15;
const minutesOf = (d: Date) => d.getHours() * 60 + d.getMinutes();

type Draft = { id?: string; calendarId?: string; title: string; date: string; start: string; end: string; colorId: string; description: string };
type Drag = { id: string; day: number; startMin: number; offsetMin: number; dur: number; x0: number; y0: number; moved: boolean };

/** Posición (0 = lunes) de una fecha dentro de su semana. */
const todayIdx = (t: Date) => Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime() - startOfWeek(t).getTime()) / 86_400_000);

export default function Agenda() {
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [events, setEvents] = useState<CalEvent[]>([]);
  const [status, setStatus] = useState<'idle' | 'loading' | 'saving'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [syncedAt, setSyncedAt] = useState<Date | null>(null);
  const [wantsGoogle, setWantsGoogle] = usePersisted('gcal-wanted', false);
  const [connected, setConnected] = useState(googleConnected());
  const [draft, setDraft] = useState<Draft | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const now = useNow(60_000);
  const [studyDone] = useStudyDone();

  const source: CalendarSource = connected ? googleCalendar : localCalendar;
  const narrow = useNarrow();
  const [view, setView] = usePersisted<'tablero' | 'horas'>('plan-view', 'tablero');
  const [selIdx, setSelIdx] = useState(() => todayIdx(new Date()));
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  // En móvil solo se ve un día a ancho completo; las 7 columnas quedarían ilegibles.
  const days = narrow ? [weekDays[selIdx]] : weekDays;
  const idxOf = (d: Date) => Math.round((d.getTime() - weekStart.getTime()) / 86_400_000);
  const cols = `3.5rem repeat(${days.length},minmax(0,1fr))`;

  const load = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const r = await source.list(weekStart, addDays(weekStart, 7));
      setEvents(r.events);
      if (r.errors.length) setError(`No se pudo leer: ${r.errors.join(', ')}`);
      setSyncedAt(new Date());
    } catch (e) {
      setError((e as Error).message);
      setConnected(googleConnected());
    } finally {
      setStatus('idle');
    }
  }, [source, weekStart]);

  useEffect(() => { load(); }, [load]);

  // Sesión permanente «de verdad»: si ya conectaste antes y el token caducó, se renueva solo.
  // Primero al abrir; si el navegador bloquea la ventana sin gesto, en el primer toque.
  useEffect(() => {
    if (!wantsGoogle || connected || !googleConfigured) return;
    const renew = () => connectGoogle(true).then(() => setConnected(true), () => {});
    renew();
    window.addEventListener('pointerdown', renew, { once: true });
    return () => window.removeEventListener('pointerdown', renew);
  }, [wantsGoogle, connected]);

  /** Aplica un cambio en local al momento y lo confirma con la fuente; si falla, recarga. */
  async function mutate(run: () => Promise<unknown>, optimistic?: (evs: CalEvent[]) => CalEvent[]) {
    if (optimistic) setEvents(optimistic);
    setStatus('saving');
    setError(null);
    try {
      await run();
      setSyncedAt(new Date());
    } catch (e) {
      setError((e as Error).message);
      setConnected(googleConnected());
      load();
    } finally {
      setStatus('idle');
    }
  }

  async function connect() {
    try {
      await connectGoogle();
      setWantsGoogle(true);
      setConnected(true);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  // ---------- Arrastrar y soltar (pointer events: ratón y táctil) ----------
  function onPointerDown(e: React.PointerEvent, ev: CalEvent) {
    if (ev.allDay || ev.readOnly || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const s = new Date(ev.start);
    const rect = e.currentTarget.getBoundingClientRect();
    const d: Drag = {
      id: ev.id, day: Math.floor((s.getTime() - weekStart.getTime()) / 86_400_000), startMin: minutesOf(s),
      offsetMin: ((e.clientY - rect.top) / PX) * 60, dur: (new Date(ev.end).getTime() - s.getTime()) / 60_000,
      x0: e.clientX, y0: e.clientY, moved: false,
    };
    dragRef.current = d;
  }
  function onPointerMove(e: React.PointerEvent) {
    const d = dragRef.current;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 5) return;
    const col = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-day]');
    if (!col) return;
    const top = col.getBoundingClientRect().top;
    const startMin = snapMinutes(((e.clientY - top) / PX) * 60 + H_START * 60 - d.offsetMin, STEP, H_START * 60, H_END * 60 - d.dur);
    dragRef.current = { ...d, moved: true, day: Number(col.dataset.day), startMin };
    setDrag(dragRef.current);
  }
  function onPointerUp(ev: CalEvent) {
    const d = dragRef.current;
    dragRef.current = null;
    setDrag(null);
    if (!d) return;
    if (!d.moved) return openEdit(ev);
    const start = addDays(weekStart, d.day);
    start.setMinutes(d.startMin);
    const end = new Date(start.getTime() + d.dur * 60_000);
    if (start.toISOString() === new Date(ev.start).toISOString()) return;
    const patch = { start: start.toISOString(), end: end.toISOString() };
    mutate(() => source.update(ev.id, patch, ev.calendarId), (evs) => evs.map((x) => (x.id === ev.id ? { ...x, ...patch } : x)));
  }

  // ---------- Editor ----------
  function openNew(day: Date, minute: number) {
    const t = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    setDraft({ title: '', date: dayKey(day), start: t(minute), end: t(Math.min(minute + 60, 23 * 60 + 59)), colorId: CATEGORIES[0].colorId, description: '' });
  }
  function openEdit(ev: CalEvent) {
    if (ev.readOnly) return;
    if (ev.allDay) return setDraft({ id: ev.id, calendarId: ev.calendarId, title: ev.title, date: ev.start, start: '', end: '', colorId: ev.colorId ?? '7', description: ev.description ?? '' });
    const s = new Date(ev.start), e = new Date(ev.end);
    setDraft({ id: ev.id, calendarId: ev.calendarId, title: ev.title, date: dayKey(s), start: fmtTime(s), end: fmtTime(e), colorId: ev.colorId ?? '7', description: ev.description ?? '' });
  }
  function save(d: Draft) {
    const allDay = !d.start;
    const at = (hhmm: string) => { const x = fromKey(d.date); const [h, m] = hhmm.split(':').map(Number); x.setHours(h, m); return x.toISOString(); };
    const body = allDay
      ? { title: d.title, colorId: d.colorId, description: d.description }
      : { title: d.title, colorId: d.colorId, description: d.description, start: at(d.start), end: at(d.end), allDay: false };
    setDraft(null);
    if (d.id) mutate(() => source.update(d.id!, body, d.calendarId), (evs) => evs.map((x) => (x.id === d.id ? { ...x, ...body } : x)));
    else mutate(async () => { const created = await source.create(body as Omit<CalEvent, 'id'>); setEvents((evs) => [...evs, created]); });
  }
  function remove(id: string, calendarId?: string) {
    setDraft(null);
    mutate(() => source.remove(id, calendarId), (evs) => evs.filter((x) => x.id !== id));
  }

  const timed = events.filter((e) => !e.allDay);
  const nowTop = ((minutesOf(now) - H_START * 60) / 60) * PX;

  return (
    <div className="space-y-4">
    <section className="card p-0">
      {/* Barra superior */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-line p-3 sm:p-4">
        <div className="flex w-full items-center gap-1 sm:w-auto">
          <button className="icon-btn" aria-label="Semana anterior" onClick={() => setWeekStart(addDays(weekStart, -7))}><ChevronLeft size={20} /></button>
          <button className="btn-ghost min-h-10 px-3 text-sm" onClick={() => { const t = new Date(); setWeekStart(startOfWeek(t)); setSelIdx(todayIdx(t)); }}>Hoy</button>
          <button className="icon-btn" aria-label="Semana siguiente" onClick={() => setWeekStart(addDays(weekStart, 7))}><ChevronRight size={20} /></button>
          <h2 className="ml-auto flex min-w-0 items-center gap-2 text-xl whitespace-nowrap sm:ml-2 sm:text-2xl">
            <CalendarDays size={20} className="hidden text-muted sm:block" aria-hidden />
            {weekStart.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })} – {addDays(weekStart, 6).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}
          </h2>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <Segmented label="Vista del plan" value={view} onChange={setView} options={[{ value: 'tablero', label: 'Tablero' }, { value: 'horas', label: 'Horas' }]} />
          <span className="mr-auto flex items-center gap-1.5 text-sm text-muted sm:mr-0" aria-live="polite">
            {status !== 'idle' ? <><Loader2 size={16} className="animate-spin" aria-hidden /> {status === 'loading' ? 'Cargando…' : 'Guardando…'}</>
              : syncedAt && <>{connected ? 'Sincronizado' : 'Guardado en local'} a las {fmtTime(syncedAt)}</>}
          </span>
          <button className="icon-btn" aria-label="Recargar" onClick={load}><RefreshCw size={18} /></button>
          {!googleConfigured ? (
            <span className="chip" title="Añade VITE_GOOGLE_CLIENT_ID en .env.local (ver README)"><CloudOff size={14} aria-hidden /> Modo local · falta configurar Google</span>
          ) : connected ? (
            <button className="btn-ghost min-h-10 text-sm" onClick={() => { disconnectGoogle(); setWantsGoogle(false); setConnected(false); }}>
              <span className="size-2 rounded-full bg-up" aria-hidden /> Google Calendar <Link2Off size={16} aria-label="Desconectar" />
            </button>
          ) : (
            <button className="btn-ghost min-h-10 text-sm" onClick={connect}>
              <Link2 size={16} aria-hidden /> {wantsGoogle ? 'Reconectar Google' : 'Conectar Google Calendar'}
            </button>
          )}
        </div>
      </div>
      {studyActive() && <SubjectLegend />}
      {error && <p role="alert" className="border-b border-line bg-down/10 px-4 py-2 text-sm font-medium text-down">{error}</p>}

      {/* Rejilla semanal */}
      {narrow && view === 'horas' && (
        <div role="tablist" aria-label="Día de la semana" className="grid grid-cols-7 gap-1 border-b border-line p-2">
          {weekDays.map((d, i) => {
            const k = dayKey(d);
            const isToday = k === dayKey(now);
            const has = events.some((e) => (e.allDay ? e.start <= k && e.end > k : dayKey(new Date(e.start)) === k));
            return (
              <button key={k} role="tab" aria-selected={i === selIdx} onClick={() => setSelIdx(i)}
                className={`flex min-h-14 flex-col items-center justify-center rounded-xl text-sm font-semibold transition-colors ${i === selIdx ? 'bg-ink text-canvas' : isToday ? 'bg-primary-soft text-ink' : 'text-muted'}`}>
                <span className="text-xs capitalize">{d.toLocaleDateString('es-ES', { weekday: 'narrow' })}</span>
                <span className="font-sans tracking-tight text-base font-semibold tabular-nums">{d.getDate()}</span>
                <span className={`mt-0.5 size-1.5 rounded-full ${has ? (i === selIdx ? 'bg-canvas' : 'bg-primary') : 'bg-transparent'}`} aria-hidden />
              </button>
            );
          })}
        </div>
      )}
      {view === 'tablero' ? (
        <div className="grid grid-cols-1 gap-3 p-3 sm:p-4 md:grid-cols-7">
          {weekDays.map((d) => {
            const k = dayKey(d);
            const isToday = k === dayKey(now);
            const list = events
              .filter((e) => (e.allDay ? e.start <= k && e.end > k : dayKey(new Date(e.start)) === k))
              .sort((x, y) => x.start.localeCompare(y.start));
            return (
              <div key={k} className={`flex min-w-0 flex-col rounded-lg border p-2 ${isToday ? 'border-accent bg-primary-soft/40' : 'border-line bg-canvas'}`}>
                <p className="flex items-baseline justify-between px-1 pb-2 text-sm">
                  <span className={`capitalize ${isToday ? 'font-semibold text-accent-ink' : 'text-muted'}`}>{d.toLocaleDateString('es-ES', { weekday: 'short' })}</span>
                  <span className="font-semibold tabular-nums">{d.getDate()}</span>
                </p>
                {list.map((e) => (
                  <button key={e.id} onClick={() => openEdit(e)} disabled={e.readOnly}
                    className={`lift mb-1.5 w-full rounded-md border border-transparent border-l-4 p-2.5 text-left text-sm disabled:cursor-default ${studyDone[e.id] ? 'opacity-55' : ''}`}
                    style={{ background: `color-mix(in oklab, ${evColor(e)} 16%, var(--color-surface))`, borderLeftColor: evColor(e) }}>
                    {!e.allDay && <span className="block text-xs text-muted tabular-nums">{fmtTime(new Date(e.start))}</span>}
                    <span className={`block font-medium break-words ${studyDone[e.id] ? 'line-through' : ''}`}>{studyDone[e.id] && <Check size={13} className="mr-1 inline" aria-label="Hecho" />}{e.title}</span>
                  </button>
                ))}
                <button className="mt-auto min-h-10 rounded-md px-1 text-left text-sm text-muted transition-colors hover:text-ink" onClick={() => openNew(d, 9 * 60)}>+ Añadir</button>
              </div>
            );
          })}
        </div>
      ) : (<>
      <div className="overflow-x-auto">
        <div className={narrow ? '' : 'min-w-[760px]'}>
          <div className="sticky top-0 z-10 grid border-b border-line bg-surface" style={{ gridTemplateColumns: cols }}>
            <div />
            {days.map((d) => {
              const today = dayKey(d) === dayKey(now);
              const allDay = events.filter((e) => e.allDay && e.start <= dayKey(d) && e.end > dayKey(d));
              return (
                <div key={dayKey(d)} className="min-w-0 border-l border-line px-2 py-2">
                  <p className={`text-sm font-medium capitalize ${today ? 'text-primary-ink' : 'text-muted'}`}>{d.toLocaleDateString('es-ES', { weekday: 'short' })}</p>
                  <p className={`grid size-9 place-items-center rounded-full font-sans tracking-tight text-lg font-semibold ${today ? 'bg-primary text-primary-fg' : ''}`}>{d.getDate()}</p>
                  {allDay.map((e) => (
                    <button key={e.id} onClick={() => openEdit(e)} className="mt-1 block w-full truncate rounded-md px-1.5 py-0.5 text-left text-xs font-semibold text-white" style={{ background: evColor(e) }}>{e.title}</button>
                  ))}
                </div>
              );
            })}
          </div>

          <div className="grid" style={{ height: (H_END - H_START) * PX, gridTemplateColumns: cols }}>
            <div className="relative">
              {Array.from({ length: H_END - H_START }, (_, i) => (
                <span key={i} className="absolute right-2 -translate-y-1/2 text-xs text-muted tabular-nums" style={{ top: i * PX }}>{i ? `${H_START + i}:00` : ''}</span>
              ))}
            </div>
            {days.map((d) => {
              const di = idxOf(d);
              const k = dayKey(d);
              const dayEvents = timed.filter((e) => dayKey(new Date(e.start)) === k);
              const lanes = layoutLanes(dayEvents.map((e) => ({ id: e.id, start: minutesOf(new Date(e.start)), end: minutesOf(new Date(e.start)) + (new Date(e.end).getTime() - new Date(e.start).getTime()) / 60_000 })));
              const dragged = drag && drag.day === di ? timed.find((e) => e.id === drag.id) : null;
              return (
                <div
                  key={k} data-day={di}
                  className="relative border-l border-line"
                  style={{ backgroundImage: `repeating-linear-gradient(to bottom, var(--color-line) 0 1px, transparent 1px ${PX}px)` }}
                  onClick={(e) => {
                    if (e.target !== e.currentTarget) return;
                    const m = snapMinutes(((e.clientY - e.currentTarget.getBoundingClientRect().top) / PX) * 60 + H_START * 60 - 30, 30, H_START * 60, 23 * 60);
                    openNew(d, m);
                  }}
                >
                  {dayEvents.map((ev) => {
                    const s = new Date(ev.start);
                    const dur = (new Date(ev.end).getTime() - s.getTime()) / 60_000;
                    const l = lanes.get(ev.id)!;
                    return (
                      <EventBlock key={ev.id} ev={ev} top={((minutesOf(s) - H_START * 60) / 60) * PX} height={(dur / 60) * PX}
                        left={`${(l.lane / l.lanes) * 100}%`} width={`${100 / l.lanes}%`} faded={drag?.id === ev.id} done={!!studyDone[ev.id]} onOpen={() => openEdit(ev)}
                        onPointerDown={(e) => onPointerDown(e, ev)} onPointerMove={onPointerMove} onPointerUp={() => onPointerUp(ev)} />
                    );
                  })}
                  {dragged && drag && (
                    <EventBlock ev={dragged} ghost top={((drag.startMin - H_START * 60) / 60) * PX} height={(drag.dur / 60) * PX} left="0" width="100%" />
                  )}
                  {k === dayKey(now) && nowTop > 0 && (
                    <div aria-hidden className="pointer-events-none absolute inset-x-0 z-20 h-0.5 bg-down" style={{ top: nowTop }}>
                      <span className="absolute -top-1 -left-1 size-2.5 rounded-full bg-down" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <p className="border-t border-line px-4 py-3 text-sm text-muted">Toca un hueco para crear un evento · arrastra un bloque para moverlo · tócalo para editarlo.</p>
      </>)}

      <EventEditor draft={draft} onClose={() => setDraft(null)} onSave={save} onDelete={remove} />
    </section>
    <PlanSummary />
    </div>
  );
}

// El bloque original conserva la captura del puntero durante el arrastre; el fantasma solo dibuja el destino.
function EventBlock({ ev, top, height, left, width, ghost, faded, done, onOpen, ...handlers }: {
  ev: CalEvent; top: number; height: number; left: string; width: string; ghost?: boolean; faded?: boolean; done?: boolean; onOpen?: () => void;
  onPointerDown?: (e: React.PointerEvent) => void; onPointerMove?: (e: React.PointerEvent) => void; onPointerUp?: () => void;
}) {
  const cat = { color: evColor(ev) };
  const s = new Date(ev.start);
  return (
    <button
      {...handlers}
      onPointerCancel={handlers.onPointerUp}
      onClick={(e) => { e.stopPropagation(); if (e.detail === 0) onOpen?.(); /* detail 0 = teclado */ }}
      tabIndex={ghost ? -1 : 0}
      aria-hidden={ghost || undefined}
      className={`absolute z-10 touch-none overflow-hidden rounded-lg border-l-4 px-2 py-1 text-left text-xs transition-shadow select-none hover:shadow-md ${ghost ? 'pointer-events-none z-30 opacity-95 shadow-lg ring-2 ring-ink/20' : faded ? 'cursor-grabbing opacity-35' : done ? 'cursor-grab opacity-55' : 'cursor-grab'}`}
      style={{ top, height: Math.max(height - 2, 22), left, width: `calc(${width} - 4px)`, marginLeft: 2, background: `color-mix(in oklab, ${cat.color} 18%, var(--color-surface))`, borderColor: cat.color }}
    >
      <span className="block truncate font-semibold text-ink">{ev.title}</span>
      {height > 34 && <span className="block truncate text-muted tabular-nums">{fmtTime(s)} – {fmtTime(new Date(ev.end))}</span>}
    </button>
  );
}

function EventEditor({ draft, onClose, onSave, onDelete }: {
  draft: Draft | null; onClose: () => void; onSave: (d: Draft) => void; onDelete: (id: string, calendarId?: string) => void;
}) {
  const [d, setD] = useState<Draft | null>(draft);
  const [err, setErr] = useState('');
  useEffect(() => { setD(draft); setErr(''); }, [draft]);
  const allDay = d && !d.start && d.id;
  return (
    <Modal open={!!draft} onClose={onClose} title={draft?.id ? 'Editar evento' : 'Nuevo evento'}>
      {d && (
        <form className="space-y-4" onSubmit={(e) => {
          e.preventDefault();
          if (!d.title.trim()) return setErr('Ponle un título.');
          if (!allDay && d.end <= d.start) return setErr('La hora de fin debe ser posterior a la de inicio.');
          onSave({ ...d, title: d.title.trim() });
        }}>
          <div><label className="label" htmlFor="ev-t">Título</label>
            <input id="ev-t" autoFocus className="field" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} /></div>
          {!allDay && (
            <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)] gap-2">
              <div><label className="label" htmlFor="ev-d">Día</label><input id="ev-d" type="date" className="field" value={d.date} onChange={(e) => setD({ ...d, date: e.target.value })} /></div>
              <div><label className="label" htmlFor="ev-s">Inicio</label><input id="ev-s" type="time" step={900} className="field" value={d.start} onChange={(e) => setD({ ...d, start: e.target.value })} /></div>
              <div><label className="label" htmlFor="ev-e">Fin</label><input id="ev-e" type="time" step={900} className="field" value={d.end} onChange={(e) => setD({ ...d, end: e.target.value })} /></div>
            </div>
          )}
          <fieldset>
            <legend className="label">Categoría (color en Google Calendar)</legend>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <button type="button" key={c.colorId} onClick={() => setD({ ...d, colorId: c.colorId })} aria-pressed={d.colorId === c.colorId}
                  className={`flex min-h-10 items-center gap-2 rounded-lg border px-2.5 text-sm font-medium ${d.colorId === c.colorId ? 'border-ink' : 'border-line'}`}>
                  <span className="size-3.5 rounded-full" style={{ background: c.color }} aria-hidden />{c.name}
                </button>
              ))}
            </div>
          </fieldset>
          <div><label className="label" htmlFor="ev-n">Notas</label>
            <textarea id="ev-n" rows={2} className="field py-2" value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} /></div>
          {err && <p role="alert" className="text-sm font-medium text-down">{err}</p>}
          <div className="flex gap-2">
            <button className="btn-primary flex-1">Guardar</button>
            {d.id && <button type="button" className="btn-ghost text-down" onClick={() => confirm('¿Borrar este evento?') && onDelete(d.id!, d.calendarId)}><Trash2 size={18} aria-hidden /> Borrar</button>}
          </div>
        </form>
      )}
    </Modal>
  );
}
