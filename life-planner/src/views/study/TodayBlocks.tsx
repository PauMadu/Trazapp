import { Check } from 'lucide-react';
import { dayKey, fmtTime } from '../../lib/dates';
import { colorOfTitle, isStudy, splitTitle } from '../../lib/study';
import { useStudyDone, useStudyEvents } from './useStudy';

/** «Hoy toca»: los bloques de estudio de hoy dentro del panel de la Agenda, junto a las tareas. */
export function TodayBlocks() {
  const { events } = useStudyEvents();
  const [done, toggle] = useStudyDone();
  const list = events.filter((e) => isStudy(e) && dayKey(new Date(e.start)) === dayKey()).sort((a, b) => a.start.localeCompare(b.start));
  if (!list.length) return null;
  return (
    <section className="mb-10" aria-label="Hoy toca">
      <h3 className="mb-3 text-2xl">Hoy toca</h3>
      <ul className="space-y-1.5">
        {list.map((e) => {
          const { head, topic } = splitTitle(e.title);
          return (
            <li key={e.id}>
              <button onClick={() => toggle(e.id)} aria-pressed={!!done[e.id]} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-left transition-colors hover:bg-sunken">
                <span className={`grid size-6 shrink-0 place-items-center rounded-full border ${done[e.id] ? 'border-wine bg-wine text-white' : 'border-line'}`}>{done[e.id] && <Check size={14} aria-hidden />}</span>
                <span className="w-24 shrink-0 text-sm text-muted tabular-nums">{fmtTime(new Date(e.start))}–{fmtTime(new Date(e.end))}</span>
                <span className="size-2.5 shrink-0 rounded-full" style={{ background: colorOfTitle(e.title) }} aria-hidden />
                <span className={`min-w-0 text-sm ${done[e.id] ? 'text-muted line-through' : ''}`}><b className="font-semibold">{head}</b> {topic}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
