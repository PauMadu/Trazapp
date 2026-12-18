import { useState } from 'react';
import { Camera, Coins, Landmark, PiggyBank, Plus, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import { dayKey, fmtEuro, fromKey } from '../lib/dates';
import { uid, usePersisted } from '../lib/store';
import { sampleAccounts, sampleJars, sampleSnapshots, type Account, type AssetType, type SavingGoal } from '../data/sample';
import { Bar, CardTitle } from '../components/ui';

const TYPES: { id: AssetType; label: string; color: string }[] = [
  { id: 'banco', label: 'Cuentas bancarias', color: '#15803D' },
  { id: 'indexados', label: 'Fondos indexados', color: '#0EA5E9' },
  { id: 'cripto', label: 'Criptomonedas', color: '#D97706' },
  { id: 'efectivo', label: 'Efectivo', color: '#A1A1AA' },
];

export default function Money() {
  const [accounts, setAccounts] = usePersisted<Account[]>('accounts', sampleAccounts);
  const [snaps, setSnaps] = usePersisted<{ date: string; total: number }[]>('net-worth', sampleSnapshots);
  const total = accounts.reduce((s, a) => s + a.balance, 0);
  const prev = [...snaps].filter((s) => s.date !== dayKey()).at(-1);
  const delta = prev ? total - prev.total : 0;
  const patch = (id: string, p: Partial<Account>) => setAccounts(accounts.map((a) => (a.id === id ? { ...a, ...p } : a)));

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <section className="card lg:col-span-5">
        <CardTitle icon={<Landmark size={18} />} title="Patrimonio neto" />
        <Donut accounts={accounts} total={total} />
        <p className={`mt-4 flex items-center gap-1.5 font-semibold ${delta >= 0 ? 'text-up' : 'text-down'}`}>
          {delta >= 0 ? <TrendingUp size={18} aria-hidden /> : <TrendingDown size={18} aria-hidden />}
          {delta >= 0 ? '+' : ''}{fmtEuro(delta)} {prev && <span className="font-normal text-muted">desde el {fromKey(prev.date).toLocaleDateString('es-ES')}</span>}
        </p>
      </section>

      <section className="card lg:col-span-7">
        <CardTitle icon={<TrendingUp size={18} />} title="Evolución" extra={
          <button className="btn-ghost min-h-10 px-3 text-sm" onClick={() => setSnaps([...snaps.filter((s) => s.date !== dayKey()), { date: dayKey(), total }])}>
            <Camera size={16} aria-hidden /> Guardar foto de hoy
          </button>} />
        <History snaps={snaps} />
        <p className="mt-2 text-sm text-muted">Guarda una foto cada mes (o cuando actualices saldos) para ver la tendencia.</p>
      </section>

      <section className="card lg:col-span-7">
        <CardTitle icon={<Coins size={18} />} title="Cuentas y activos" extra={
          <button className="btn-ghost min-h-10 px-3 text-sm" onClick={() => setAccounts([...accounts, { id: uid(), name: 'Nueva cuenta', type: 'banco', balance: 0 }])}>
            <Plus size={16} aria-hidden /> Añadir
          </button>} />
        <ul className="space-y-2">
          {accounts.map((a) => {
            const gain = a.invested ? a.balance - a.invested : null;
            return (
              <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 rounded-xl border border-line p-3">
                <input aria-label="Nombre" className="field font-semibold" value={a.name} onChange={(e) => patch(a.id, { name: e.target.value })} />
                <button className="icon-btn" aria-label={`Borrar ${a.name}`} onClick={() => confirm(`¿Borrar «${a.name}»?`) && setAccounts(accounts.filter((x) => x.id !== a.id))}><Trash2 size={18} /></button>
                <div className="col-span-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <select aria-label="Tipo" className="field" value={a.type} onChange={(e) => patch(a.id, { type: e.target.value as AssetType })}>
                    {TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                  </select>
                  <MoneyInput label="Saldo actual" value={a.balance} onChange={(v) => patch(a.id, { balance: v })} />
                  <div>
                    <MoneyInput label="Invertido (opcional)" value={a.invested ?? 0} onChange={(v) => patch(a.id, { invested: v || undefined })} />
                    {gain !== null && <p className={`mt-0.5 text-right text-xs font-semibold tabular-nums ${gain >= 0 ? 'text-up' : 'text-down'}`}>{gain >= 0 ? '+' : ''}{fmtEuro(gain)} ({((gain / a.invested!) * 100).toFixed(1).replace('.', ',')} %)</p>}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-sm text-muted">Los datos son de ejemplo: sustitúyelos por tus saldos y posiciones.</p>
      </section>

      <div className="lg:col-span-5"><Jar /></div>
    </div>
  );
}

function MoneyInput({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="relative block">
      <span className="sr-only">{label}</span>
      <input type="number" inputMode="decimal" step="0.01" title={label} placeholder={label} className="field pr-7 text-right tabular-nums"
        value={value || ''} onChange={(e) => onChange(Number(e.target.value) || 0)} />
      <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted" aria-hidden>€</span>
    </label>
  );
}

function Donut({ accounts, total }: { accounts: Account[]; total: number }) {
  const [hover, setHover] = useState<AssetType | null>(null);
  const r = 70, c = 2 * Math.PI * r;
  let acc = 0;
  const parts = TYPES.map((t) => ({ ...t, value: accounts.filter((a) => a.type === t.id).reduce((s, a) => s + a.balance, 0) })).filter((p) => p.value > 0);
  const shown = parts.find((p) => p.id === hover);
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="relative shrink-0">
        <svg viewBox="0 0 180 180" className="size-48 -rotate-90" role="img" aria-label="Reparto del patrimonio">
          {parts.map((p) => {
            const len = (p.value / total) * c;
            const el = (
              <circle key={p.id} cx="90" cy="90" r={r} fill="none" stroke={p.color} strokeWidth={hover === p.id ? 26 : 20}
                strokeDasharray={`${Math.max(0, len - 3)} ${c}`} strokeDashoffset={-acc} className="cursor-pointer transition-[stroke-width] duration-200"
                onPointerEnter={() => setHover(p.id)} onPointerLeave={() => setHover(null)} />
            );
            acc += len;
            return el;
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-sm text-muted">{shown ? shown.label : 'Total'}</p>
            <p className="font-display text-2xl font-extrabold tabular-nums">{fmtEuro(shown ? shown.value : total)}</p>
            {shown && <p className="text-sm text-muted tabular-nums">{((shown.value / total) * 100).toFixed(0)} %</p>}
          </div>
        </div>
      </div>
      <ul className="w-full space-y-1">
        {parts.map((p) => (
          <li key={p.id}>
            <button onPointerEnter={() => setHover(p.id)} onPointerLeave={() => setHover(null)} onFocus={() => setHover(p.id)} onBlur={() => setHover(null)}
              className={`flex min-h-10 w-full items-center gap-2 rounded-lg px-2 text-left text-sm transition-colors ${hover === p.id ? 'bg-sunken' : ''}`}>
              <span className="size-3 rounded-full" style={{ background: p.color }} aria-hidden />
              <span className="flex-1">{p.label}</span>
              <span className="font-semibold tabular-nums">{fmtEuro(p.value)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function History({ snaps }: { snaps: { date: string; total: number }[] }) {
  const s = [...snaps].sort((a, b) => a.date.localeCompare(b.date));
  if (s.length < 2) return <p className="py-10 text-center text-muted">Guarda al menos dos fotos para ver la gráfica.</p>;
  const vals = s.map((x) => x.total);
  const [lo, hi] = [Math.min(...vals) * 0.98, Math.max(...vals) * 1.02];
  const pts = s.map((x, i) => [(i / (s.length - 1)) * 300, 110 - ((x.total - lo) / (hi - lo)) * 100] as const);
  const up = vals.at(-1)! >= vals[0];
  const col = up ? 'var(--color-up)' : 'var(--color-down)';
  return (
    <div>
      <svg viewBox="-6 0 312 116" className="h-44 w-full" role="img" aria-label={`De ${fmtEuro(vals[0])} a ${fmtEuro(vals.at(-1)!)}`}>
        <polygon points={`0,116 ${pts.map((p) => p.join(',')).join(' ')} 300,116`} fill={col} opacity=".12" />
        <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={col} strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.5" fill="var(--color-surface)" stroke={col} strokeWidth="2"><title>{fromKey(s[i].date).toLocaleDateString('es-ES')}: {fmtEuro(s[i].total)}</title></circle>)}
      </svg>
      <div className="flex justify-between text-xs text-muted">
        <span>{fromKey(s[0].date).toLocaleDateString('es-ES', { month: 'short', year: '2-digit' })}</span>
        <span>{fromKey(s.at(-1)!.date).toLocaleDateString('es-ES', { month: 'short', year: '2-digit' })}</span>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ Hucha
function Jar() {
  const [jars, setJars] = usePersisted<SavingGoal[]>('jars', sampleJars);
  const [active, setActive] = useState(jars[0]?.id);
  const [coins, setCoins] = useState<{ id: number; x: number }[]>([]);
  const jar = jars.find((j) => j.id === active) ?? jars[0];
  if (!jar) return null;
  const pct = Math.min(1, jar.saved / jar.target);
  const JAR_H = 170; // altura interior del bote en px

  const add = (n: number) => {
    setJars(jars.map((j) => (j.id === jar.id ? { ...j, saved: j.saved + n } : j)));
    const id = Date.now() + Math.random();
    setCoins((c) => [...c, { id, x: 35 + Math.random() * 30 }]);
    setTimeout(() => setCoins((c) => c.filter((x) => x.id !== id)), 800);
  };
  const edit = (p: Partial<SavingGoal>) => setJars(jars.map((j) => (j.id === jar.id ? { ...j, ...p } : j)));

  return (
    <section className="card h-full">
      <CardTitle icon={<PiggyBank size={18} />} title="Hucha" extra={
        <button className="icon-btn" aria-label="Nueva meta de ahorro" onClick={() => { const j = { id: uid(), name: 'Nueva meta', target: 500, saved: 0 }; setJars([...jars, j]); setActive(j.id); }}><Plus size={18} /></button>} />
      <div className="mb-4 flex flex-wrap gap-2">
        {jars.map((j) => (
          <button key={j.id} onClick={() => setActive(j.id)} className={`min-h-10 rounded-lg border px-3 text-sm font-semibold ${j.id === jar.id ? 'border-ink bg-ink text-canvas' : 'border-line'}`}>{j.name}</button>
        ))}
      </div>
      <div className="flex items-end gap-5">
        <div className="relative w-36 shrink-0" style={{ height: JAR_H + 30 }}>
          {coins.map((c) => (
            <span key={c.id} aria-hidden className="animate-coin absolute top-0 z-20 grid size-7 place-items-center rounded-full border-2 border-[#B45309] bg-[#FBBF24] text-xs font-bold text-[#78350F]"
              style={{ left: `${c.x}%`, ['--drop' as string]: `${JAR_H + 10 - pct * JAR_H}px` }}>€</span>
          ))}
          <div className="absolute inset-x-6 top-0 h-5 rounded-md border-2 border-line bg-sunken" aria-hidden />
          <div className="absolute inset-x-0 bottom-0 overflow-hidden rounded-[2rem] rounded-t-2xl border-2 border-line bg-sunken/40" style={{ height: JAR_H }}>
            <div className="absolute inset-x-0 bottom-0 transition-[height] duration-700 ease-out"
              style={{ height: `${pct * 100}%`, background: 'repeating-radial-gradient(circle at 30% 40%, #FBBF24 0 6px, #F59E0B 6px 9px)' }} />
            <div className="absolute inset-y-4 left-3 w-2 rounded-full bg-white/40" aria-hidden />
            <p className="absolute inset-x-0 top-3 text-center font-display text-xl font-extrabold tabular-nums">{Math.round(pct * 100)} %</p>
          </div>
        </div>
        <div className="min-w-0 flex-1 space-y-3">
          <label className="block"><span className="label">Meta</span><input className="field" value={jar.name} onChange={(e) => edit({ name: e.target.value })} /></label>
          <p className="font-display text-2xl font-extrabold tabular-nums">{fmtEuro(jar.saved)}<span className="text-base font-semibold text-muted"> / </span>
            <input aria-label="Objetivo" type="number" inputMode="numeric" className="w-24 rounded-md border border-line bg-surface px-1 text-base font-semibold text-muted" value={jar.target} onChange={(e) => edit({ target: Math.max(1, Number(e.target.value)) })} /> €</p>
          <Bar value={pct} color="#F59E0B" label="Progreso de la hucha" />
          <div className="flex flex-wrap gap-2">
            {[25, 100, 200].map((n) => <button key={n} className="btn-primary min-h-10 px-3" onClick={() => add(n)}>+{n} €</button>)}
          </div>
          {pct >= 1 && <p className="chip bg-primary-soft text-ink">Meta conseguida</p>}
        </div>
      </div>
    </section>
  );
}
