import { CalendarCheck, Check, ChevronLeft, ChevronRight, Coffee, Play } from 'lucide-react';
import { Bar, CardTitle } from '../../components/ui';
import { addDays, dayKey, fmtTime, fromKey } from '../../lib/dates';
import { colorOfTitle, fmtDur, isStudy, minutesOf, splitTitle, STUDY_END, STUDY_START, subjectsOf } from '../../lib/study';
import { usePersisted } from '../../lib/store';
import { useNow } from '../../lib/useNow';
import type { CalEvent } from '../../services/calendar';
import { initial, type Focus } from '../today/FocusTimer';
import { useStudyDone, useStudyEvents } from './useStudy';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Tarjeta «Tu día»: línea de tiempo del día elegido, con el bloque en curso, el siguiente, pausas y marcas de hecho. */
export function StudyDay({ day, setDay }: { day: string; setDay: (k: string) => void }) {
  const { events, loaded, connected } = useStudyEvents();
  const [done, toggle] = useStudyDone();
  const [focus, setFocus] = usePersisted<Focus>('focus', initial);
  const now = useNow(30_000);
  const today = dayKey(now);
  const isToday = day === today;

  // Los eventos de las 23:00 en adelante (p. ej. «Dientes») se omiten: ensucian el horario.
  const list = events
    .filter((e) => !e.allDay && dayKey(new Date(e.start)) === day && new Date(e.start).getHours() < 23)
    .sort((a, b) => a.start.localeCompare(b.start));
  const blocks = list.filter(isStudy);
  const doneN = blocks.filter((b) => done[b.id]).length;
  const totalMin = blocks.reduce((s, b) => s + minutesOf(b), 0);
  const nowMs = now.getTime();
  const nextId = isToday ? list.find((e) => new Date(e.start).getTime() > nowMs)?.id : undefined;

  const start = (e: CalEvent) => {
    const mins = Math.max(15, Math.min(50, Math.round(minutesOf(e))));
    setFocus({ mode: 'focus', minutes: mins, endAt: Date.now() + mins * 60_000, remaining: mins * 60_000, label: e.title, subject: subjectsOf(e.title)[0] });
    document.getElementById('foco')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const nav = (
    <div className="flex items-center gap-1">
      {!isToday && <button className="btn-ghost min-h-10 px-3 text-sm" onClick={() => setDay(today)}>Hoy</button>}
      <button className="icon-btn" aria-label="Día anterior" disabled={day <= STUDY_START} onClick={() => setDay(dayKey(addDays(fromKey(day), -1)))}><ChevronLeft size={20} /></button>
      <button className="icon-btn" aria-label="Día siguiente" disabled={day >= STUDY_END} onClick={() => setDay(dayKey(addDays(fromKey(day), 1)))}><ChevronRight size={20} /></button>
    </div>
  );

  return (
    <section className="card">
      <CardTitle icon={<CalendarCheck size={18} />} title={isToday ? 'Tu día' : 'Horario del día'} extra={nav} />
      <div className="-mt-2 mb-5 space-y-3">
        <p className="text-sm text-muted">
          {cap(fromKey(day).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }))}
          {blocks.length > 0 && <> · <span className="tabular-nums">{doneN} de {blocks.length} bloques</span> · {fmtDur(totalMin)} de estudio</>}
        </p>
        {blocks.length > 0 && <Bar value={doneN / blocks.length} color="var(--color-wine)" label="Bloques completados" />}
      </div>

      {!loaded ? (
        <p className="text-sm text-muted">Cargando tu horario…</p>
      ) : list.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">
          {connected ? 'Día libre. Nada programado: descansa.' : 'No veo eventos. Si ya tienes el horario en Google Calendar, abre Plan y pulsa «Conectar Google Calendar».'}
        </p>
      ) : (
        <ol className="space-y-2">
          {list.map((e, i) => {
            const s = new Date(e.start), en = new Date(e.end);
            const c = colorOfTitle(e.title);
            const study = isStudy(e);
            const { head, topic } = splitTitle(e.title);
            const live = isToday && s.getTime() <= nowMs && nowMs < en.getTime();
            const isDone = !!done[e.id];
            const running = !!focus.endAt && focus.label === e.title;
            const prev = list[i - 1];
            const gap = prev ? (s.getTime() - new Date(prev.end).getTime()) / 60_000 : 0;
            return (
              <li key={e.id} className="contents">
                {gap >= 40 && (
                  <div className="flex items-center gap-3 px-3 py-1 text-xs text-muted" aria-label={`Pausa de ${fmtDur(gap)}`}>
                    <Coffee size={14} aria-hidden />
                    <span className="h-px flex-1 border-t border-dashed border-line" aria-hidden />
                    <span className="tabular-nums">Pausa · {fmtDur(gap)}</span>
                  </div>
                )}
                <div className={`relative flex items-stretch gap-3 overflow-hidden rounded-xl border p-3 transition-colors sm:gap-4 sm:p-4 ${live ? 'border-wine/70' : 'border-line'} ${isDone ? 'opacity-60' : ''}`}
                  style={{ background: c ? `color-mix(in oklab, ${c} 8%, var(--color-surface))` : 'var(--color-surface)' }}>
                  <span className="w-1 shrink-0 rounded-full" style={{ background: c ?? 'var(--color-line)' }} aria-hidden />
                  <div className="w-12 shrink-0 text-sm tabular-nums sm:w-14">
                    <p className="font-semibold">{fmtTime(s)}</p>
                    <p className="text-muted">{fmtTime(en)}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      {head && <span className="text-xs font-semibold tracking-wide text-muted uppercase">{head}</span>}
                      {live && <span className="rounded-full bg-wine px-2 py-0.5 text-xs font-semibold text-white">Ahora</span>}
                      {!live && e.id === nextId && <span className="rounded-full bg-sunken px-2 py-0.5 text-xs font-medium text-muted tabular-nums">Siguiente · en {fmtDur((s.getTime() - nowMs) / 60_000)}</span>}
                      {running && <span className="rounded-full bg-primary-soft px-2 py-0.5 text-xs font-semibold text-accent-ink">Foco en marcha</span>}
                    </div>
                    <p className={`mt-0.5 font-medium break-words ${isDone ? 'line-through decoration-muted' : ''}`}>{topic}</p>
                    <p className="text-xs text-muted tabular-nums">{fmtDur(minutesOf(e))}</p>
                    {live && <div className="mt-2 h-1 overflow-hidden rounded-full bg-sunken" aria-hidden><div className="h-full rounded-full bg-wine" style={{ width: `${((nowMs - s.getTime()) / (en.getTime() - s.getTime())) * 100}%` }} /></div>}
                  </div>
                  <div className="flex shrink-0 flex-col items-center justify-center gap-1.5 sm:flex-row">
                    {study && isToday && !isDone && !running && (
                      <button className="icon-btn size-11 border border-line" aria-label={`Empezar ${e.title} con el temporizador`} title="Empezar con el temporizador" onClick={() => start(e)}><Play size={16} aria-hidden /></button>
                    )}
                    {study && (
                      <button aria-pressed={isDone} aria-label={isDone ? `Desmarcar ${e.title}` : `Marcar ${e.title} como hecho`} onClick={() => toggle(e.id)}
                        className={`grid size-11 place-items-center rounded-full border transition-colors ${isDone ? 'border-wine bg-wine text-white' : 'border-line text-muted hover:border-ink hover:text-ink'}`}>
                        <Check size={18} aria-hidden />
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {isToday && now.getHours() >= 20 && list.length > 0 && <p className="mt-5 text-center font-display text-xl text-muted italic">Por hoy ya está. La noche es tuya.</p>}
    </section>
  );
}
