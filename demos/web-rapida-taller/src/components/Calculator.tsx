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
    <div className="rounded-2xl border border-line bg-surface p-5 text-ink shadow-sm sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl leading-tight font-bold">Presupuesto al instante</h2>
          <p className="mt-1 text-sm text-muted">Sin registrarte · IVA incluido</p>
        </div>
        {/* Precio siempre a la vista mientras se eligen opciones */}
        <p className="shrink-0 rounded-lg bg-primary px-3 py-1.5 text-right leading-none">
          <span className="block text-sm font-medium text-ink/75">Estimado</span>
          <span className="font-display text-2xl font-extrabold tracking-tight tabular-nums">{euros(price)}</span>
        </p>
      </div>

      {/* 1 · Servicio */}
      <fieldset className="mt-5 min-w-0">
        <legend className="mb-2 text-sm font-semibold text-muted">1. ¿Qué necesitas?</legend>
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
                className={`flex min-h-[4.5rem] flex-col items-start justify-between gap-1 rounded-lg border px-2.5 py-2 text-left text-sm leading-tight font-semibold transition-colors ${
                  on ? 'border-ink bg-ink text-white' : 'border-line bg-canvas hover:border-ink/30'
                }`}
              >
                <Icon className={`size-5 ${on ? 'text-primary' : 'text-muted'}`} aria-hidden />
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
            <legend className="mb-2 text-sm font-semibold text-muted">{c.label}</legend>
            <div className={`grid gap-2 ${c.options.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
              {c.options.map((o) => {
                const on = sel[c.id] === o.id;
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => choose(c.id, o.id)}
                    aria-pressed={on}
                    className={`min-h-11 rounded-lg border-2 px-2.5 py-2 text-left transition-colors ${
                      on ? 'border-ink bg-primary-soft' : 'border-line hover:border-ink/30'
                    }`}
                  >
                    <span className="block text-[15px] leading-tight font-semibold">{o.label}</span>
                    {o.hint && <span className="mt-0.5 block text-sm leading-tight text-muted">{o.hint}</span>}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>

      {/* Extras */}
      <fieldset className="mt-5 min-w-0">
        <legend className="mb-2 text-sm font-semibold text-muted">Extras</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {EXTRAS.map((e) => {
            const on = extras.includes(e.id);
            return (
              <label
                key={e.id}
                className={`flex cursor-pointer items-start gap-3 rounded-lg border-2 p-3 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink ${on ? 'border-ink bg-primary-soft' : 'border-line hover:border-ink/30'}`}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={on}
                  onChange={() => setExtras((x) => (on ? x.filter((i) => i !== e.id) : [...x, e.id]))}
                />
                <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border-2 ${on ? 'border-ink bg-ink text-primary' : 'border-zinc-300'}`}>
                  {on && <Check className="size-3.5" strokeWidth={3} />}
                </span>
                <span className="min-w-0">
                  <span className="block text-[15px] leading-tight font-semibold">
                    {e.label} <span className="whitespace-nowrap text-muted">+{euros(e.amount)}</span>
                  </span>
                  <span className="block text-sm text-muted">{e.hint}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* 3 · Cuándo */}
      <fieldset className="mt-5 min-w-0">
        <legend className="mb-2 text-sm font-semibold text-muted">2. ¿Cuándo te viene bien?</legend>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {days.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setDayId(d.id)}
              aria-pressed={d.id === day?.id}
              className={`h-11 shrink-0 rounded-lg border px-4 text-sm font-semibold whitespace-nowrap transition-colors ${
                d.id === day?.id ? 'border-ink bg-ink text-white' : 'border-line bg-canvas hover:border-ink/30'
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
                className={`h-11 rounded-lg border-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                  slot === s ? 'border-ink bg-primary-soft' : 'border-line hover:border-ink/30'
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
              className="h-11 w-full rounded-lg border-2 border-line bg-surface px-3 text-base placeholder:text-zinc-400 focus:border-ink focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="sr-only">Modelo del coche</span>
            <input
              id="calc-car"
              value={car}
              onChange={(e) => setCar(e.target.value)}
              placeholder="Coche, p. ej. Seat León 2018"
              className="h-11 w-full rounded-lg border-2 border-line bg-surface px-3 text-base placeholder:text-zinc-400 focus:border-ink focus:outline-none"
            />
          </label>
        </div>
      </fieldset>

      {/* Resultado */}
      <div className="mt-5 rounded-xl border border-line bg-canvas p-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-sm text-muted">Precio estimado</p>
            <p className="font-display text-5xl leading-none font-extrabold tracking-tight tabular-nums" aria-live="polite">
              {euros(price)}
            </p>
          </div>
          <p className="flex items-center gap-1 pb-1 text-sm text-muted">
            <Clock3 className="size-4" aria-hidden /> {service.duration} aprox.
          </p>
        </div>
        <ul className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
          {lines.map((l) => (
            <li key={l.label} className="flex justify-between gap-3">
              <span className="text-muted">{l.label}</span>
              <span className="shrink-0 tabular-nums">{l.amount === 0 ? 'Incluido' : euros(l.amount)}</span>
            </li>
          ))}
        </ul>
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 flex min-h-14 items-center justify-center gap-2 rounded-lg bg-wa px-4 text-lg font-bold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-wa-hover motion-reduce:transition-none motion-reduce:hover:translate-y-0"
        >
          <MessageCircle className="size-6" aria-hidden /> Pedir cita por WhatsApp
        </a>
        <p className="mt-3 flex items-start gap-1.5 text-sm text-muted">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          IVA incluido. Precio orientativo: te lo confirmamos al ver el coche y no tocamos nada sin tu permiso.
        </p>
      </div>
    </div>
  );
}
