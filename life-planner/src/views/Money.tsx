import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Banknote, Bitcoin, Check, ChevronDown, Coins, Landmark, Pencil, PiggyBank, Plus, RefreshCw, Sparkles, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import { dayKey, fmtEuro, fromKey } from '../lib/dates';
import { uid, usePersisted } from '../lib/store';
import type { Account, AssetType, SavingGoal } from '../data/sample';
import { investmentSummary, valueOf, yearlyInterest, axisTicks } from '../lib/money';
import { fetchCryptoPrices } from '../services/prices';
import { Bar, CardTitle, Collapse } from '../components/ui';

const TYPES: { id: AssetType; label: string; color: string; icon: typeof Landmark }[] = [
  { id: 'banco', label: 'Cuentas bancarias', color: '#5F6B35', icon: Landmark },
  { id: 'indexados', label: 'Fondos indexados', color: '#4F6470', icon: TrendingUp },
  { id: 'cripto', label: 'Criptomonedas', color: '#8F7A56', icon: Bitcoin },
  { id: 'efectivo', label: 'Efectivo', color: '#7A7873', icon: Banknote },
  { id: 'coleccion', label: 'Coleccionismo', color: '#7A4A55', icon: Sparkles },
];

const fmtPrice = (n: number) => n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: n < 1 ? 4 : 2 });
const pctText = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(2).replace('.', ',')} %`;

export default function Money() {
  const [accounts, setAccounts] = usePersisted<Account[]>('accounts', []);
  const [snaps, setSnaps] = usePersisted<{ date: string; total: number }[]>('net-worth', []);
  const [priceMsg, setPriceMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [loadingPrices, setLoadingPrices] = useState(false);
  const total = accounts.reduce((s, a) => s + valueOf(a), 0);
  const inv = investmentSummary(accounts);
  const prev = [...snaps].filter((s) => s.date !== dayKey()).at(-1);
  const delta = prev ? total - prev.total : 0;
  const patch = (id: string, p: Partial<Account>) => setAccounts(accounts.map((a) => (a.id === id ? { ...a, ...p } : a)));
  const cryptoIds = accounts.flatMap((a) => (a.coingeckoId ? [a.coingeckoId] : []));

  // El histórico se guarda solo: una foto por día (la última del día).
  const lastTotal = useRef(-1);
  useEffect(() => {
    const t = Math.round(total * 100) / 100;
    if (!accounts.length || t === lastTotal.current) return;
    lastTotal.current = t;
    setSnaps((all) => [...all.filter((x) => x.date !== dayKey()), { date: dayKey(), total: t }].sort((a, b) => a.date.localeCompare(b.date)));
  }, [total, accounts.length, setSnaps]);

  // Precios en vivo: cada 2 min mientras la pestaña esté visible, y al volver a ella.
  const cryptoKey = cryptoIds.join(',');
  const [tick, setTick] = useState(0); // el botón de refresco fuerza una consulta
  useEffect(() => {
    if (!cryptoKey) return;
    const ids = cryptoKey.split(',');
    let alive = true;
    const run = async () => {
      if (document.visibilityState !== 'visible') return;
      setLoadingPrices(true);
      try {
        const q = await fetchCryptoPrices(ids);
        if (!alive) return;
        const at = new Date().toISOString();
        setAccounts((prev) => prev.map((a) => {
          const x = a.coingeckoId ? q[a.coingeckoId] : undefined;
          return x ? { ...a, price: x.eur, change24h: x.change24h, priceAt: at } : a;
        }));
        const missing = ids.filter((id) => !q[id]);
        setPriceMsg(missing.length ? { ok: false, text: `Sin precio en CoinGecko para: ${missing.join(', ')}. Ponlo a mano.` } : null);
      } catch (e) {
        if (alive) setPriceMsg({ ok: false, text: `No se pudieron actualizar los precios (${(e as Error).message === 'Failed to fetch' ? 'sin conexión' : (e as Error).message}). Reintento en 2 min.` });
      } finally {
        if (alive) setLoadingPrices(false);
      }
    };
    run();
    const timer = setInterval(run, 120_000);
    const onVisible = () => { if (document.visibilityState === 'visible') run(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { alive = false; clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, [cryptoKey, tick, setAccounts]);

  const [editId, setEditId] = useState<string | null>(null);
  const [cryptoOpen, setCryptoOpen] = useState(false);
  const groups = TYPES.map((t) => ({ ...t, items: accounts.filter((a) => a.type === t.id) })).filter((g) => g.items.length);
  const addAccount = () => {
    const a: Account = { id: uid(), name: 'Nueva cuenta', type: 'banco', balance: 0 };
    setAccounts([...accounts, a]);
    setEditId(a.id);
  };
  const round = (n: number) => Math.round(n * 100) / 100;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Resumen global */}
      <section className="card tinted lg:col-span-12" style={{ ['--tint' as string]: '#8F7A56' }}>
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div>
            <h2 className="flex items-center gap-2 text-2xl"><Landmark size={18} aria-hidden /> Patrimonio neto</h2>
            <p className="mt-1 font-sans text-5xl font-light tracking-tight tabular-nums sm:text-6xl">{fmtEuro(round(total))}</p>
            <p className="mt-2 text-sm text-muted">
              {prev ? <>{delta >= 0 ? '+' : ''}{fmtEuro(round(delta))} desde el {fromKey(prev.date).toLocaleDateString('es-ES')}</> : 'La evolución diaria empieza a guardarse hoy.'}
            </p>
            {inv.invested > 0 && (
              <p className={`mt-3 inline-flex flex-wrap items-center gap-x-1.5 rounded-xl bg-surface/70 px-3 py-2 font-semibold ${inv.gain >= 0 ? 'text-up' : 'text-down'}`}>
                {inv.gain >= 0 ? <TrendingUp size={18} aria-hidden /> : <TrendingDown size={18} aria-hidden />}
                Inversiones {inv.gain >= 0 ? '+' : ''}{fmtEuro(round(inv.gain))} ({pctText(inv.pct)})
                <span className="font-normal text-muted">sobre {fmtEuro(round(inv.invested))}</span>
              </p>
            )}
          </div>
          <Donut accounts={accounts} total={total} />
        </div>
      </section>

      {/* Cuentas: lo primero que quieres ver */}
      <div className="flex flex-wrap items-center justify-between gap-2 lg:col-span-12">
        <h2 className="flex items-center gap-2 text-4xl"><Coins size={22} aria-hidden /> Mis cuentas</h2>
        <div className="flex gap-2">
          {cryptoIds.length > 0 && <button className="btn-ghost min-h-11 px-3 text-sm" aria-label="Actualizar precios ahora" onClick={() => setTick((t) => t + 1)}><RefreshCw size={16} className={loadingPrices ? 'animate-spin' : ''} aria-hidden /> Precios</button>}
          <button className="btn-primary min-h-11 px-3 text-sm" onClick={addAccount}><Plus size={16} aria-hidden /> Añadir</button>
        </div>
      </div>
      {priceMsg && <p role="status" className="text-sm font-medium text-down lg:col-span-12">{priceMsg.text}</p>}
      {accounts.length === 0 && <p className="card text-muted lg:col-span-12">Aún no hay cuentas. Añade una o importa tus datos en Ajustes → Copia de seguridad.</p>}
      {groups.map((g) => {
        const sub = g.items.reduce((x, a) => x + valueOf(a), 0);
        const Icon = g.icon;
        const fold = g.id === 'cripto'; // las criptos son muchas: se ve el total y la lista se despliega
        return (
          <section key={g.id} className={`card tinted min-w-0 ${g.id === 'cripto' ? 'lg:col-span-12' : 'lg:col-span-6'}`} style={{ ['--tint' as string]: g.color }}>
            <header className={`relative flex flex-wrap items-center gap-x-3 gap-y-1 ${fold && !cryptoOpen ? '' : 'mb-2'}`}>
              <span className="grid size-11 shrink-0 place-items-center rounded-md text-white" style={{ background: g.color }} aria-hidden><Icon size={22} /></span>
              <div className="min-w-[9rem] flex-1">
                <h3 className="text-2xl leading-tight">{g.label}</h3>
                <p className="text-sm text-muted tabular-nums">{total ? Math.round((sub / total) * 100) : 0} % del total{fold && ` · ${g.items.length} criptos`}</p>
              </div>
              <p className="ml-auto font-sans tracking-tight text-2xl font-semibold tabular-nums">{fmtEuro(round(sub))}</p>
              {fold && (
                <button aria-expanded={cryptoOpen} aria-label={cryptoOpen ? 'Ocultar criptomonedas' : 'Mostrar criptomonedas'} onClick={() => setCryptoOpen(!cryptoOpen)}
                  className="grid size-9 place-items-center rounded-full text-muted after:absolute after:inset-0 after:content-['']">
                  <ChevronDown size={20} aria-hidden className={`transition-transform duration-300 motion-reduce:transition-none ${cryptoOpen ? 'rotate-180' : ''}`} />
                </button>
              )}
            </header>
            {(fold ? (n: ReactNode) => <Collapse open={cryptoOpen}>{n}</Collapse> : (n: ReactNode) => n)(
            <ul className="divide-y divide-ink/10">
              {g.items.map((a) => (
                <AccountRow key={a.id} a={a} accounts={accounts} editing={editId === a.id} onEdit={() => setEditId(editId === a.id ? null : a.id)}
                  patch={(p) => patch(a.id, p)} onDelete={() => { if (confirm(`¿Borrar «${a.name}»?`)) { setAccounts(accounts.filter((x) => x.id !== a.id)); setEditId(null); } }} />
              ))}
            </ul>)}
          </section>
        );
      })}

      <section className="card lg:col-span-7">
        <CardTitle icon={<TrendingUp size={18} />} title="Evolución" />
        <History snaps={snaps} />
        <p className="mt-2 text-sm text-muted">Se guarda sola una foto por cada día que abres la app.</p>
      </section>
      <div className="lg:col-span-5"><Jar /></div>
    </div>
  );
}

function AccountRow({ a, accounts, editing, onEdit, patch, onDelete }: {
  a: Account; accounts: Account[]; editing: boolean; onEdit: () => void; patch: (p: Partial<Account>) => void; onDelete: () => void;
}) {
  const crypto = a.units != null;
  const value = valueOf(a);
  const gain = a.invested ? value - a.invested : null;
  const fundings = accounts.filter((x) => x.type === 'banco' && x.id !== a.id);
  const info: string[] = [];
  if (crypto) info.push(`${String(Number(a.units!.toFixed(8))).replace('.', ',')} uds · ${a.price ? fmtPrice(a.price) : 'sin precio'}`);
  if (a.rate) info.push(`${String(a.rate).replace('.', ',')} % TAE · ≈ ${fmtEuro(Math.round(yearlyInterest(a)))}/año`);
  if (a.monthly) info.push(`${a.monthly} €/mes · próxima aportación el 16 de ${nextMonth()}`);
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <div className="order-1 min-w-0 basis-[calc(100%-3.5rem)] sm:flex-1 sm:basis-0">
          <p className="font-semibold break-words">{a.name}</p>
          {info.map((t) => <p key={t} className="text-sm text-muted tabular-nums">{t}</p>)}
          {crypto && !a.priceAt && <span className="chip mt-1 bg-accent/20 text-accent-ink">precio sin actualizar (valorado a coste)</span>}
        </div>
        <div className="order-3 flex basis-full flex-wrap items-baseline gap-x-3 sm:order-2 sm:block sm:basis-auto sm:text-right">
          <p className="font-sans tracking-tight text-2xl font-semibold tabular-nums sm:text-xl">{fmtEuro(Math.round(value * 100) / 100)}</p>
          {gain !== null && (Math.abs(gain) < 0.005 ? null :
            <p className={`text-sm font-semibold tabular-nums ${gain >= 0 ? 'text-up' : 'text-down'}`}>{gain >= 0 ? '+' : ''}{fmtEuro(Math.round(gain * 100) / 100)} ({pctText((gain / a.invested!) * 100)})</p>)}
          {crypto && a.change24h != null && <p className={`text-sm tabular-nums ${a.change24h >= 0 ? 'text-up' : 'text-down'}`}>{pctText(a.change24h)} hoy</p>}
        </div>
        <button className={`icon-btn order-2 sm:order-3 ${editing ? 'bg-ink text-canvas hover:bg-ink hover:text-canvas' : 'border border-line'}`} aria-label={editing ? `Cerrar edición de ${a.name}` : `Editar ${a.name}`} aria-expanded={editing} onClick={onEdit}>
          {editing ? <Check size={18} /> : <Pencil size={18} />}
        </button>
      </div>
      {editing && (
        <div className="animate-view-in mt-3 grid grid-cols-2 gap-3 rounded-xl bg-surface p-3">
          <label className="col-span-2 block"><span className="label">Nombre</span><input className="field font-semibold" value={a.name} onChange={(e) => patch({ name: e.target.value })} /></label>
          <label className="col-span-2 block"><span className="label">Tipo</span>
            <select className="field" value={a.type} onChange={(e) => patch({ type: e.target.value as AssetType })}>
              {TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select></label>
          {crypto ? (
            <>
              <NumInput label="Unidades" value={a.units!} onChange={(v) => patch({ units: v })} />
              <NumInput label="Precio actual" suffix="€" value={a.price ?? 0} onChange={(v) => patch({ price: v, priceAt: new Date().toISOString() })} />
            </>
          ) : (
            <NumInput label={a.type === 'coleccion' ? 'Valor actual' : 'Saldo actual'} suffix="€" value={a.balance} onChange={(v) => patch({ balance: v })} />
          )}
          <NumInput label={a.type === 'coleccion' ? 'Lo que pagué' : 'Aportado'} suffix="€" value={a.invested ?? 0} onChange={(v) => patch({ invested: v || undefined })} />
          {!crypto && <NumInput label="TAE (%)" suffix="%" value={a.rate ?? 0} onChange={(v) => patch({ rate: v || undefined })} />}
          {!crypto && <NumInput label="Plan mensual" suffix="€" value={a.monthly ?? 0} onChange={(v) => patch({ monthly: v || undefined })} />}
          {a.monthly ? (
            <label className="col-span-2 block"><span className="label">El día 16 se resta de</span>
              <select className="field" value={a.fundedFrom ?? ''} onChange={(e) => patch({ fundedFrom: e.target.value || undefined })}>
                <option value="">La cuenta remunerada (automático)</option>
                {fundings.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select></label>
          ) : null}
          <div className="col-span-2 flex justify-between gap-2">
            <button className="btn-ghost min-h-11 text-sm text-down" onClick={onDelete}><Trash2 size={16} aria-hidden /> Borrar</button>
            <button className="btn-primary min-h-11 text-sm" onClick={onEdit}><Check size={16} aria-hidden /> Listo</button>
          </div>
        </div>
      )}
    </li>
  );
}

/** «enero» si hoy ya pasó el 16 de este mes (la próxima aportación es el mes siguiente), si no el mes en curso. */
function nextMonth() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth() + (d.getDate() >= 16 ? 1 : 0), 1).toLocaleDateString('es-ES', { month: 'long' });
}

function NumInput({ label, value, onChange, suffix }: { label: string; value: number; onChange: (v: number) => void; suffix?: string }) {
  const show = (v: number) => (v ? String(Number(v.toFixed(v >= 1 ? 4 : 6))).replace('.', ',') : '');
  const [text, setText] = useState(show(value));
  const focused = useRef(false);
  useEffect(() => { if (!focused.current) setText(show(value)); }, [value]);
  return (
    <label className="relative block min-w-0">
      <span className="label">{label}</span>
      <input type="text" inputMode="decimal" className={`field text-right tabular-nums ${suffix ? 'pr-7' : ''}`} value={text}
        onFocus={() => (focused.current = true)} onBlur={() => { focused.current = false; setText(show(value)); }}
        onChange={(e) => { setText(e.target.value); const n = parseFloat(e.target.value.replace(',', '.')); onChange(Number.isFinite(n) && n >= 0 ? n : 0); }} />
      {suffix && <span className="pointer-events-none absolute right-3 bottom-[0.65rem] text-muted" aria-hidden>{suffix}</span>}
    </label>
  );
}

function Donut({ accounts, total }: { accounts: Account[]; total: number }) {
  const [hover, setHover] = useState<AssetType | null>(null);
  const r = 70, c = 2 * Math.PI * r;
  let acc = 0;
  const parts = TYPES.map((t) => ({ ...t, value: accounts.filter((a) => a.type === t.id).reduce((s, a) => s + valueOf(a), 0) })).filter((p) => p.value > 0);
  if (!parts.length) return <p className="py-8 text-center text-muted">Sin datos todavía.</p>;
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
            <p className="font-sans tracking-tight text-xl font-semibold tabular-nums">{fmtEuro(Math.round((shown ? shown.value : total) * 100) / 100)}</p>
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
              <span className="font-semibold tabular-nums">{fmtEuro(Math.round(p.value * 100) / 100)}</span>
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
  const ticks = axisTicks(Math.min(...vals), Math.max(...vals));
  const [lo, hi] = [ticks[0], ticks.at(-1)!];
  const y = (v: number) => (1 - (v - lo) / (hi - lo)) * 100; // % desde arriba
  const pts = s.map((x, i) => [(i / (s.length - 1)) * 100, y(x.total)] as const);
  const diff = Math.round((vals.at(-1)! - vals[0]) * 100) / 100;
  const col = diff >= 0 ? 'var(--color-up)' : 'var(--color-down)';
  const day = (k: string) => fromKey(k).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  return (
    <div>
      <p className="mb-5 flex flex-wrap items-baseline gap-x-3 tabular-nums">
        <span className="text-2xl font-light">{fmtEuro(vals.at(-1)!)}</span>
        <span className="text-sm" style={{ color: col }}>{diff > 0 ? '+' : ''}{fmtEuro(diff)} desde el {day(s[0].date)}</span>
      </p>
      <div className="flex h-44 gap-3" role="img" aria-label={`De ${fmtEuro(vals[0])} a ${fmtEuro(vals.at(-1)!)}`}>
        {/* Eje Y: la columna se ensancha con la cifra más larga */}
        <div className="grid shrink-0 text-right text-xs text-muted tabular-nums" aria-hidden>
          {ticks.map((t) => <span key={t} className="invisible col-start-1 row-start-1 h-0">{fmtEuro(t)}</span>)}
          <div className="relative col-start-1 row-start-1">
            {ticks.map((t) => <span key={t} className="absolute right-0 -translate-y-1/2 whitespace-nowrap" style={{ top: `${y(t)}%` }}>{fmtEuro(t)}</span>)}
          </div>
        </div>
        <div className="relative mr-1.5 min-w-0 flex-1">
          {ticks.map((t) => <div key={t} className="absolute inset-x-0 border-t border-line" style={{ top: `${y(t)}%` }} />)}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden>
            <polygon points={`0,100 ${pts.map((p) => p.join(',')).join(' ')} 100,100`} fill={col} opacity=".12" />
            <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={col} strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {pts.map(([x, top], i) => (
            <span key={s[i].date} title={`${day(s[i].date)}: ${fmtEuro(s[i].total)}`} className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-surface" style={{ left: `${x}%`, top: `${top}%`, borderColor: col }} />
          ))}
        </div>
      </div>
      <div className="mt-3 flex justify-between text-xs text-muted">
        <span>{day(s[0].date)}</span>
        <span>{day(s.at(-1)!.date)}</span>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ Hucha
function Jar() {
  const [jars, setJars] = usePersisted<SavingGoal[]>('jars', []);
  const [active, setActive] = useState(jars[0]?.id);
  const [coins, setCoins] = useState<{ id: number; x: number }[]>([]);
  const jar = jars.find((j) => j.id === active) ?? jars[0];
  if (!jar) {
    return (
      <section className="card h-full">
        <CardTitle icon={<PiggyBank size={18} />} title="Hucha" />
        <p className="mb-4 text-muted">Crea una meta de ahorro y llénala con monedas.</p>
        <button className="btn-primary" onClick={() => { const j = { id: uid(), name: 'Fondo de emergencia', target: 1000, saved: 0 }; setJars([j]); setActive(j.id); }}><Plus size={18} aria-hidden /> Crear meta</button>
      </section>
    );
  }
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
      <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-end">
        <div className="relative w-36 shrink-0" style={{ height: JAR_H + 30 }}>
          {coins.map((c) => (
            <span key={c.id} aria-hidden className="animate-coin absolute top-0 z-20 grid size-7 place-items-center rounded-full border-2 border-[#7A6648] bg-[#D8C7A0] text-xs font-bold text-[#3B2F1C]"
              style={{ left: `${c.x}%`, ['--drop' as string]: `${JAR_H + 10 - pct * JAR_H}px` }}>€</span>
          ))}
          <div className="absolute inset-x-6 top-0 h-5 rounded-md border-2 border-line bg-sunken" aria-hidden />
          <div className="absolute inset-x-0 bottom-0 overflow-hidden rounded-[2rem] rounded-t-2xl border-2 border-line bg-sunken/40" style={{ height: JAR_H }}>
            <div className="absolute inset-x-0 bottom-0 transition-[height] duration-700 ease-out"
              style={{ height: `${pct * 100}%`, background: 'repeating-radial-gradient(circle at 30% 40%, #D8C7A0 0 6px, #B09A7A 6px 9px)' }} />
            <div className="absolute inset-y-4 left-3 w-2 rounded-full bg-white/40" aria-hidden />
            <p className="absolute inset-x-0 top-3 text-center font-sans tracking-tight text-xl font-semibold tabular-nums">{Math.round(pct * 100)} %</p>
          </div>
        </div>
        <div className="w-full min-w-0 flex-1 space-y-3">
          <label className="block"><span className="label">Meta</span><input className="field" value={jar.name} onChange={(e) => edit({ name: e.target.value })} /></label>
          <p className="font-sans tracking-tight text-2xl font-semibold tabular-nums">{fmtEuro(jar.saved)}<span className="text-base font-semibold text-muted"> / </span>
            <input aria-label="Objetivo" type="number" inputMode="numeric" className="w-24 rounded-md border border-line bg-surface px-1 text-base font-semibold text-muted" value={jar.target} onChange={(e) => edit({ target: Math.max(1, Number(e.target.value)) })} /> €</p>
          <Bar value={pct} color="#B09A7A" label="Progreso de la hucha" />
          <div className="flex flex-wrap gap-2">
            {[25, 100, 200].map((n) => <button key={n} className="btn-primary min-h-10 px-3" onClick={() => add(n)}>+{n} €</button>)}
          </div>
          {pct >= 1 && <p className="chip bg-primary-soft text-ink">Meta conseguida</p>}
        </div>
      </div>
    </section>
  );
}
