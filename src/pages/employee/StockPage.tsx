import { useState, type ReactNode } from 'react';
import { PackageSearch, RefreshCw, Search, TriangleExclamationPoint, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { EmptyState, ErrorBlock, LoadingBlock } from '../../components/common/ui';
import { useResource } from '../../lib/hooks';
import { matches } from '../../lib/search';
import { formatQty } from '../../lib/time';
import type { InventoryItem } from '../../types/database';
import { isLowStock } from '../../lib/stock';

export function StockPage() {
  const { service } = useApp();
  const { data, error, loading, reload } = useResource(() => service.listInventory(), [service]);
  const [query, setQuery] = useState('');
  const [onlyLow, setOnlyLow] = useState(false);

  const all = data ?? [];
  const lowCount = all.filter(isLowStock).length;
  const items = all.filter((i) => (!onlyLow || isLowStock(i)) && matches(query, i.name, i.sku));

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">Material</h1>
        <button onClick={() => void reload()} aria-label="Actualizar" className="grid size-12 place-items-center rounded-full text-slate-600 active:bg-slate-200">
          <RefreshCw className={`size-6 ${loading && data ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Buscador fijo bajo la cabecera */}
      <div className="sticky top-[calc(4.25rem+env(safe-area-inset-top))] z-30 -mx-4 bg-slate-100 px-4 pt-1 pb-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-6 -translate-y-1/2 text-slate-400" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar material o código…"
            aria-label="Buscar material"
            className="h-14 w-full rounded-2xl border border-slate-300 bg-white pr-12 pl-12 text-lg shadow-sm [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button onClick={() => setQuery('')} aria-label="Borrar búsqueda" className="absolute top-1/2 right-1 grid size-12 -translate-y-1/2 place-items-center text-slate-500">
              <X className="size-5" />
            </button>
          )}
        </div>
        <div className="mt-3 flex gap-2">
          <Chip active={!onlyLow} onClick={() => setOnlyLow(false)}>Todo ({all.length})</Chip>
          <Chip active={onlyLow} onClick={() => setOnlyLow(true)} danger>
            <TriangleExclamationPoint className="size-4" aria-hidden /> Stock bajo ({lowCount})
          </Chip>
        </div>
      </div>

      {!data ? (
        loading ? <LoadingBlock /> : <ErrorBlock message={error ?? 'Error'} onRetry={reload} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<PackageSearch className="size-12" />}
          title={onlyLow && !query ? 'Todo el stock está en orden' : 'Sin resultados'}
          text={query ? `Ningún material coincide con «${query}».` : undefined}
        />
      ) : (
        <ul className="space-y-2">
          {items.map((i) => (
            <li key={i.id}>
              <StockRow item={i} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function StockRow({ item }: { item: InventoryItem }) {
  const low = isLowStock(item);
  return (
    <div
      className={`flex items-center gap-3 rounded-2xl border-l-8 bg-white p-4 shadow-sm ring-1 ring-slate-200 ${
        low ? 'border-l-red-600' : 'border-l-emerald-500'
      }`}
    >
      <div className="min-w-0 flex-1">
        <p className="text-lg leading-snug font-semibold">{item.name}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          {item.sku && <span className="font-mono text-sm text-slate-500">{item.sku}</span>}
          {low && (
            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-sm font-bold text-red-800">
              <TriangleExclamationPoint className="size-4" aria-hidden /> Stock bajo · mín. {formatQty(item.min_stock_alert)}
            </span>
          )}
        </div>
      </div>
      <div className="shrink-0 text-right">
        <p className={`tabular text-3xl leading-none font-extrabold ${low ? 'text-red-700' : ''}`}>{formatQty(item.quantity)}</p>
        <p className="mt-1 text-sm font-medium text-slate-500">{item.unit}</p>
      </div>
    </div>
  );
}

function Chip({ active, onClick, danger, children }: { active: boolean; onClick: () => void; danger?: boolean; children: ReactNode }) {
  const on = danger ? 'bg-red-700 text-white' : 'bg-slate-900 text-white';
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`flex h-11 items-center gap-1.5 rounded-full px-4 text-base font-semibold ${active ? on : 'bg-white text-slate-700 ring-1 ring-slate-300'}`}
    >
      {children}
    </button>
  );
}
