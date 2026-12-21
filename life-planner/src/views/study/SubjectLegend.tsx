import { SUBJECTS, REST_COLOR } from '../../lib/study';

export function SubjectLegend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 border-b border-line px-4 py-2.5 text-xs text-muted" aria-label="Colores por asignatura">
      {SUBJECTS.map((s) => <li key={s.id} className="flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: s.color }} aria-hidden />{s.id}</li>)}
      <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: REST_COLOR }} aria-hidden />Descanso</li>
    </ul>
  );
}
