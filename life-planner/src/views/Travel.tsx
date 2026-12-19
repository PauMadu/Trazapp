import { useState } from 'react';
import { BedDouble, Check, Plane, Plus, Trash2, Wallet, X } from 'lucide-react';
import { uid, usePersisted } from '../lib/store';
import { addDays, dayKey, fmtEuro, fromKey } from '../lib/dates';
import { DEFAULT_CHECKLIST, daysUntil, nextTrip, tripDays, type Trip } from '../lib/trips';
import { Bar, CardTitle } from '../components/ui';

const fmtDay = (k: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) => fromKey(k).toLocaleDateString('es-ES', o);

function countdown(t: Trip) {
  const n = daysUntil(t.start);
  if (n > 1) return `Faltan ${n} días`;
  if (n === 1) return 'Mañana';
  if (n === 0) return 'Es hoy';
  return t.end >= dayKey() ? `En curso · día ${1 - n} de ${tripDays(t).length}` : 'Terminado';
}

export default function Travel() {
  const [trips, setTrips] = usePersisted<Trip[]>('trips', []);
  const [sel, setSel] = useState<string | null>(null);
  const [form, setForm] = useState({ destination: '', start: dayKey(addDays(new Date(), 30)), end: dayKey(addDays(new Date(), 33)) });
  const today = dayKey();
  const next = nextTrip(trips);
  const trip = trips.find((t) => t.id === sel) ?? next ?? trips[0];
  const upcoming = trips.filter((t) => t.end >= today).sort((a, b) => a.start.localeCompare(b.start));
  const past = trips.filter((t) => t.end < today).sort((a, b) => b.start.localeCompare(a.start));
  const patch = (id: string, p: Partial<Trip>) => setTrips(trips.map((t) => (t.id === id ? { ...t, ...p } : t)));

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Próximo viaje, destacado */}
      <section className="card lg:col-span-8">
        {next ? (
          <div className="flex h-full flex-col justify-between gap-8">
            <div>
              <p className="text-sm text-muted">Próximo viaje</p>
              <p className="mt-2 font-display text-[clamp(3rem,9vw,5.5rem)] leading-none">{next.destination}</p>
              <p className="mt-3 text-muted tabular-nums">{fmtDay(next.start, { weekday: 'short', day: 'numeric', month: 'long' })} – {fmtDay(next.end, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}</p>
            </div>
            <div className="grid grid-cols-1 gap-4 border-t border-line pt-5 sm:grid-cols-3">
              <p className="text-3xl font-light tabular-nums">{countdown(next)}</p>
              <p className="flex items-start gap-2 text-sm"><Plane size={18} className="mt-0.5 shrink-0 text-accent-ink" aria-hidden /><span className="break-words">{next.flights || <span className="text-muted">Vuelos sin anotar</span>}</span></p>
              <p className="flex items-start gap-2 text-sm"><BedDouble size={18} className="mt-0.5 shrink-0 text-accent-ink" aria-hidden /><span className="break-words">{next.lodging || <span className="text-muted">Alojamiento sin anotar</span>}</span></p>
            </div>
          </div>
        ) : (
          <div><p className="font-display text-4xl">Sin viajes a la vista</p><p className="mt-2 text-muted">Crea uno y aquí verás la cuenta atrás.</p></div>
        )}
      </section>

      <section className="card lg:col-span-4">
        <CardTitle icon={<Plus size={18} />} title="Nuevo viaje" />
        <form className="space-y-3" onSubmit={(e) => {
          e.preventDefault();
          if (!form.destination.trim() || form.end < form.start) return;
          const t: Trip = { id: uid(), destination: form.destination.trim(), start: form.start, end: form.end, itinerary: {},
            checklist: DEFAULT_CHECKLIST.map((text) => ({ id: uid(), text, done: false })) };
          setTrips([...trips, t]);
          setSel(t.id);
          setForm({ ...form, destination: '' });
        }}>
          <div><label className="label" htmlFor="t-d">Destino</label><input id="t-d" required className="field" placeholder="Ej. Lisboa" value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><label className="label" htmlFor="t-s">Ida</label><input id="t-s" type="date" required className="field" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} /></div>
            <div><label className="label" htmlFor="t-e">Vuelta</label><input id="t-e" type="date" required min={form.start} className="field" value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} /></div>
          </div>
          <button className="btn-primary w-full"><Plus size={18} aria-hidden /> Crear viaje</button>
        </form>
      </section>

      {trips.length > 0 && (
        <nav aria-label="Viajes" className="flex flex-wrap gap-2 lg:col-span-12">
          {[...upcoming, ...past].map((t) => (
            <button key={t.id} aria-pressed={trip?.id === t.id} onClick={() => setSel(t.id)}
              className={`min-h-10 rounded-full border px-4 text-sm transition-colors ${trip?.id === t.id ? 'border-ink bg-ink text-canvas' : 'border-line hover:border-ink/30'} ${t.end < today ? 'opacity-70' : ''}`}>
              {t.destination} <span className="tabular-nums opacity-70">· {fmtDay(t.start)}</span>
            </button>
          ))}
        </nav>
      )}

      {trip && <TripDetail key={trip.id} t={trip} patch={(p) => patch(trip.id, p)}
        onDelete={() => { if (confirm(`¿Borrar el viaje a ${trip.destination}?`)) { setTrips(trips.filter((x) => x.id !== trip.id)); setSel(null); } }} />}
    </div>
  );
}

