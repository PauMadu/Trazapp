import { useState } from 'react';
import { BarChart3, ChevronDown, GraduationCap } from 'lucide-react';
import { dayKey } from '../../lib/dates';
import { STUDY_END, STUDY_START } from '../../lib/study';
import { StudyDay } from './StudyDay';
import { StudyLoad } from './StudyLoad';
import { StudySubjects } from './StudySubjects';

/** Modo exámenes (temporal): horario del día, carga de las 2 semanas y progreso por asignatura. */
export default function StudyMode() {
  const [day, setDay] = useState(() => { const t = dayKey(); return t < STUDY_START ? STUDY_START : t > STUDY_END ? STUDY_END : t; });
  const [open, setOpen] = useState<{ load?: boolean; subj?: boolean }>({});
  const toggle = (k: 'load' | 'subj', Icon: typeof BarChart3, label: string) => (
    <button key={k} onClick={() => setOpen((o) => ({ ...o, [k]: !o[k] }))} aria-expanded={!!open[k]}
      className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-medium text-ink transition-colors hover:border-wine">
      <Icon size={16} aria-hidden />{label}<ChevronDown size={16} aria-hidden className={`transition-transform ${open[k] ? 'rotate-180' : ''}`} />
    </button>
  );
  return (
    <div className="space-y-4">
      <StudyDay day={day} setDay={setDay} />
      <div className="flex flex-wrap gap-2">{toggle('load', BarChart3, 'Carga')}{toggle('subj', GraduationCap, 'Asignaturas')}</div>
      {(open.load || open.subj) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {open.load && <div className={open.subj ? 'lg:col-span-7' : 'lg:col-span-12'}><StudyLoad day={day} setDay={setDay} /></div>}
          {open.subj && <div className={open.load ? 'lg:col-span-5' : 'lg:col-span-12'}><StudySubjects /></div>}
        </div>
      )}
    </div>
  );
}
