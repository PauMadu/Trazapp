import { GraduationCap } from 'lucide-react';
import { Bar, CardTitle } from '../../components/ui';
import { usePersisted } from '../../lib/store';
import { daysTo, EXAM_TIME, EXAMS, fmtDur, SUBJECTS, tally, type Subject } from '../../lib/study';
import { useStudyDone, useStudyEvents } from './useStudy';

/** Una barra por asignatura: horas hechas (bloques marcados) frente a las planificadas, foco real y cuenta atrás al examen. */
export function StudySubjects() {
  const { events } = useStudyEvents();
  const [done] = useStudyDone();
  const [exams, setExams] = usePersisted<Partial<Record<Subject, string>>>('study-exams', EXAMS);
  const [real] = usePersisted<Record<string, number>>('study-focus', {});
  const t = tally(events, done);

  return (
    <section className="card">
      <CardTitle icon={<GraduationCap size={18} />} title="Asignaturas" />
      <ul className="space-y-5">
        {[...SUBJECTS].sort((a, b) => (exams[a.id] ?? '9').localeCompare(exams[b.id] ?? '9')).map((s) => {
          const { planned, done: d } = t[s.id];
          const left = exams[s.id] ? daysTo(exams[s.id]!) : null;
          return (
            <li key={s.id}>
              <div className="mb-2 flex items-baseline justify-between gap-3">
                <p className="flex items-center gap-2.5 font-semibold"><span className="size-3 rounded-full" style={{ background: s.color }} aria-hidden />{s.id}</p>
                <p className="text-sm text-muted tabular-nums">{fmtDur(d)} <span aria-hidden>/</span><span className="sr-only">de</span> {fmtDur(planned)}</p>
              </div>
              <Bar value={planned ? d / planned : 0} color={s.color} label={`Progreso de ${s.id}`} />
              <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm text-muted">
                <span className="tabular-nums">{real[s.id] ? `Foco real · ${fmtDur(real[s.id])}` : ''}</span>
                <span className="ml-auto flex items-center gap-2">
                  <label className="flex items-center gap-2">
                    <span>Examen · {EXAM_TIME}</span>
                    <input type="date" className="field !h-9 !w-auto !py-0 text-sm" aria-label={`Fecha del examen de ${s.id}`} value={exams[s.id] ?? ''}
                      onChange={(e) => setExams((x) => ({ ...x, [s.id]: e.target.value || undefined }))} />
                  </label>
                  {left !== null && (
                    <span className={`chip ${left >= 0 && left <= 3 ? '!bg-wine !text-white' : ''}`}>{left < 0 ? 'Pasado' : left === 0 ? 'Hoy' : `Faltan ${left} ${left === 1 ? 'día' : 'días'}`}</span>
                  )}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
