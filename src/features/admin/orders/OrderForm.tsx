import { useEffect, useState } from 'react';
import { useApp } from '../../../context/AppContext';
import { useToast } from '../../../components/Toast';
import { errorMessage } from '../../../lib/errors';
import { toLocalYMD } from '../../../lib/time';
import type { WorkOrder, WorkOrderInput } from '../../../lib/types';
import { useAdmin } from '../AdminContext';
import { Button, Dialog, Field, inputCls } from '../ui';

const EMPTY: WorkOrderInput = {
  title: '', client_name: '', address: null, assigned_to: null, scheduled_date: null, description: null,
};

/** Alta y edición de partes (cabecera: lo que solo el gerente puede cambiar). */
export function OrderFormDialog({
  open, order, onClose, onSaved,
}: { open: boolean; order: WorkOrder | null; onClose: () => void; onSaved: (o: WorkOrder) => void }) {
  const { service } = useApp();
  const { activeEmployees } = useAdmin();
  const toast = useToast();
  const [form, setForm] = useState<WorkOrderInput>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTouched(false);
    setForm(
      order
        ? {
            title: order.title, client_name: order.client_name, address: order.address,
            assigned_to: order.assigned_to, scheduled_date: order.scheduled_date, description: order.description,
          }
        : { ...EMPTY, scheduled_date: toLocalYMD(new Date()) },
    );
  }, [open, order]);

  const set = <K extends keyof WorkOrderInput>(k: K, v: WorkOrderInput[K]) => setForm((f) => ({ ...f, [k]: v }));
  const errors = {
    title: form.title.trim().length < 2 ? 'Indica qué hay que hacer' : null,
    client_name: form.client_name.trim().length < 2 ? 'Indica el cliente' : null,
  };
  const valid = !errors.title && !errors.client_name;

  async function submit() {
    setTouched(true);
    if (!valid) return;
    setSaving(true);
    const clean: WorkOrderInput = {
      title: form.title.trim(),
      client_name: form.client_name.trim(),
      address: form.address?.trim() || null,
      assigned_to: form.assigned_to || null,
      scheduled_date: form.scheduled_date || null,
      description: form.description?.trim() || null,
    };
    try {
      const saved = order ? await service.updateOrderAdmin(order.id, clean) : await service.createOrder(clean);
      toast(order ? 'Parte actualizado' : 'Parte creado');
      onSaved(saved);
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setSaving(false);
    }
  }

  const employees = activeEmployees.filter((m) => m.role === 'employee' || m.id === form.assigned_to);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={order ? 'Editar parte' : 'Nuevo parte de trabajo'}
      size="lg"
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="primary" loading={saving} onClick={() => void submit()}>
            {order ? 'Guardar cambios' : 'Crear parte'}
          </Button>
        </>
      }
    >
      <form
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <Field label="Trabajo a realizar *" error={touched ? errors.title : null} className="sm:col-span-2">
          <input className={inputCls} value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Ej.: Reforma de cocina" autoFocus />
        </Field>
        <Field label="Cliente *" error={touched ? errors.client_name : null}>
          <input className={inputCls} value={form.client_name} onChange={(e) => set('client_name', e.target.value)} />
        </Field>
        <Field label="Dirección de la obra">
          <input className={inputCls} value={form.address ?? ''} onChange={(e) => set('address', e.target.value)} placeholder="Calle, número, población" />
        </Field>
        <Field label="Asignar a">
          <select className={inputCls} value={form.assigned_to ?? ''} onChange={(e) => set('assigned_to', e.target.value || null)}>
            <option value="">Sin asignar</option>
            {employees.map((m) => (
              <option key={m.id} value={m.id}>{m.full_name}</option>
            ))}
          </select>
        </Field>
        <Field label="Fecha prevista">
          <input type="date" className={inputCls} value={form.scheduled_date ?? ''} onChange={(e) => set('scheduled_date', e.target.value || null)} />
        </Field>
        <Field label="Instrucciones para el operario" className="sm:col-span-2">
          <textarea
            rows={4}
            className={`${inputCls} h-auto py-2`}
            value={form.description ?? ''}
            onChange={(e) => set('description', e.target.value)}
            placeholder="Qué hay que hacer, material a llevar, horario del cliente…"
          />
        </Field>
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}
