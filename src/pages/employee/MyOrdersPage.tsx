import { useState } from 'react';
import { CalendarDays, ChevronRight, ClipboardList, MapPin, RefreshCw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { EmptyState, ErrorBlock, LoadingBlock, OrderStatusPill } from '../../components/common/ui';
import { useResource } from '../../lib/hooks';
import { relativeDay } from '../../lib/time';
import type { WorkOrder } from '../../types/database';
import { OrderDetailPage } from './OrderDetailPage';

export function MyOrdersPage() {
  const { service } = useApp();
  const { data: orders, error, loading, reload } = useResource(() => service.listMyOpenOrders(), [service]);
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">Mis partes</h1>
        <button
          onClick={() => void reload()}
          aria-label="Actualizar"
          className="grid size-12 place-items-center rounded-full text-slate-600 active:bg-slate-200"
        >
          <RefreshCw className={`size-6 ${loading && orders ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {!orders ? (
        loading ? <LoadingBlock /> : <ErrorBlock message={error ?? 'Error'} onRetry={reload} />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="size-12" />}
          title="No tienes partes abiertos"
          text="Cuando la oficina te asigne un trabajo aparecerá aquí."
        />
      ) : (
        <>
          <p className="mb-3 text-base text-slate-600">
            {orders.length} {orders.length === 1 ? 'parte abierto' : 'partes abiertos'}
          </p>
          <ul className="space-y-3">
            {orders.map((o) => (
              <li key={o.id}>
                <OrderCard order={o} onOpen={() => setOpenId(o.id)} />
              </li>
            ))}
          </ul>
        </>
      )}

      {openId && (
        <OrderDetailPage
          orderId={openId}
          onClose={() => {
            setOpenId(null);
            void reload();
          }}
        />
      )}
    </div>
  );
}

function OrderCard({ order, onOpen }: { order: WorkOrder; onOpen: () => void }) {
  const day = order.scheduled_date ? relativeDay(order.scheduled_date) : null;
  return (
    <button
      onClick={onOpen}
      className="flex w-full items-center gap-3 rounded-2xl bg-white p-4 text-left shadow-sm ring-1 ring-slate-200 active:bg-slate-50"
    >
      <div className="min-w-0 flex-1">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <OrderStatusPill status={order.status} />
          {day && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-semibold ${
                day === 'Hoy' ? 'bg-brand text-brand-fg' : 'bg-slate-100 text-slate-700'
              }`}
            >
              <CalendarDays className="size-4" aria-hidden /> {day}
            </span>
          )}
        </div>
        <p className="text-lg leading-snug font-bold">{order.title}</p>
        <p className="mt-0.5 truncate text-base text-slate-700">{order.client_name}</p>
        {order.address && (
          <p className="mt-1 flex items-center gap-1 truncate text-sm text-slate-500">
            <MapPin className="size-4 shrink-0" aria-hidden /> <span className="truncate">{order.address}</span>
          </p>
        )}
      </div>
      <ChevronRight className="size-6 shrink-0 text-slate-400" aria-hidden />
    </button>
  );
}
