import { useEffect, useState, type ReactNode } from 'react';
import {
  Camera, CalendarDays, CircleCheck, ChevronLeft, Navigation, Package, Play, Plus, Save, UserRound,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../components/common/Toast';
import { Card, ConfirmSheet, ErrorBlock, LoadingBlock, OrderStatusPill, SectionTitle, Sheet, Spinner, Stepper } from '../../components/common/ui';
import { compressImage } from '../../lib/image';
import { errorMessage } from '../../lib/errors';
import { useBackButton, useResource } from '../../lib/hooks';
import { formatQty, formatShortDay, formatTime, relativeDay } from '../../lib/time';
import type { WorkOrder, WorkOrderStatus } from '../../types/database';
import { AddMaterialSheet } from '../../components/employee/AddMaterialSheet';

/** Vista a pantalla completa de un parte. "Atrás" (botón o gesto del móvil) la cierra. */
export function OrderDetailPage({ orderId, onClose }: { orderId: string; onClose: () => void }) {
  const { service } = useApp();
  const toast = useToast();
  useBackButton(true, onClose);
  const close = () => history.back(); // dispara popstate → onClose

  const orderRes = useResource(() => service.getOrder(orderId), [service, orderId]);
  const materialsRes = useResource(() => service.listOrderMaterials(orderId), [service, orderId]);
  const [order, setOrder] = useState<WorkOrder | null>(null);
  useEffect(() => {
    if (orderRes.data) setOrder(orderRes.data);
  }, [orderRes.data]);

  // Formulario de trabajo realizado
  const [notes, setNotes] = useState('');
  const [hours, setHours] = useState('');
  const [formReady, setFormReady] = useState(false);
  useEffect(() => {
    if (order && !formReady) {
      setNotes(order.work_notes ?? '');
      setHours(order.hours_worked?.toString().replace('.', ',') ?? '');
      setFormReady(true);
    }
  }, [order, formReady]);

  const photoPaths = order?.photo_urls ?? [];
  const photosRes = useResource(() => service.getPhotoUrls(photoPaths), [service, photoPaths.join('|')]);

  const [saving, setSaving] = useState<null | 'notes' | WorkOrderStatus>(null);
  const [uploading, setUploading] = useState(false);
  const [confirmDone, setConfirmDone] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [viewer, setViewer] = useState<string | null>(null);

  if (!order) {
    return (
      <Overlay title="Parte" onBack={close}>
        {orderRes.loading ? <LoadingBlock /> : <ErrorBlock message={orderRes.error ?? 'Error'} onRetry={orderRes.reload} />}
      </Overlay>
    );
  }

  const hoursValue = hours.trim() === '' ? null : Number(hours.replace(',', '.'));
  const hoursInvalid = hoursValue !== null && (!Number.isFinite(hoursValue) || hoursValue < 0 || hoursValue > 999);
  const dirty = notes !== (order.work_notes ?? '') || hoursValue !== order.hours_worked;

  async function save(status?: WorkOrderStatus) {
    if (hoursInvalid) return toast('Revisa las horas: debe ser un número, p. ej. 7,5', 'error');
    setSaving(status ?? 'notes');
    try {
      const updated = await service.updateOrder(order!.id, {
        work_notes: notes.trim() || null,
        hours_worked: hoursValue,
        ...(status ? { status } : {}),
      });
      setOrder(updated);
      setNotes(updated.work_notes ?? '');
      if (status === 'completed') {
        toast('Parte terminado y enviado a la oficina');
        setConfirmDone(false);
        close();
      } else {
        toast(status ? 'Estado actualizado' : 'Cambios guardados');
      }
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setSaving(null);
    }
  }

  async function onPhoto(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const blob = await compressImage(file);
      setOrder(await service.uploadOrderPhoto(order!, blob));
      toast('Foto añadida');
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setUploading(false);
    }
  }

  const mapsUrl = order.address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.address)}`
    : null;

  return (
    <Overlay title={order.title} onBack={close} pill={<OrderStatusPill status={order.status} />}>
      <div className="space-y-4">
        {/* Datos del encargo */}
        <Card>
          <p className="flex items-center gap-2 text-lg font-semibold">
            <UserRound className="size-5 shrink-0 text-slate-500" aria-hidden /> {order.client_name}
          </p>
          {order.scheduled_date && (
            <p className="mt-2 flex items-center gap-2 text-base text-slate-700">
              <CalendarDays className="size-5 shrink-0 text-slate-500" aria-hidden />
              {relativeDay(order.scheduled_date)}
            </p>
          )}
          {order.address && mapsUrl && (
            <a
              href={mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-3 flex min-h-14 items-center gap-3 rounded-xl bg-slate-50 px-3 py-2 text-base text-slate-800 active:bg-slate-100"
            >
              <Navigation className="size-6 shrink-0 text-brand-ink" aria-hidden />
              <span className="flex-1">{order.address}</span>
              <span className="shrink-0 text-sm font-semibold text-brand-ink">Cómo llegar</span>
            </a>
          )}
          {order.description && (
            <div className="mt-4 border-t border-slate-100 pt-3">
              <p className="mb-1 text-sm font-bold tracking-wide text-slate-500 uppercase">Encargo</p>
              <p className="text-base whitespace-pre-line text-slate-800">{order.description}</p>
            </div>
          )}
        </Card>

        {/* Estado */}
        <Card>
          <SectionTitle>Estado</SectionTitle>
          <div className="grid grid-cols-3 gap-2">
            <StatusButton
              active={order.status === 'pending'}
              busy={saving === 'pending'}
              onClick={() => order.status !== 'pending' && void save('pending')}
              label="Pendiente"
            />
            <StatusButton
              active={order.status === 'in_progress'}
              busy={saving === 'in_progress'}
              onClick={() => order.status !== 'in_progress' && void save('in_progress')}
              label="En curso"
              icon={<Play className="size-5" aria-hidden />}
            />
            <StatusButton
              active={false}
              busy={false}
              onClick={() => setConfirmDone(true)}
              label="Terminado"
              icon={<CircleCheck className="size-5" aria-hidden />}
              tone="success"
            />
          </div>
        </Card>

        {/* Trabajo realizado */}
        <Card>
          <SectionTitle>Trabajo realizado</SectionTitle>
          <label htmlFor="work-notes" className="sr-only">Notas del trabajo realizado</label>
          <textarea
            id="work-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={4}
            maxLength={4000}
            placeholder="¿Qué has hecho hoy? Incidencias, material pendiente…"
            className="w-full rounded-xl border border-slate-300 p-3 text-lg leading-snug placeholder:text-slate-400"
          />
          <div className="mt-3 flex items-center gap-3">
            <label htmlFor="hours" className="flex-1 text-base font-semibold text-slate-700">Horas dedicadas</label>
            <Stepper
              onMinus={() => setHours(fmtHours(Math.max(0, (hoursValue ?? 0) - 0.5)))}
              onPlus={() => setHours(fmtHours((hoursValue ?? 0) + 0.5))}
            >
              <input
                id="hours"
                inputMode="decimal"
                value={hours}
                onChange={(e) => setHours(e.target.value.replace(/[^\d.,]/g, ''))}
                placeholder="0"
                aria-invalid={hoursInvalid}
                className={`tabular h-14 w-20 rounded-xl border text-center text-2xl font-bold ${hoursInvalid ? 'border-red-500' : 'border-slate-300'}`}
              />
            </Stepper>
          </div>
          <button
            onClick={() => void save()}
            disabled={!dirty || saving !== null}
            className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand text-lg font-bold text-brand-fg active:opacity-90 disabled:bg-slate-200 disabled:text-slate-500"
          >
            {saving === 'notes' ? <Spinner /> : <Save className="size-5" aria-hidden />}
            {dirty ? 'Guardar cambios' : 'Guardado'}
          </button>
        </Card>

        {/* Fotos */}
        <Card>
          <SectionTitle>Fotos ({order.photo_urls.length})</SectionTitle>
          <div className="grid grid-cols-3 gap-2">
            {order.photo_urls.map((p, i) => {
              const url = photosRes.data?.[p];
              return (
                <button
                  key={p}
                  onClick={() => url && setViewer(url)}
                  className="aspect-square overflow-hidden rounded-xl bg-slate-200"
                  aria-label={`Ver foto ${i + 1}`}
                >
                  {url ? <img src={url} alt="" className="size-full object-cover" loading="lazy" /> : <Spinner className="m-auto size-5 text-slate-400" />}
                </button>
              );
            })}
            <label
              className={`flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-brand bg-brand-soft text-brand-ink active:opacity-80 ${uploading ? 'pointer-events-none opacity-60' : ''}`}
            >
              {uploading ? <Spinner className="size-8" /> : <Camera className="size-8" aria-hidden />}
              <span className="text-sm font-bold">{uploading ? 'Subiendo…' : 'Hacer foto'}</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                disabled={uploading}
                onChange={(e) => {
                  void onPhoto(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        </Card>

        {/* Materiales */}
        <Card>
          <SectionTitle>Material usado</SectionTitle>
          {materialsRes.data && materialsRes.data.length > 0 ? (
            <ul className="mb-3 divide-y divide-slate-100">
              {materialsRes.data.map((m) => (
                <li key={m.id} className="flex items-center gap-3 py-3">
                  <Package className="size-5 shrink-0 text-slate-400" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block leading-snug font-medium">{m.item_name}</span>
                    <span className="text-sm text-slate-500">
                      {formatShortDay(new Date(m.created_at))} · {formatTime(m.created_at)}
                    </span>
                  </span>
                  <span className="tabular shrink-0 text-lg font-bold">
                    {formatQty(m.quantity_used)} <span className="text-base font-medium text-slate-500">{m.unit}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : materialsRes.loading ? (
            <LoadingBlock />
          ) : (
            <p className="mb-3 text-base text-slate-500">Todavía no has apuntado material en este parte.</p>
          )}
          <button
            onClick={() => setAddOpen(true)}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 text-lg font-bold text-white active:bg-slate-800"
          >
            <Plus className="size-6" aria-hidden /> Añadir material
          </button>
        </Card>
      </div>

      <AddMaterialSheet
        open={addOpen}
        orderId={order.id}
        onClose={() => setAddOpen(false)}
        onAdded={() => {
          setAddOpen(false);
          void materialsRes.reload();
        }}
      />

      <ConfirmSheet
        open={confirmDone}
        title="¿Dar el parte por terminado?"
        message={
          <>
            Se enviará a la oficina con tus notas, horas, fotos y material. <strong>Después ya no podrás modificarlo.</strong>
          </>
        }
        confirmLabel="Sí, terminar parte"
        busy={saving === 'completed'}
        onConfirm={() => void save('completed')}
        onCancel={() => setConfirmDone(false)}
      />

      <Sheet open={!!viewer} onClose={() => setViewer(null)} title="Foto">
        {viewer && <img src={viewer} alt="Foto del trabajo" className="w-full rounded-xl" />}
      </Sheet>
    </Overlay>
  );
}

const fmtHours = (n: number) => (Math.round(n * 10) / 10).toString().replace('.', ',');

function Overlay({
  title, onBack, pill, children,
}: { title: string; onBack: () => void; pill?: ReactNode; children: ReactNode }) {
  return (
    <div className="animate-fade-in fixed inset-0 z-50 overflow-y-auto bg-slate-100" role="dialog" aria-modal="true" aria-label={title}>
      <div className="sticky top-0 z-10 bg-white pt-safe shadow-sm">
        <div className="mx-auto flex h-16 max-w-lg items-center gap-2 px-2">
          <button onClick={onBack} aria-label="Volver" className="grid size-12 shrink-0 place-items-center rounded-full active:bg-slate-100">
            <ChevronLeft className="size-7" />
          </button>
          <h1 className="min-w-0 flex-1 truncate text-lg font-bold">{title}</h1>
          <div className="pr-2">{pill}</div>
        </div>
      </div>
      <div className="mx-auto max-w-lg px-4 pt-4 pb-[calc(2rem+env(safe-area-inset-bottom))]">{children}</div>
    </div>
  );
}

function StatusButton({
  active, busy, onClick, label, icon, tone = 'brand',
}: {
  active: boolean; busy: boolean; onClick: () => void; label: string; icon?: ReactNode; tone?: 'brand' | 'success';
}) {
  const base = tone === 'success' ? 'bg-emerald-700 text-white active:bg-emerald-800' : '';
  const cls = active
    ? 'bg-brand text-brand-fg ring-2 ring-brand'
    : base || 'bg-slate-100 text-slate-800 active:bg-slate-200';
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`flex h-16 flex-col items-center justify-center gap-0.5 rounded-2xl text-base font-bold ${cls}`}
    >
      {busy ? <Spinner className="size-5" /> : icon}
      {label}
    </button>
  );
}