function TripDetail({ t, patch, onDelete }: { t: Trip; patch: (p: Partial<Trip>) => void; onDelete: () => void }) {
  const [item, setItem] = useState('');
  const packed = t.checklist.filter((c) => c.done).length;
  return (
    <>
      <section className="card lg:col-span-7">
        <div className="mb-6 flex items-start justify-between gap-3">
          <input aria-label="Destino" value={t.destination} onChange={(e) => patch({ destination: e.target.value })} className="min-w-0 flex-1 rounded-md bg-transparent font-display text-4xl" />
          <button className="icon-btn" aria-label="Borrar viaje" onClick={onDelete}><Trash2 size={18} /></button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label" htmlFor="d-s">Ida</label><input id="d-s" type="date" className="field" value={t.start} onChange={(e) => e.target.value && patch({ start: e.target.value, end: e.target.value > t.end ? e.target.value : t.end })} /></div>
          <div><label className="label" htmlFor="d-e">Vuelta</label><input id="d-e" type="date" min={t.start} className="field" value={t.end} onChange={(e) => e.target.value >= t.start && patch({ end: e.target.value })} /></div>
          <div className="col-span-2"><label className="label" htmlFor="d-f">Vuelos</label><input id="d-f" className="field" placeholder="Ej. VLC → LIS · 8:05, IB 1234" value={t.flights ?? ''} onChange={(e) => patch({ flights: e.target.value })} /></div>
          <div className="col-span-2"><label className="label" htmlFor="d-l">Alojamiento</label><input id="d-l" className="field" placeholder="Hotel, dirección, código de reserva" value={t.lodging ?? ''} onChange={(e) => patch({ lodging: e.target.value })} /></div>
          <div><label className="label" htmlFor="d-b">Presupuesto (€)</label><input id="d-b" type="number" inputMode="decimal" min={0} className="field tabular-nums" value={t.budget ?? ''} onChange={(e) => patch({ budget: e.target.value === '' ? undefined : Math.max(0, Number(e.target.value)) })} /></div>
          <p className="self-end pb-3 text-sm text-muted tabular-nums">{t.budget ? `≈ ${fmtEuro(Math.round(t.budget / tripDays(t).length))}/día` : ''}</p>
        </div>

        <h3 className="mt-8 mb-2 border-b border-line pb-2 text-2xl">Itinerario</h3>
        <ol>
          {tripDays(t).map((d, i) => (
            <li key={d} className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-3 border-b border-line py-1">
              <span className="text-sm text-muted tabular-nums">Día {i + 1}<br /><span className="text-xs capitalize">{fmtDay(d, { weekday: 'short', day: 'numeric' })}</span></span>
              <input aria-label={`Plan del día ${i + 1}`} placeholder="Qué hacer este día" className="min-h-11 min-w-0 bg-transparent"
                value={t.itinerary[d] ?? ''} onChange={(e) => patch({ itinerary: { ...t.itinerary, [d]: e.target.value } })} />
            </li>
          ))}
        </ol>
      </section>

      <div className="space-y-4 lg:col-span-5">
        <section className="card">
          <CardTitle icon={<Check size={18} />} title="Equipaje y documentos" extra={<span className="text-sm text-muted tabular-nums">{packed}/{t.checklist.length}</span>} />
          <Bar value={t.checklist.length ? packed / t.checklist.length : 0} color="var(--color-accent)" label="Equipaje listo" />
          <ul className="mt-3">
            {t.checklist.map((c) => (
              <li key={c.id} className="flex items-center gap-1">
                <button role="checkbox" aria-checked={c.done} aria-label={c.text} className="grid size-11 shrink-0 place-items-center"
                  onClick={() => patch({ checklist: t.checklist.map((x) => (x.id === c.id ? { ...x, done: !x.done } : x)) })}>
                  <span className={`grid size-5 place-items-center rounded-sm border ${c.done ? 'border-ink bg-ink text-canvas' : 'border-ink/40'}`}>{c.done && <Check size={14} />}</span>
                </button>
                <span className={`min-w-0 flex-1 break-words ${c.done ? 'text-muted line-through' : ''}`}>{c.text}</span>
                <button className="icon-btn" aria-label={`Quitar ${c.text}`} onClick={() => patch({ checklist: t.checklist.filter((x) => x.id !== c.id) })}><X size={16} /></button>
              </li>
            ))}
          </ul>
          <form className="flex items-center gap-1" onSubmit={(e) => {
            e.preventDefault();
            if (!item.trim()) return;
            patch({ checklist: [...t.checklist, { id: uid(), text: item.trim(), done: false }] });
            setItem('');
          }}>
            <span className="grid size-11 shrink-0 place-items-center text-muted"><Plus size={18} aria-hidden /></span>
            <input aria-label="Añadir a la lista" placeholder="Añadir a la lista" className="min-h-11 min-w-0 flex-1 bg-transparent" value={item} onChange={(e) => setItem(e.target.value)} />
          </form>
        </section>
        <section className="card">
          <CardTitle icon={<Wallet size={18} />} title="Notas del viaje" />
          <label htmlFor="d-n" className="sr-only">Notas del viaje</label>
          <textarea id="d-n" rows={6} className="field py-3" placeholder="Restaurantes, ideas, presupuesto por partidas…" value={t.notes ?? ''} onChange={(e) => patch({ notes: e.target.value })} />
        </section>
      </div>
    </>
  );
}
