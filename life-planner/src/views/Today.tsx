import { ListChecks } from 'lucide-react';
import { CardTitle } from '../components/ui';
import { FocusGarden } from './today/FocusGarden';
import { MoodPixels } from './today/MoodPixels';
import { Habits, QuickLog } from './today/QuickLog';
import { Reading } from './today/Reading';
import { WaterBottle } from './today/WaterBottle';

export default function Today() {
  return (
    <div className="space-y-4">
      <QuickLog />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-8"><FocusGarden /></div>
        <div className="lg:col-span-4"><WaterBottle /></div>
        <div className="lg:col-span-7"><Reading /></div>
        <div className="space-y-4 lg:col-span-5">
          <section className="card">
            <CardTitle icon={<ListChecks size={18} />} title="Hábitos de hoy" />
            <Habits />
          </section>
          <MoodPixels />
        </div>
      </div>
    </div>
  );
}
