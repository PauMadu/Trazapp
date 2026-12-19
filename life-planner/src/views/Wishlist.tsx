import { useState } from 'react';
import { Dices, ExternalLink, Minus, Plus, Trash2 } from 'lucide-react';
import { fmtEuro } from '../lib/dates';
import { uid, usePersisted } from '../lib/store';
import { pick, slices, spinTo } from '../lib/wheel';
import { sampleWishlist, type WishItem } from '../data/sample';
import { Bar, CardTitle, Modal, textOn } from '../components/ui';

const PRIORITY = {
  Alta: { weight: 3, cls: 'bg-down/15 text-down' },
  Media: { weight: 2, cls: 'bg-accent/20 text-accent-ink' },
  Baja: { weight: 1, cls: 'bg-sunken text-muted' },
} as const;
const WHEEL = ['#111111', '#8F7A56', '#4F6470', '#8C3B3B', '#5F6B35', '#B09A7A', '#6E6D6A', '#8C5E4A'];

export default function Wishlist() {
  const [items, setItems] = usePersisted<WishItem[]>('wishlist', sampleWishlist);
  const [adding, setAdding] = useState(false);
  const order = { Alta: 0, Media: 1, Baja: 2 };
  const sorted = [...items].sort((a, b) => order[a.priority] - order[b.priority]);
  const patch = (id: string, p: Partial<WishItem>) => setItems(items.map((i) => (i.id === id ? { ...i, ...p } : i)));
  const totalLeft = items.reduce((s, i) => s + Math.max(0, i.price - i.saved), 0);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-8">
        <div className="card flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold">Futuras compras</h2>
            <p className="text-muted">Te faltan <b className="text-ink tabular-nums">{fmtEuro(totalLeft)}</b> para tenerlo todo.</p>
          </div>
          <button className="btn-primary" onClick={() => setAdding(true)}><Plus size={18} aria-hidden /> Añadir deseo</button>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {sorted.map((i) => {
            const pct = i.saved / i.price;
            return (
              <article key={i.id} className="card flex flex-col gap-3 transition-all hover:-translate-y-0.5 hover:shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="mb-1 flex flex-wrap gap-1.5">
                      <span className="chip">{i.category}</span>
                      <span className={`chip ${PRIORITY[i.priority].cls}`}>Prioridad {i.priority.toLowerCase()}</span>
                    </div>
                    <h3 className="text-2xl">{i.name}</h3>
                  </div>
                  <div className="flex shrink-0">
                    {i.url && <a className="icon-btn" href={i.url} target="_blank" rel="noopener noreferrer" aria-label={`Abrir enlace de ${i.name}`}><ExternalLink size={18} /></a>}
                    <button className="icon-btn" aria-label={`Borrar ${i.name}`} onClick={() => confirm(`¿Borrar «${i.name}»?`) && setItems(items.filter((x) => x.id !== i.id))}><Trash2 size={18} /></button>
                  </div>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-sans tracking-tight text-xl font-semibold tabular-nums">{fmtEuro(i.saved)}<span className="text-sm font-semibold text-muted"> de {fmtEuro(i.price)}</span></p>
                  {pct >= 1 && <span className="chip bg-primary-soft text-ink">¡Listo para comprar!</span>}
                </div>
                <Bar value={pct} label={`Ahorrado para ${i.name}`} color={pct >= 1 ? 'var(--color-primary)' : 'var(--color-accent)'} />
                <div className="flex gap-2">
                  <button className="icon-btn border border-line" aria-label="Quitar 10 €" onClick={() => patch(i.id, { saved: Math.max(0, i.saved - 10) })}><Minus size={16} /></button>
                  <button className="btn-ghost min-h-11 flex-1 px-2" onClick={() => patch(i.id, { saved: i.saved + 10 })}>+10 €</button>
                  <button className="btn-ghost min-h-11 flex-1 px-2" onClick={() => patch(i.id, { saved: i.saved + 50 })}>+50 €</button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
      <div className="lg:col-span-4"><Wheel items={items.filter((i) => i.saved < i.price)} /></div>
      <AddWish open={adding} onClose={() => setAdding(false)} onAdd={(w) => setItems([...items, w])} />
    </div>
  );
}

function Wheel({ items }: { items: WishItem[] }) {
  const [rot, setRot] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<WishItem | null>(null);
  const weights = items.map((i) => PRIORITY[i.priority].weight);
  const sl = slices(weights);

  const spin = () => {
    if (spinning || items.length < 2) return;
    const i = pick(weights, Math.random());
    setWinner(null);
    setSpinning(true);
    setRot(spinTo(rot, sl[i]));
    setTimeout(() => { setSpinning(false); setWinner(items[i]); }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 50 : 4200);
  };

  const arc = (a0: number, a1: number) => {
    const p = (a: number) => [100 + 95 * Math.sin((a * Math.PI) / 180), 100 - 95 * Math.cos((a * Math.PI) / 180)];
    const [x0, y0] = p(a0), [x1, y1] = p(a1);
    return `M100 100L${x0} ${y0}A95 95 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}Z`;
  };

  return (
    <section className="card lg:sticky lg:top-4">
      <CardTitle icon={<Dices size={18} />} title="Decidir por mí" />
      <p className="mb-4 text-sm text-muted">La ruleta da más espacio a lo que tiene prioridad alta.</p>
      {items.length < 2 ? <p className="text-muted">Necesitas al menos dos deseos pendientes.</p> : (
        <>
          <div className="relative mx-auto aspect-square w-full max-w-72">
            <div aria-hidden className="absolute -top-1 left-1/2 z-10 -translate-x-1/2 border-x-[12px] border-t-[20px] border-x-transparent border-t-ink" />
            <svg viewBox="0 0 200 200" className="size-full drop-shadow-sm" style={{ transform: `rotate(${rot}deg)`, transition: 'transform 4.2s cubic-bezier(0.17, 0.67, 0.12, 1)' }} aria-hidden>
              {items.map((it, i) => {
                const [a0, a1] = sl[i];
                const color = WHEEL[i % WHEEL.length];
                const mid = (a0 + a1) / 2;
                return (
                  <g key={it.id}>
                    <path d={arc(a0, a1)} fill={color} stroke="var(--color-surface)" strokeWidth="2" />
                    <text x="100" y="30" transform={`rotate(${mid} 100 100)`} textAnchor="middle" fontSize="9" fontWeight="700" fill={textOn(color)}>
                      {it.name.length > 16 ? it.name.slice(0, 15) + '…' : it.name}
                    </text>
                  </g>
                );
              })}
              <circle cx="100" cy="100" r="16" fill="var(--color-surface)" stroke="var(--color-line)" strokeWidth="2" />
            </svg>
          </div>
          <button className="btn-primary mt-4 w-full" onClick={spin} disabled={spinning}><Dices size={18} aria-hidden /> {spinning ? 'Girando…' : 'Girar la ruleta'}</button>
          <p className="mt-3 min-h-6 text-center font-semibold" aria-live="polite">{winner && <>Te toca: <span className="text-primary-ink">{winner.name}</span></>}</p>
        </>
      )}
    </section>
  );
}

function AddWish({ open, onClose, onAdd }: { open: boolean; onClose: () => void; onAdd: (w: WishItem) => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Nuevo deseo">
      <form className="space-y-4" onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        onAdd({
          id: uid(), name: String(f.get('name')).trim(), category: String(f.get('category')).trim() || 'General',
          priority: f.get('priority') as WishItem['priority'], price: Number(f.get('price')), saved: Number(f.get('saved')) || 0,
          url: String(f.get('url')).trim() || undefined,
        });
        onClose();
      }}>
        <div><label className="label" htmlFor="w-n">Nombre</label><input id="w-n" name="name" required className="field" /></div>
        <div className="grid grid-cols-2 gap-2">
          <div><label className="label" htmlFor="w-c">Categoría</label><input id="w-c" name="category" list="w-cats" className="field" placeholder="PC, Deporte…" />
            <datalist id="w-cats"><option value="PC" /><option value="Deporte" /><option value="Gadgets" /><option value="Vespino" /><option value="Música" /></datalist></div>
          <div><label className="label" htmlFor="w-p">Prioridad</label>
            <select id="w-p" name="priority" className="field" defaultValue="Media"><option>Alta</option><option>Media</option><option>Baja</option></select></div>
          <div><label className="label" htmlFor="w-pr">Precio estimado (€)</label><input id="w-pr" name="price" type="number" inputMode="decimal" min={1} step="0.01" required className="field" /></div>
          <div><label className="label" htmlFor="w-s">Ya ahorrado (€)</label><input id="w-s" name="saved" type="number" inputMode="decimal" min={0} step="0.01" className="field" /></div>
        </div>
        <div><label className="label" htmlFor="w-u">Enlace (opcional)</label><input id="w-u" name="url" type="url" className="field" placeholder="https://" /></div>
        <button className="btn-primary w-full">Añadir a la wishlist</button>
      </form>
    </Modal>
  );
}
