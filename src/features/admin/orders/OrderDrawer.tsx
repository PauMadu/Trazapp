import { useEffect, useState, type ReactNode } from 'react';
import { CalendarDays, Camera, Clock3, ExternalLink, MapPin, Package, Pencil, Trash, UserRound } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { useToast } from '../../../components/Toast';
import { LoadingBlock, Spinner } from '../../../components/ui';
import { errorMessage } from '../../../lib/errors';
import { useResource } from '../../../lib/hooks';
import { formatDate, formatMoney, formatQty, formatTime, parseLocalDate } from '../../../lib/time';
import type { WorkOrder, WorkOrderStatus } from '../../../lib/types';
import { useAdmin } from '../AdminContext';
import { Button, ConfirmDialog, Dialog, Drawer, inputCls, th, td } from '../ui';
import { OrderFormDialog } from './OrderForm';
import { STATUS_META } from './orderMeta';

/** Detalle del parte para el gerente: revisión de fotos, material y notas del operario. */
export function OrderDrawer({
  orderId, onClose, onChanged,
}: { orderId: string; onClose: () => void; onChanged: () => void }) {
  const { service } = useApp();
  const { activeEmployees, nameOf } = useAdmin();
  const toast = useToast();

  const orderRes = useResource(() => service.getOrder(orderId), [service, orderId]);
  const materialsRes = useResource(() => service.listOrderMaterials(orderId), [service, orderId]);
  const inventoryRes = useResource(() => service.listInventory(), [service]);
  const [order, setOrder] = useState<WorkOrder | null>(null);
  useEffect(() => {
    if (orderRes.data) setOrder(orderRes.data);
  }, [orderRes.data]);
  const photoKey = order?.photo_urls.join('|') ?? '';
  const photosRes = useResource(() => service.getPhotoUrls(order?.photo_urls ?? []), [service, photoKey]);

  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [viewer, setViewer] = useState<string | null>(null);

  async function patch(p: { status?: WorkOrderStatus; assigned_to?: string | null }, msg: string) {
    if (!order) return;
    setBusy(Object.keys(p)[0]);
    try {
      setOrder(await service.updateOrderAdmin(order.id, p));
      toast(msg);
      onChanged();
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    setBusy('delete');
    try {
      await service.deleteOrder(orderId);
      toast('Parte eliminado');
      onChanged();
      onClose();
    } catch (e) {
      toast(errorMessage(e), 'error');
      setBusy(null);
    }
  }

  const costs = new Map((inventoryRes.data ?? []).map((i) => [i.id, i.unit_cost]));
  const materials = materialsRes.data ?? [];
  const materialCost = materials.reduce((acc, m) => acc + m.quantity_used * (costs.get(m.item_id) ?? 0), 0);

  return (
    <Drawer
      open
      onClose={onClose}
      title={order?.title ?? 'Parte de trabajo'}
      subtitle={order && <StatusText status={order.status} completedAt={order.completed_at} />}
      footer={
        order && (
          <>
            <Button variant="ghost" icon={<Trash className="size-4" />} onClick={() => setConfirmDelete(true)} className="mr-auto text-red-600 hover:bg-red-50">
              Eliminar
            </Button>
            <Button icon={<Pencil className="size-4" />} onClick={() => setEditing(true)}>Editar</Button>
          </>
        )
      }
    >
      {!order ? (
        orderRes.loading ? <LoadingBlock /> : <p className="text-sm text-red-600">{orderRes.error}</p>
      ) : (
        <div className="space-y-5">
          {/* Cabecera */}
          <section className="space-y-2 rounded-xl bg-white p-4 text-sm ring-1 ring-slate-200">
            <Row icon={<UserRound className="size-4" />}>{order.client_name}</Row>
            {order.address && (
              <Row icon={<MapPin className="size-4" />}>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.address)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-brand-ink hover:underline"
                >
                  {order.address} <ExternalLink className="size-3" />
                </a>
              </Row>
            )}
            {order.scheduled_date && <Row icon={<CalendarDays className="size-4" />}>{formatDate(parseLocalDate(order.scheduled_date))}</Row>}
            {order.description && <p className="border-t border-slate-100 pt-2 whitespace-pre-line text-slate-700">{order.description}</p>}
          </section>

          {/* Asignación y estado */}
          <section className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-500 uppercase">Asignado a</span>
              <select
                className={inputCls}
                value={order.assigned_to ?? ''}
                disabled={busy !== null}
                onChange={(e) => void patch({ assigned_to: e.target.value || null }, 'Asignación actualizada')}
              >
                <option value="">Sin asignar</option>
                {activeEmployees.filter((m) => m.role === 'employee' || m.id === order.assigned_to).map((m) => (
                  <option key={m.id} value={m.id}>{m.full_name}</option>
                ))}
              </select>
            </label>
            <div>
              <span className="mb-1 block text-xs font-semibold text-slate-500 uppercase">Estado</span>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
                {(Object.keys(STATUS_META) as WorkOrderStatus[]).map((s) => (
                  <button
                    key={s}
                    disabled={busy !== null}
                    onClick={() => s !== order.status && void patch({ status: s }, 'Estado actualizado')}
                    className={`h-8 rounded-md text-xs font-semibold transition ${
                      order.status === s ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {STATUS_META[s].label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Informe del operario */}
          <section>
            <h3 className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">Informe de {nameOf(order.assigned_to)}</h3>
            <div className="rounded-xl bg-white p-4 text-sm ring-1 ring-slate-200">
              <p className="whitespace-pre-line text-slate-700">{order.work_notes || <span className="text-slate-400">Sin notas del operario.</span>}</p>
              <p className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3 text-slate-600">
                <Clock3 className="size-4" aria-hidden /> Horas dedicadas:{' '}
                <strong className="text-slate-900">{order.hours_worked !== null ? `${formatQty(order.hours_worked)} h` : '—'}</strong>
              </p>
            </div>
          </section>

          {/* Fotos */}
          <section>
            <h3 className="mb-2 flex items-center gap-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">
              <Camera className="size-4" aria-hidden /> Fotos ({order.photo_urls.length})
            </h3>
            {order.photo_urls.length === 0 ? (
              <p className="rounded-xl bg-white p-4 text-sm text-slate-400 ring-1 ring-slate-200">Todavía no hay fotos.</p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {order.photo_urls.map((p, i) => {
                  const url = photosRes.data?.[p];
                  return (
                    <button key={p} onClick={() => url && setViewer(url)} aria-label={`Ampliar foto ${i + 1}`} className="aspect-square overflow-hidden rounded-lg bg-slate-200 ring-1 ring-slate-200 hover:opacity-90">
                      {url ? <img src={url} alt="" className="size-full object-cover" loading="lazy" /> : <Spinner className="m-auto size-5 text-slate-400" />}
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Material */}
          <section>
            <h3 className="mb-2 flex items-center gap-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">
              <Package className="size-4" aria-hidden /> Material consumido
            </h3>
            <div className="overflow-hidden rounded-xl bg-white ring-1 ring-slate-200">
              {materials.length === 0 ? (
                <p className="p-4 text-sm text-slate-400">{materialsRes.loading ? 'Cargando…' : 'Sin material registrado.'}</p>
              ) : (
                <table className="w-full">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className={th}>Material</th>
                      <th className={`${th} text-right`}>Cantidad</th>
                      <th className={`${th} text-right`}>Coste</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {materials.map((m) => {
                      const c = costs.get(m.item_id);
                      return (
                        <tr key={m.id}>
                          <td className={td}>
                            {m.item_name}
                            <span className="block text-xs text-slate-400">{formatDate(new Date(m.created_at))} · {formatTime(m.created_at)}</span>
                          </td>
                          <td className={`${td} tabular text-right whitespace-nowrap`}>{formatQty(m.quantity_used)} {m.unit}</td>
                          <td className={`${td} tabular text-right`}>{c != null ? formatMoney(c * m.quantity_used) : '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-50">
                      <td className={`${td} font-semibold`} colSpan={2}>Total material (coste estimado)</td>
                      <td className={`${td} tabular text-right font-semibold`}>{formatMoney(materialCost)}</td>
                    </tr>
                  </tfoot>
                </table>
              )}
            </div>
          </section>
        </div>
      )}

      <OrderFormDialog
        open={editing}
        order={order}
        onClose={() => setEditing(false)}
        onSaved={(o) => {
          setOrder(o);
          setEditing(false);
          onChanged();
        }}
      />
      <ConfirmDialog
        open={confirmDelete}
        title="¿Eliminar este parte?"
        message="Se borrará el parte. El material ya descontado no vuelve al stock y sus consumos quedan sin parte asociado."
        confirmLabel="Eliminar parte"
        busy={busy === 'delete'}
        onConfirm={() => void remove()}
        onClose={() => setConfirmDelete(false)}
      />
      <Dialog open={!!viewer} onClose={() => setViewer(null)} title="Foto del trabajo" size="xl">
        {viewer && <img src={viewer} alt="Foto del trabajo" className="mx-auto max-h-[75dvh] rounded-lg" />}
      </Dialog>
    </Drawer>
  );
}

function Row({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 text-slate-800">
      <span className="mt-0.5 text-slate-400">{icon}</span>
      <span>{children}</span>
    </p>
  );
}

function StatusText({ status, completedAt }: { status: WorkOrderStatus; completedAt: string | null }) {
  const m = STATUS_META[status];
  return (
    <span className="flex flex-wrap items-center gap-2 text-sm">
      <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold ${m.badge}`}>
        <span className={`size-1.5 rounded-full ${m.dot}`} /> {m.label}
      </span>
      {completedAt && (
        <span className="text-slate-500">
          Terminado el {formatDate(new Date(completedAt))} a las {formatTime(completedAt)}
        </span>
      )}
    </span>
  );
}
