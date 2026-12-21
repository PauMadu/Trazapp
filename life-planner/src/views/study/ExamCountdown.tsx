import { GraduationCap } from 'lucide-react';
import { CardTitle } from '../../components/ui';
import { fromKey } from '../../lib/dates';
import { usePersisted } from '../../lib/store';
import { daysTo, EXAM_TIME, EXAMS, SUBJECTS, type Subject } from '../../lib/study';

/** Cuenta atrás de los exámenes: se ve tras acabar el horario detallado y hasta el último examen. */
export default function ExamCountdown() {
  const [exams] = usePersisted<Partial<Record<Subject, string>>>('study-exams', EXAMS);
  const list = SUBJECTS.filter((s) => exams[s.id]).map((s) => ({ ...s, date: exams[s.id]!, left: daysTo(exams[s.id]!) })).sort((a, b) => a.date.localeCompare(b.date));
  return (
    <section className="card">
      <CardTitle icon={<GraduationCap size={18} />} title="Exámenes" />
      <ul className="divide-y divide-line">
        {list.map((e) => (
          <li key={e.id} className={`flex items-center gap-3 py-3 ${e.left < 0 ? 'opacity-50' : ''}`}>
            <span className="size-3 shrink-0 rounded-full" style={{ background: e.color }} aria-hidden />
            <span className="font-semibold">{e.id}</span>
            <span className="ml-auto text-sm text-muted tabular-nums">{fromKey(e.date).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })} · {EXAM_TIME}</span>
            <span className={`chip tabular-nums ${e.left >= 0 && e.left <= 3 ? '!bg-wine !text-white' : ''}`}>{e.left < 0 ? 'Hecho' : e.left === 0 ? 'Hoy' : `Faltan ${e.left} ${e.left === 1 ? 'día' : 'días'}`}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
