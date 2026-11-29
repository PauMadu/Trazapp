import { useMemo, useState, type ReactNode } from 'react';
import { CalendarDays, Camera, ClipboardList, Clock3, Kanban, Plus, RefreshCw, Search, Table2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ErrorBlock, LoadingBlock } from '../../components/common/ui';
import { useResource } from '../../lib/hooks';
import { matches } from '../../lib/search';
import { addDays, formatDate, formatQty, parseLocalDate, relativeDay, startOfDay } from '../../lib/time';
import type { WorkOrder, WorkOrderStatus } from '../../types/database';
import { useAdmin } from '../../context/AdminContext';
import { Avatar, Badge, Button, Empty, PageHeader, Panel, inputBase, inputCls, td, th } from '../../components/admin/ui';
import { OrderDrawer } from '../../components/admin/OrderDrawer';
import { OrderFormDialog } from '../../components/admin/OrderFormDialog';
import { STATUS_META } from '../../components/admin/orderStatus';

const COMPLETED_WINDOW_DAYS = 30;
const COLUMNS: WorkOrderStatus[] = ['pending', 'in_progress', 'completed'];

export function OrdersPage() {
  const { service } = useApp();
  const { activeEmployees, nameOf } = useAdmin();
  const since = useMemo(() => addDays(startOfDay(), -COMPLETED_WINDOW_DAYS), []);
  const { data, error, loading, reload } = useResource(() => service.listOrders(since), [service, since]);

  const [view, setView] = useState<'kanban' | 'table'>(() => (window.innerWidth < 768 ? 'table' : 'kanban'));
  const [query, setQuery] = useState('');
  const [assignee, setAssignee] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const orders = (data ?? []).filter(
    (o) =>
      matches(query, o.title, o.client_name, o.address) &&
      (!assignee || (assignee === 'none' ? !o.assigned_to : o.assigned_to === assignee)),
  );
  const unassigned = (data ?? []).filter((o) => !o.assigned_to && o.status !== 'completed').length;

  return (
    <>
      <PageHeader
        title="Partes de trabajo"
        description={`Abiertos y completados en los últimos ${COMPLETED_WINDOW_DAYS} días.`}
        actions={
          <>
            <div className="inline-flex rounded-lg bg-slate-200/70 p-1" role="group" aria-label="Vista">
              <ViewBtn active={view === 'kanban'} onClick={() => setView('kanban')} icon={<Kanban className="size-4" />} label="Kanban" />
              <ViewBtn active={view === 'table'} onClick={() => setView('table')} icon={<Table2 className="size-4" />} label="Tabla" />
            </div>
            <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>Nuevo parte</Button>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input className={`${inputCls} pl-9`} placeholder="Buscar por trabajo, cliente o dirección" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Buscar partes" />
        </div>
        <select className={`${inputBase} w-auto`} value={assignee} onChange={(e) => setAssignee(e.target.value)} aria-label="Filtrar por empleado">
          <option value="">Todo el equipo</option>
          <option value="none">Sin asignar ({unassigned})</option>
          {activeEmployees.filter((m) => m.role === 'employee').map((m) => (
            <option key={m.id} value={m.id}>{m.full_name}</option>
          ))}
        </select>
        <Button variant="ghost" size="sm" icon={<RefreshCw className={`size-4 ${loading && data ? 'animate-spin' : ''}`} />} onClick={() => void reload()}>
          Actualizar
        </Button>
      </div>

      {!data ? (
        loading ? <LoadingBlock /> : <ErrorBlock message={error ?? 'Error'} onRetry={reload} />
      ) : view === 'kanban' ? (
        <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
          {COLUMNS.map((status) => {
            const list = orders.filter((o) => o.status === status);
            const meta = STATUS_META[status];
            return (
              <section key={status} className={`w-[85vw] max-w-sm shrink-0 snap-start rounded-xl p-3 md:w-auto md:max-w-none ${meta.column}`}>
                <h2 className="mb-3 flex items-center gap-2 px-1 text-sm font-semibold text-slate-700">
                  <span className={`size-2 rounded-full ${meta.dot}`} /> {meta.label}
                  <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-xs font-bold text-slate-600 shadow-sm">{list.length}</span>
                </h2>
                <div className="space-y-2">
                  {list.length === 0 && <p className="rounded-lg border border-dashed border-slate-300 p-4 text-center text-xs text-slate-400">Sin partes</p>}
                  {list.map((o) => (
                    <OrderCard key={o.id} order={o} assigneeName={o.assigned_to ? nameOf(o.assigned_to) : null} onOpen={() => setOpenId(o.id)} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <Panel bodyClass="overflow-x-auto">
          {orders.length === 0 ? (
            <Empty icon={<ClipboardList className="size-10" />} title="No hay partes que coincidan" />
          ) : (
            <table className="w-full min-w-[760px]">
              <thead className="border-b border-slate-100 bg-slate-50">
                <tr>
                  <th className={th}>Trabajo / cliente</th>
                  <th className={th}>Asignado</th>
                  <th className={th}>Fecha</th>
                  <th className={th}>Estado</th>
                  <th className={`${th} text-right`}>Horas</th>
                  <th className={`${th} text-right`}>Fotos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => (
                  <tr key={o.id} onClick={() => setOpenId(o.id)} className="cursor-pointer hover:bg-slate-50">
                    <td className={td}>
                      <p className="font-medium text-slate-900">{o.title}</p>
                      <p className="text-xs text-slate-500">{o.client_name}</p>
                    </td>
                    <td className={td}>
                      {o.assigned_to ? (
                        <span className="flex items-center gap-2"><Avatar name={nameOf(o.assigned_to)} size="size-7" /> {nameOf(o.assigned_to)}</span>
                      ) : (
                        <Badge tone="amber">Sin asignar</Badge>
                      )}
                    </td>
                    <td className={`${td} whitespace-nowrap`}>{o.scheduled_date ? formatDate(parseLocalDate(o.scheduled_date)) : '—'}</td>
                    <td className={td}>
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_META[o.status].badge}`}>
                        <span className={`size-1.5 rounded-full ${STATUS_META[o.status].dot}`} /> {STATUS_META[o.status].label}
                      </span>
                    </td>
                    <td className={`${td} tabular text-right`}>{o.hours_worked !== null ? formatQty(o.hours_worked) : '—'}</td>
                    <td className={`${td} tabular text-right`}>{o.photo_urls.length || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
      )}

      {openId && <OrderDrawer orderId={openId} onClose={() => setOpenId(null)} onChanged={() => void reload()} />}
      <OrderFormDialog
        open={creating}
        order={null}
        onClose={() => setCreating(false)}
        onSaved={(o) => {
          setCreating(false);
          void reload();
          setOpenId(o.id);
        }}
      />
    </>
  );
}

function ViewBtn({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: ReactNode; label: string }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium ${active ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
    >
      {icon} {label}
    </button>
  );
}

function OrderCard({ order, assigneeName, onOpen }: { order: WorkOrder; assigneeName: string | null; onOpen: () => void }) {
  const day = order.scheduled_date ? relativeDay(order.scheduled_date) : null;
  const overdue = order.status !== 'completed' && order.scheduled_date && parseLocalDate(order.scheduled_date) < startOfDay();
  return (
    <button onClick={onOpen} className="block w-full rounded-lg bg-white p-3 text-left shadow-sm ring-1 ring-slate-200 transition hover:shadow hover:ring-slate-300">
      <p className="text-sm leading-snug font-semibold text-slate-900">{order.title}</p>
      <p className="mt-0.5 truncate text-xs text-slate-500">{order.client_name}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        {assigneeName ? (
          <span className="flex items-center gap-1.5 font-medium text-slate-700"><Avatar name={assigneeName} size="size-6" /> {assigneeName.split(' ')[0]}</span>
        ) : (
          <Badge tone="amber">Sin asignar</Badge>
        )}
        {day && (
          <span className={`ml-auto inline-flex items-center gap-1 ${overdue ? 'font-semibold text-red-600' : ''}`}>
            <CalendarDays className="size-3.5" aria-hidden /> {day}
          </span>
        )}
      </div>
      {(order.photo_urls.length > 0 || order.hours_worked !== null) && (
        <div className="mt-2 flex gap-3 border-t border-slate-100 pt-2 text-xs text-slate-500">
          {order.photo_urls.length > 0 && <span className="inline-flex items-center gap-1"><Camera className="size-3.5" aria-hidden /> {order.photo_urls.length}</span>}
          {order.hours_worked !== null && <span className="inline-flex items-center gap-1"><Clock3 className="size-3.5" aria-hidden /> {formatQty(order.hours_worked)} h</span>}
        </div>
      )}
    </button>
  );
}
