import { lazy, Suspense } from 'react';
import { examsActive, studyActive } from '../lib/study';
import { FocusTimer } from './today/FocusTimer';
import { MoodPixels } from './today/MoodPixels';
import { HabitsCard, QuickLog } from './today/QuickLog';
import { Reading } from './today/Reading';
import { Readiness } from './today/Readiness';
import { WaterBottle } from './today/WaterBottle';
import WeeklyReview from './today/WeeklyReview';

const StudyMode = lazy(() => import('./study/StudyMode')); // modo exámenes: temporal
const ExamCountdown = lazy(() => import('./study/ExamCountdown'));

export default function Today() {
  return (
    <div className="space-y-4">
      {studyActive() ? <Suspense fallback={null}><StudyMode /></Suspense> : examsActive() && <Suspense fallback={null}><ExamCountdown /></Suspense>}
      <Readiness />
      <QuickLog />
      <WeeklyReview />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-8"><FocusTimer /></div>
        <div className="lg:col-span-4"><WaterBottle /></div>
        <div className="lg:col-span-7"><Reading /></div>
        <div className="space-y-4 lg:col-span-5">
          <HabitsCard />
          <MoodPixels />
        </div>
      </div>
    </div>
  );
}
