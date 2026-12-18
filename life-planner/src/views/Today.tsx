import { FocusGarden } from './today/FocusGarden';
import { MoodPixels } from './today/MoodPixels';
import { HabitsCard, QuickLog } from './today/QuickLog';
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
          <HabitsCard />
          <MoodPixels />
        </div>
      </div>
    </div>
  );
}
