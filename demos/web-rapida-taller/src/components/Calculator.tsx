import { useEffect, useMemo, useState } from 'react';
import { Check, Clock3, Info, MessageCircle } from 'lucide-react';
import { BUSINESS } from '../config';
import { EXTRAS, SERVICES, defaultSelection, euros, total, type Line, type Selection } from '../pricing';
import { nextOpenDays } from '../lib/hours';

interface Props {
  serviceId: string;
  onServiceChange: (id: string) => void;
  onPriceChange?: (price: number) => void;
}

/**
 * Minifuncionalidad de la web: presupuesto al instante + petición de cita por
 * WhatsApp con el mensaje ya escrito. Sin servidor ni base de datos: es la
 * pieza incluida en el pack «Web rápida» (desde 250 €).
 */
export function Calculator({ serviceId, onServiceChange, onPriceChange }: Props) {
  const service = SERVICES.find((s) => s.id === serviceId) ?? SERVICES[0];
  const [selections, setSelections] = useState<Record<string, Selection>>(() =>
    Object.fromEntries(SERVICES.map((s) => [s.id, defaultSelection(s)])),
  );
  const [extras, setExtras] = useState<string[]>([]);
  const days = useMemo(() => nextOpenDays(6), []);
  const [dayId, setDayId] = useState(days[0]?.id ?? '');
  const [slot, setSlot] = useState<'mañana' | 'tarde'>('mañana');
  const [name, setName] = useState('');
  const [car, setCar] = useState('');

  const sel = selections[service.id];
  const day = days.find((d) => d.id === dayId) ?? days[0];
  const lines: Line[] = [
    ...service.lines(sel),
    ...EXTRAS.filter((e) => extras.includes(e.id)).map((e) => ({ label: e.label, amount: e.amount })),
  ];
  const price = total(lines);

  useEffect(() => onPriceChange?.(price), [price, onPriceChange]);
  useEffect(() => {
    if (day && !day.hasAfternoon && slot === 'tarde') setSlot('mañana');
  }, [day, slot]);

  const choose = (choiceId: string, optionId: string) =>
    setSelections((s) => ({ ...s, [service.id]: { ...s[service.id], [choiceId]: optionId } }));

  const summary = service.choices
    .map((c) => c.options.find((o) => o.id === sel[c.id])?.label)
    .filter(Boolean)
    .join(', ');
  const chosenExtras = EXTRAS.filter((e) => extras.includes(e.id)).map((e) => e.label.toLowerCase());

  const message = [
    `Hola, ${BUSINESS.name}. Quiero pedir cita:`,
    `• Servicio: ${service.name} (${summary})`,
    chosenExtras.length ? `• Extras: ${chosenExtras.join(' y ')}` : null,
    car.trim() ? `• Coche: ${car.trim()}` : null,
    day ? `• Me viene bien: ${day.long}, por la ${slot}` : null,
    `• Precio estimado en la web: ${euros(price)} (IVA incluido)`,
    name.trim() ? `Soy ${name.trim()}. ¡Gracias!` : '¡Gracias!',
  ]
    .filter(Boolean)
    .join('\n');
  const waUrl = `https://wa.me/${BUSINESS.whatsapp}?text=${encodeURIComponent(message)}`;

  return (
    <div className="rounded-3xl bg-white p-5 text-asphalt shadow-2xl shadow-black/30 ring-1 ring-black/5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl leading-none font-bold uppercase">Presupuesto al instante</h2>
          <p className="mt-1 text-sm text-slate-500">Sin registrarte · IVA incluido</p>
        </div>
        {/* Precio siempre a la vista mientras se eligen opciones */}
        <p className="shrink-0 rounded-xl bg-signal px-3 py-1.5 text-right leading-none">
          <span className="block text-[11px] font-semibold text-asphalt/70">Estimado</span>
          <span className="font-display text-2xl font-bold tabular-nums">{euros(price)}</span>
        </p>
      </div>

      {/* 1 · Servicio */}
      <fieldset className="mt-5 min-w-0">
        <legend className="mb-2 text-sm font-semibold text-slate-600">1. ¿Qué necesitas?</legend>
        <div className="grid grid-cols-3 gap-2">
          {SERVICES.map((s) => {
            const on = s.id === service.id;
            const Icon = s.icon;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onServiceChange(s.id)}
                aria-pressed={on}
                className={`flex min-h-[4.5rem] flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-center text-sm leading-tight font-semibold transition ${
                  on ? 'bg-asphalt text-white' : 'bg-concrete text-asphalt hover:bg-slate-200'
                }`}
              >
                <Icon className={`size-5 ${on ? 'text-signal' : 'text-slate-500'}`} aria-hidden />
                {s.short}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* 2 · Opciones del servicio */}
      <div className="mt-5 space-y-4">
        {service.choices.map((c) => (
          <fieldset key={c.id} className="min-w-0">
            <legend className="mb-2 text-sm font-semibold text-slate-600">{c.label}</legend>
            <div className={`grid gap-2 ${c.options.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
              {c.options.map((o) => {
                const on = sel[c.id] === o.id;
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => choose(c.id, o.id)}
                    aria-pressed={on}
                    className={`rounded-xl border-2 px-2 py-2 text-left transition ${
                      on ? 'border-asphalt bg-signal/20' : 'border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <span className="block text-[15px] leading-tight font-semibold">{o.label}</span>
                    {o.hint && <span className="mt-0.5 block text-xs leading-tight text-slate-500">{o.hint}</span>}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>

      {/* Extras */}
      <fieldset className="mt-5 min-w-0">
        <legend className="mb-2 text-sm font-semibold text-slate-600">Extras</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {EXTRAS.map((e) => {
            const on = extras.includes(e.id);
            return (
              <label
                key={e.id}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 p-3 transition ${on ? 'border-asphalt bg-signal/20' : 'border-slate-200 hover:border-slate-400'}`}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={on}
                  onChange={() => setExtras((x) => (on ? x.filter((i) => i !== e.id) : [...x, e.id]))}
                />
                <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border-2 ${on ? 'border-asphalt bg-asphalt text-signal' : 'border-slate-300'}`}>
                  {on && <Check className="size-3.5" strokeWidth={3} />}
                </span>
                <span className="min-w-0">
                  <span className="block text-[15px] leading-tight font-semibold">
                    {e.label} <span className="whitespace-nowrap text-slate-500">+{euros(e.amount)}</span>
                  </span>
                  <span className="block text-xs text-slate-500">{e.hint}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* 3 · Cuándo */}
      <fieldset className="mt-5 min-w-0">
        <legend className="mb-2 text-sm font-semibold text-slate-600">2. ¿Cuándo te viene bien?</legend>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {days.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setDayId(d.id)}
              aria-pressed={d.id === day?.id}
              className={`h-11 shrink-0 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition ${
                d.id === day?.id ? 'bg-asphalt text-white' : 'bg-concrete hover:bg-slate-200'
              }`}
            >
              {d.short}
            </button>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(['mañana', 'tarde'] as const).map((s) => {
            const disabled = s === 'tarde' && !day?.hasAfternoon;
            return (
              <button
                key={s}
                type="button"
                disabled={disabled}
                onClick={() => setSlot(s)}
                aria-pressed={slot === s}
                className={`h-11 rounded-xl border-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                  slot === s ? 'border-asphalt bg-signal/20' : 'border-slate-200 hover:border-slate-400'
                }`}
              >
                Por la {s}
              </button>
            );
          })}
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <label className="block">
            <span className="sr-only">Tu nombre</span>
            <input
              id="calc-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Tu nombre (opcional)"
              autoComplete="given-name"
              className="h-11 w-full rounded-xl border-2 border-slate-200 px-3 text-base placeholder:text-slate-400 focus:border-asphalt focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="sr-only">Modelo del coche</span>
            <input
              id="calc-car"
              value={car}
              onChange={(e) => setCar(e.target.value)}
              placeholder="Coche, p. ej. Seat León 2018"
              className="h-11 w-full rounded-xl border-2 border-slate-200 px-3 text-base placeholder:text-slate-400 focus:border-asphalt focus:outline-none"
            />
          </label>
        </div>
      </fieldset>

      {/* Resultado */}
      <div className="mt-5 rounded-2xl bg-asphalt p-4 text-white">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-sm text-white/70">Precio estimado</p>
            <p className="font-display text-5xl leading-none font-bold tabular-nums" aria-live="polite">
              {euros(price)}
            </p>
          </div>
          <p className="flex items-center gap-1 pb-1 text-sm text-white/70">
            <Clock3 className="size-4" aria-hidden /> {service.duration} aprox.
          </p>
        </div>
        <ul className="mt-3 space-y-1 border-t border-white/15 pt-3 text-sm">
          {lines.map((l) => (
            <li key={l.label} className="flex justify-between gap-3">
              <span className="text-white/80">{l.label}</span>
              <span className="shrink-0 tabular-nums">{l.amount === 0 ? 'Incluido' : euros(l.amount)}</span>
            </li>
          ))}
        </ul>
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 flex h-14 items-center justify-center gap-2 rounded-xl bg-wa text-lg font-bold text-white transition hover:brightness-110"
        >
          <MessageCircle className="size-6" aria-hidden /> Pedir cita por WhatsApp
        </a>
        <p className="mt-2 flex items-start gap-1.5 text-xs text-white/60">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          IVA incluido. Precio orientativo: te lo confirmamos al ver el coche y no tocamos nada sin tu permiso.
        </p>
      </div>
    </div>
  );
}
