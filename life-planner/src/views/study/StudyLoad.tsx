import { Activity } from 'lucide-react';
import { CardTitle } from '../../components/ui';
import { addDays, dayKey, fromKey } from '../../lib/dates';
import { fmtDur, isRest, isStudy, levelOf, loadByDay, STUDY_START } from '../../lib/study';
import { useStudyEvents } from './useStudy';

const COLOR = { ligero: 'color-mix(in oklab, var(--color-accent) 65%, transparent)', intenso: 'var(--color-accent-ink)', 'muy cargado': 'var(--color-wine)' } as const;
const MAX_H = 9;
const DAYS = 14;

/** 14 días de un vistazo: columnas = horas de estudio, punto verde = hay descanso (paseo). Tocar una columna abre ese día. */
export function StudyLoad({ day, setDay }: { day: string; setDay: (k: string) => void }) {
  const { events } = useStudyEvents();
  const load = loadByDay(events);
  const rest = new Set(events.filter((e) => isRest(e.title)).map((e) => dayKey(new Date(e.start))));
  const today = dayKey();
  const days = Array.from({ length: DAYS }, (_, i) => addDays(fromKey(STUDY_START), i));
  const sel = days.find((d) => dayKey(d) === day);
  const selH = load[day] ?? 0;
  const selN = events.filter((e) => isStudy(e) && dayKey(new Date(e.start)) === day).length;

  return (
    <section className="card">
      <CardTitle icon={<Activity size={18} />} title="Carga" />
      <div className="grid gap-1 sm:gap-2" style={{ gridTemplateColumns: `repeat(${DAYS},minmax(0,1fr))` }}>
        {days.map((d) => {
          const k = dayKey(d);
          const h = load[k] ?? 0;
          const lvl = levelOf(h);
          const wd = d.toLocaleDateString('es-ES', { weekday: 'long' });
          return (
            <button key={k} onClick={() => setDay(k)} aria-pressed={k === day}
              aria-label={`${wd} ${d.getDate()}: ${h ? fmtDur(h * 60) + ' de estudio, ' + lvl : 'sin estudio'}${rest.has(k) ? ', con descanso' : ''}`}
              className={`flex min-h-11 flex-col items-center rounded-md px-0.5 pt-1 pb-1.5 transition-colors ${k === day ? 'bg-sunken' : 'hover:bg-sunken/60'}`}>
              <span className="hidden h-4 text-[11px] text-muted tabular-nums sm:block">{h ? String(Math.round(h * 10) / 10).replace('.', ',') : ''}</span>
              <span className="flex h-28 w-full items-end justify-center">
                <span className="animate-grow w-full max-w-5 rounded-t-sm" style={{ height: h ? `${Math.max(6, (h / MAX_H) * 100)}%` : 2, background: h ? COLOR[lvl] : 'var(--color-line)' }} />
              </span>
              <span className={`mt-1.5 size-1.5 rounded-full ${rest.has(k) ? '' : 'opacity-0'}`} style={{ background: 'var(--s-rest)' }} aria-hidden />
              <span className="text-[11px] text-muted capitalize">{wd.charAt(0)}</span>
              <span className={`text-xs font-semibold tabular-nums ${k === today ? 'text-wine' : ''}`}>{d.getDate()}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-4 text-sm text-muted" aria-live="polite">
        {sel && <>{sel.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })} · </>}
        {selH ? <><span className="tabular-nums">{fmtDur(selH * 60)}</span> de estudio en {selN} {selN === 1 ? 'bloque' : 'bloques'} · <b className="font-semibold text-ink">{levelOf(selH)}</b></> : 'sin estudio'}
      </p>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {([['ligero', 'menos de 5 h'], ['intenso', '5–7 h'], ['muy cargado', 'más de 7 h']] as const).map(([l, r]) => (
          <li key={l} className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: COLOR[l] }} aria-hidden />{l[0].toUpperCase() + l.slice(1)} · {r}</li>
        ))}
        <li className="flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: 'var(--s-rest)' }} aria-hidden />Descanso</li>
      </ul>
    </section>
  );
}
