import { useLayoutEffect, useRef, useState } from 'react';
import { CalendarHeart, Check, Flag, Mountain, Plus, Trash2 } from 'lucide-react';
import { DAY_MS, daysUntilYearly, fromKey } from '../lib/dates';
import { uid, usePersisted } from '../lib/store';
import { useNow } from '../lib/useNow';
import { sampleDates, sampleGoals, type Goal, type ImportantDate } from '../data/sample';
import { CardTitle, Modal } from '../components/ui';

/** Próxima fecha (a las 00:00) de un evento: anual 'MM-DD' o puntual 'YYYY-MM-DD'. */
function nextDate(d: ImportantDate, now: Date): Date {
  if (!d.yearly) return fromKey(d.date);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return new Date(today.getTime() + daysUntilYearly(d.date, now) * DAY_MS);
}

export default function Goals() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="lg:col-span-5"><Dates /></div>
      <div className="lg:col-span-7"><Climb /></div>
    </div>
  );
}

function Dates() {
  const [dates, setDates] = usePersisted<ImportantDate[]>('dates', sampleDates);
  const [adding, setAdding] = useState(false);
  const now = useNow(1000);
  const list = dates
    .map((d) => ({ ...d, at: nextDate(d, now) }))
    .filter((d) => d.at.getTime() + DAY_MS > now.getTime())
    .sort((a, b) => a.at.getTime() - b.at.getTime());
  const first = list[0];
  const ms = first ? Math.max(0, first.at.getTime() - now.getTime()) : 0;
  const parts = [
    { v: Math.floor(ms / DAY_MS), l: 'días' }, { v: Math.floor(ms / 3_600_000) % 24, l: 'horas' },
    { v: Math.floor(ms / 60_000) % 60, l: 'min' }, { v: Math.floor(ms / 1000) % 60, l: 'seg' },
  ];

  return (
    <section className="card h-full">
      <CardTitle icon={<CalendarHeart size={18} />} title="Fechas importantes"
        extra={<button className="icon-btn" aria-label="Añadir fecha" onClick={() => setAdding(true)}><Plus size={18} /></button>} />
      {first && (
        <div className="mb-4 rounded-2xl bg-ink p-5 text-canvas">
          <p className="text-sm opacity-80">Lo próximo</p>
          <p className="font-sans tracking-tight text-xl font-semibold">{first.name}</p>
          {ms === 0 ? <p className="mt-2 font-sans tracking-tight text-3xl font-semibold">¡Es hoy!</p> : (
            <div className="mt-3 grid grid-cols-4 gap-2" aria-label={`Faltan ${parts[0].v} días`}>
              {parts.map((p) => (
                <div key={p.l} className="rounded-xl bg-canvas/10 py-2 text-center">
                  <p key={p.v} className="animate-pop font-sans tracking-tight text-2xl font-semibold tabular-nums">{String(p.v).padStart(2, '0')}</p>
                  <p className="text-xs opacity-80">{p.l}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      <ul className="divide-y divide-line">
        {list.slice(1).map((d) => {
          const days = Math.ceil((d.at.getTime() - now.getTime()) / DAY_MS);
          return (
            <li key={d.id} className="flex items-center gap-3 py-2">
              <div className="grid w-14 shrink-0 place-items-center rounded-xl bg-sunken py-1.5">
                <span className="font-sans tracking-tight text-lg leading-none font-semibold tabular-nums">{d.at.getDate()}</span>
                <span className="text-xs text-muted capitalize">{d.at.toLocaleDateString('es-ES', { month: 'short' })}</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{d.name}</p>
                <p className="text-sm text-muted">{days === 1 ? 'Mañana' : `En ${days} días`}{d.yearly && ' · cada año'}</p>
              </div>
              <button className="icon-btn" aria-label={`Borrar ${d.name}`} onClick={() => setDates(dates.filter((x) => x.id !== d.id))}><Trash2 size={18} /></button>
            </li>
          );
        })}
      </ul>
      <Modal open={adding} onClose={() => setAdding(false)} title="Nueva fecha">
        <form className="space-y-4" onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const yearly = f.get('yearly') === 'on';
          const date = String(f.get('date'));
          setDates([...dates, { id: uid(), name: String(f.get('name')).trim(), yearly, date: yearly ? date.slice(5) : date }]);
          setAdding(false);
        }}>
          <div><label className="label" htmlFor="dt-n">Qué es</label><input id="dt-n" name="name" required className="field" placeholder="Cumpleaños de…" /></div>
          <div><label className="label" htmlFor="dt-d">Fecha</label><input id="dt-d" name="date" type="date" required className="field" /></div>
          <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="yearly" defaultChecked className="size-5 accent-[var(--color-primary)]" /> Se repite cada año</label>
          <button className="btn-primary w-full">Guardar fecha</button>
        </form>
      </Modal>
    </section>
  );
}

// Ruta en zigzag desde la base (izquierda) hasta la cima.
const TRAIL = 'M30 250 C 120 245, 190 225, 150 200 S 90 160, 170 150 S 300 135, 240 110 S 190 80, 260 70 S 320 45, 300 30';

function Climb() {
  const [goals, setGoals] = usePersisted<Goal[]>('goals', sampleGoals);
  const [active, setActive] = useState(goals[0]?.id);
  const [newStep, setNewStep] = useState('');
  const path = useRef<SVGPathElement>(null);
  const [pts, setPts] = useState<{ x: number; y: number }[]>([]);
  const goal = goals.find((g) => g.id === active) ?? goals[0];
  const n = goal?.milestones.length ?? 0;
  const done = goal?.milestones.filter((m) => m.done).length ?? 0;

  // Posiciones de los hitos (y del marcador) a lo largo de la ruta.
  useLayoutEffect(() => {
    const p = path.current;
    if (!p || !n) return;
    const L = p.getTotalLength();
    setPts([...Array.from({ length: n }, (_, i) => p.getPointAtLength(((i + 1) / n) * L)), p.getPointAtLength((done / n) * L)]);
  }, [n, done]);

  if (!goal) return null;
  const edit = (g: Goal) => setGoals(goals.map((x) => (x.id === g.id ? g : x)));
  const marker = pts[n] ?? { x: 30, y: 250 };

  return (
    <section className="card h-full">
      <CardTitle icon={<Mountain size={18} />} title="Escala tus metas" extra={
        <button className="icon-btn" aria-label="Nueva meta" onClick={() => {
          const name = prompt('Nombre de la nueva meta');
          if (!name) return;
          const g = { id: uid(), name, milestones: [{ label: 'Primer paso', done: false }] };
          setGoals([...goals, g]); setActive(g.id);
        }}><Plus size={18} /></button>} />
      <div className="mb-3 flex flex-wrap gap-2">
        {goals.map((g) => (
          <button key={g.id} onClick={() => setActive(g.id)} className={`min-h-10 rounded-lg border px-3 text-sm font-semibold ${g.id === goal.id ? 'border-ink bg-ink text-canvas' : 'border-line'}`}>{g.name}</button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <svg viewBox="0 0 340 270" className="w-full" role="img" aria-label={`${goal.name}: ${done} de ${n} etapas`}>
          <path d="M0 270 L80 150 L120 175 L200 60 L240 95 L300 18 L340 70 L340 270Z" fill="var(--color-sunken)" />
          <path d="M200 60 L222 80 L210 78 L200 90 L190 78 L182 82Z M300 18 L318 42 L306 38 L298 50 L288 38 L282 40Z" fill="var(--color-surface)" opacity=".9" />
          <path ref={path} d={TRAIL} fill="none" stroke="var(--color-line)" strokeWidth="5" strokeLinecap="round" strokeDasharray="1 10" />
          {pts.slice(0, n).map((p, i) => (
            <g key={i}>
              <circle cx={p.x} cy={p.y} r="9" fill={goal.milestones[i].done ? 'var(--color-primary)' : 'var(--color-surface)'} stroke="var(--color-primary)" strokeWidth="2.5" />
              {goal.milestones[i].done && <path d={`M${p.x - 4} ${p.y}l3 3 5-6`} stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" />}
            </g>
          ))}
          {pts.length > 0 && (
            <g style={{ transform: `translate(${marker.x}px, ${marker.y}px)`, transition: 'transform 900ms cubic-bezier(0.34,1.56,0.64,1)' }}>
              <circle r="13" fill="var(--color-accent)" stroke="var(--color-surface)" strokeWidth="3" />
              <circle r="4" fill="var(--color-surface)" />
            </g>
          )}
          <g transform="translate(300 30)"><path d="M0 0V-26" stroke="var(--color-ink)" strokeWidth="2.5" /><path d="M0 -26h16l-4 6 4 6H0" fill={done === n ? 'var(--color-primary)' : 'var(--color-accent)'} /></g>
        </svg>

        <div>
          <p className="mb-2 font-sans tracking-tight text-2xl font-semibold tabular-nums">{Math.round((done / Math.max(1, n)) * 100)} %<span className="text-base font-semibold text-muted"> · {done}/{n} etapas</span></p>
          <ol className="space-y-1.5">
            {goal.milestones.map((m, i) => (
              <li key={i} className="flex items-center gap-1">
                <button onClick={() => edit({ ...goal, milestones: goal.milestones.map((x, j) => (j === i ? { ...x, done: !x.done } : x)) })} aria-pressed={m.done}
                  className={`flex min-h-11 flex-1 items-center gap-2 rounded-lg border px-2 text-left text-sm font-medium ${m.done ? 'border-transparent bg-primary-soft' : 'border-line'}`}>
                  <span className={`grid size-5 shrink-0 place-items-center rounded-full border-2 ${m.done ? 'border-primary bg-primary text-primary-fg' : 'border-line'}`}>{m.done && <Check size={12} strokeWidth={3} aria-hidden />}</span>
                  {m.label}
                </button>
                <button className="icon-btn" aria-label={`Quitar etapa ${m.label}`} onClick={() => edit({ ...goal, milestones: goal.milestones.filter((_, j) => j !== i) })}><Trash2 size={16} /></button>
              </li>
            ))}
          </ol>
          <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!newStep.trim()) return; edit({ ...goal, milestones: [...goal.milestones, { label: newStep.trim(), done: false }] }); setNewStep(''); }}>
            <label className="sr-only" htmlFor="ms-new">Nueva etapa</label>
            <input id="ms-new" className="field" placeholder="Nueva etapa…" value={newStep} onChange={(e) => setNewStep(e.target.value)} />
            <button className="icon-btn border border-line" aria-label="Añadir etapa"><Flag size={18} /></button>
          </form>
          <button disabled={goals.length < 2} className="mt-3 min-h-11 text-sm font-medium text-muted underline-offset-4 hover:underline disabled:opacity-40" onClick={() => confirm(`¿Borrar la meta «${goal.name}»?`) && setGoals(goals.filter((g) => g.id !== goal.id))}>Borrar esta meta</button>
        </div>
      </div>
    </section>
  );
}
