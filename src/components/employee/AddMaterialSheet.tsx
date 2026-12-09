import { useEffect, useState } from 'react';
import { ChevronLeft, Search, TriangleExclamationPoint } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../common/Toast';
import { ErrorBlock, LoadingBlock, Sheet, Spinner, Stepper } from '../common/ui';
import { errorMessage } from '../../lib/errors';
import { useResource } from '../../lib/hooks';
import { matches } from '../../lib/search';
import { formatQty } from '../../lib/time';
import type { InventoryItem } from '../../types/database';
import { isLowStock } from '../../lib/stock';

export function AddMaterialSheet({
  open, orderId, onClose, onAdded,
}: { open: boolean; orderId: string; onClose: () => void; onAdded: () => void }) {
  const { service } = useApp();
  const toast = useToast();
  const inv = useResource(() => (open ? service.listInventory() : Promise.resolve([])), [service, open]);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<InventoryItem | null>(null);
  const [qty, setQty] = useState('1');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setSelected(null);
      setQty('1');
    }
  }, [open]);

  const qtyValue = Number(qty.replace(',', '.'));
  const tooMuch = qtyValue > MAX_QTY; // mismo tope que la base de datos para un trabajador
  const qtyValid = Number.isFinite(qtyValue) && qtyValue > 0 && !tooMuch;
  const remaining = selected ? selected.quantity - (qtyValid ? qtyValue : 0) : 0;

  async function add() {
    if (!selected || !qtyValid) return;
    setSaving(true);
    try {
      await service.addMaterial(orderId, selected.id, qtyValue);
      toast(`Añadido: ${formatQty(qtyValue)} ${selected.unit} de ${selected.name}`);
      onAdded();
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setSaving(false);
    }
  }

  const items = (inv.data ?? []).filter((i) => matches(query, i.name, i.sku));

  return (
    <Sheet open={open} onClose={onClose} title={selected ? 'Cantidad usada' : 'Añadir material'}>
      {!selected ? (
        <>
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-slate-400" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nombre o código"
              aria-label="Buscar material"
              className="h-14 w-full rounded-xl border border-slate-300 pr-3 pl-11 text-lg"
            />
          </div>
          {inv.loading && !inv.data?.length ? (
            <LoadingBlock />
          ) : inv.error ? (
            <ErrorBlock message={inv.error} onRetry={inv.reload} />
          ) : items.length === 0 ? (
            <p className="py-8 text-center text-base text-slate-500">Ningún material coincide con «{query}».</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {items.map((i) => (
                <li key={i.id}>
                  <button
                    onClick={() => setSelected(i)}
                    className="flex min-h-16 w-full items-center gap-3 py-2 text-left active:bg-slate-50"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block leading-snug font-semibold">{i.name}</span>
                      {i.sku && <span className="font-mono text-sm text-slate-500">{i.sku}</span>}
                    </span>
                    <span className={`tabular shrink-0 text-right font-bold ${isLowStock(i) ? 'text-red-700' : ''}`}>
                      {formatQty(i.quantity)} <span className="text-sm font-medium text-slate-500">{i.unit}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <div>
          <button onClick={() => setSelected(null)} className="-ml-1 mb-3 flex h-10 items-center gap-1 font-semibold text-brand-ink">
            <ChevronLeft className="size-5" aria-hidden /> Cambiar material
          </button>
          <p className="text-xl leading-snug font-bold">{selected.name}</p>
          <p className="mt-1 text-base text-slate-600">
            En almacén: <strong>{formatQty(selected.quantity)} {selected.unit}</strong>
          </p>

          <div className="mt-6 flex items-center justify-center">
            <Stepper
              onMinus={() => setQty(fmt(Math.max(1, (qtyValid ? qtyValue : 1) - 1)))}
              onPlus={() => setQty(fmt((qtyValid ? qtyValue : 0) + 1))}
            >
              <label className="flex flex-col items-center">
                <input
                  inputMode="decimal"
                  value={qty}
                  onChange={(e) => setQty(e.target.value.replace(/[^\d.,]/g, ''))}
                  onFocus={(e) => e.target.select()}
                  aria-label={`Cantidad en ${selected.unit}`}
                  className="tabular h-16 w-28 rounded-xl border border-slate-300 text-center text-3xl font-extrabold"
                />
                <span className="mt-1 text-base font-semibold text-slate-500">{selected.unit}</span>
              </label>
            </Stepper>
          </div>

          {tooMuch && (
            <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-base text-amber-900">
              <TriangleExclamationPoint className="mt-0.5 size-5 shrink-0" aria-hidden />
              Como mucho {formatQty(MAX_QTY)} {selected.unit} por apunte. Si has usado más, añádelo en varias veces o avisa a la oficina.
            </p>
          )}

          {qtyValid && remaining <= selected.min_stock_alert && (
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-base text-amber-900">
              <TriangleExclamationPoint className="mt-0.5 size-5 shrink-0" aria-hidden />
              Quedarán {formatQty(remaining)} {selected.unit}: por debajo del mínimo. Se avisará a la oficina.
            </p>
          )}

          <button
            onClick={() => void add()}
            disabled={!qtyValid || saving}
            className="mt-6 flex h-16 w-full items-center justify-center gap-2 rounded-2xl bg-brand text-xl font-bold text-brand-fg active:opacity-90 disabled:opacity-50"
          >
            {saving && <Spinner />}
            Añadir {qtyValid ? `${formatQty(qtyValue)} ${selected.unit}` : ''}
          </button>
        </div>
      )}
    </Sheet>
  );
}

const MAX_QTY = 1000;
const fmt = (n: number) => (Math.round(n * 100) / 100).toString().replace('.', ',');
