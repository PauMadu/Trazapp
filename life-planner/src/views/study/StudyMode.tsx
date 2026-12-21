import { useState } from 'react';
import { dayKey } from '../../lib/dates';
import { STUDY_END, STUDY_START } from '../../lib/study';
import { StudyDay } from './StudyDay';
import { StudyLoad } from './StudyLoad';
import { StudySubjects } from './StudySubjects';

/** Modo exámenes (temporal): horario del día, carga de las 2 semanas y progreso por asignatura. */
export default function StudyMode() {
  const [day, setDay] = useState(() => { const t = dayKey(); return t < STUDY_START ? STUDY_START : t > STUDY_END ? STUDY_END : t; });
  return (
    <div className="space-y-4">
      <StudyDay day={day} setDay={setDay} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7"><StudyLoad day={day} setDay={setDay} /></div>
        <div className="lg:col-span-5"><StudySubjects /></div>
      </div>
    </div>
  );
}
