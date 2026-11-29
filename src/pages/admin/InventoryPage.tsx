import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Boxes, Copy, Euro, FileSpreadsheet, FileText, MessageCircle, PackagePlus, Pencil, Plus, Search, ShoppingCart, Trash,
  TriangleExclamationPoint, Truck,
} from 'lucide-react';
import { useApp, useSession } from '../../context/AppContext';
import { useToast } from '../../components/common/Toast';
import { ErrorBlock, LoadingBlock } from '../../components/common/ui';
import { errorMessage } from '../../lib/errors';
import { useResource } from '../../lib/hooks';
import { matches } from '../../lib/search';
import { formatMoney, formatQty } from '../../lib/time';
import type { InventoryInput, InventoryItem } from '../../types/database';
import { isLowStock } from '../../lib/stock';
import { Badge, Button, ConfirmDialog, Dialog, Empty, Field, KpiCard, PageHeader, Panel, inputBase, inputCls, td, th } from '../../components/admin/ui';
import {
  NO_SUPPLIER, exportReorderCsv, exportReorderPdf, groupBySupplier, lineCost, suggestedQty, supplierMessage, type ReorderLine,
} from '../../services/export/reorderList';

export function InventoryPage() {
  const { service } = useApp();
  const toast = useToast();
  const { data, error, loading, reload } = useResource(() => service.listInventory(), [service]);

  const [query, setQuery] = useState('');
  const [onlyLow, setOnlyLow] = useState(false);
  const [supplier, setSupplier] = useState('');
  const [editing, setEditing] = useState<InventoryItem | 'new' | null>(null);
  const [restocking, setRestocking] = useState<InventoryItem | null>(null);
  const [deleting, setDeleting] = useState<InventoryItem | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [reorderOpen, setReorderOpen] = useState(false);

  const all = data ?? [];
  const suppliers = useMemo(() => [...new Set(all.map((i) => i.supplier).filter(Boolean) as string[])].sort(), [all]);
  const low = all.filter(isLowStock);
  const stockValue = all.reduce((a, i) => a + Math.max(0, i.quantity) * (i.unit_cost ?? 0), 0);
  const items = all.filter(
    (i) => (!onlyLow || isLowStock(i)) && (!supplier || i.supplier === supplier) && matches(query, i.name, i.sku, i.supplier),
  );

  async function remove() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await service.deleteItem(deleting.id);
      toast('Producto eliminado');
      setDeleting(null);
      void reload();
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Inventario y proveedores"
        description="Material del almacén. El consumo de los operarios se descuenta automáticamente."
        actions={
          <>
            <Button icon={<Plus className="size-4" />} onClick={() => setEditing('new')}>Nuevo producto</Button>
            <Button variant="primary" icon={<ShoppingCart className="size-4" />} onClick={() => setReorderOpen(true)} disabled={!low.length}>
              Generar lista de reposición
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Artículos" value={all.length} icon={<Boxes className="size-5" />} tone="slate" />
        <KpiCard
          label="Bajo mínimo"
          value={low.length}
          sub={low.length ? 'Requieren reposición' : 'Todo en orden'}
          icon={<TriangleExclamationPoint className="size-5" />}
          tone={low.length ? 'red' : 'green'}
          onClick={() => setOnlyLow(true)}
        />
        <KpiCard label="Valor del stock" value={formatMoney(stockValue)} sub="A coste de compra" icon={<Euro className="size-5" />} />
        <KpiCard label="Proveedores" value={suppliers.length} icon={<Truck className="size-5" />} tone="slate" />
      </div>

      <Panel className="mt-6" bodyClass="overflow-x-auto" title={
        <div className="flex w-full flex-wrap items-center gap-2">
          <div className="relative min-w-56 flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
            <input className={`${inputCls} pl-9`} placeholder="Buscar producto, código o proveedor" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Buscar en inventario" />
          </div>
          <select className={`${inputBase} w-auto`} value={supplier} onChange={(e) => setSupplier(e.target.value)} aria-label="Filtrar por proveedor">
            <option value="">Todos los proveedores</option>
            {suppliers.map((s) => <option key={s}>{s}</option>)}
          </select>
          <div className="inline-flex rounded-lg bg-slate-100 p-1">
            <button onClick={() => setOnlyLow(false)} aria-pressed={!onlyLow} className={`h-8 rounded-md px-3 text-sm font-medium ${!onlyLow ? 'bg-white shadow-sm' : 'text-slate-600'}`}>Todos</button>
            <button onClick={() => setOnlyLow(true)} aria-pressed={onlyLow} className={`h-8 rounded-md px-3 text-sm font-medium ${onlyLow ? 'bg-white text-red-700 shadow-sm' : 'text-slate-600'}`}>Bajo mínimo ({low.length})</button>
          </div>
        </div>
      }>
        {!data ? (
          loading ? <LoadingBlock /> : <div className="p-4"><ErrorBlock message={error ?? 'Error'} onRetry={reload} /></div>
        ) : items.length === 0 ? (
          <Empty
            icon={<Boxes className="size-10" />}
            title={all.length ? 'Ningún producto coincide' : 'El inventario está vacío'}
            action={!all.length && <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => setEditing('new')}>Añadir el primer producto</Button>}
          />
        ) : (
          <table className="w-full min-w-[860px]">
            <thead className="border-b border-slate-100 bg-slate-50">
              <tr>
                <th className={th}>Producto</th>
                <th className={th}>Proveedor</th>
                <th className={`${th} text-right`}>Stock</th>
                <th className={`${th} text-right`}>Mínimo</th>
                <th className={`${th} text-right`}>Coste ud.</th>
                <th className={`${th} text-right`}>Valor</th>
                <th className={`${th} text-right`}><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((i) => {
                const isLow = isLowStock(i);
                return (
                  <tr key={i.id} className={isLow ? 'bg-red-50/70' : 'hover:bg-slate-50'}>
                    <td className={`${td} ${isLow ? 'border-l-4 border-l-red-500' : 'border-l-4 border-l-transparent'}`}>
                      <p className="font-medium text-slate-900">{i.name}</p>
                      {i.sku && <p className="font-mono text-xs text-slate-500">{i.sku}</p>}
                    </td>
                    <td className={td}>{i.supplier ?? <span className="text-slate-400">—</span>}</td>
                    <td className={`${td} tabular text-right whitespace-nowrap`}>
                      <span className={`font-semibold ${isLow ? 'text-red-700' : 'text-slate-900'}`}>{formatQty(i.quantity)}</span> {i.unit}
                      {isLow && <span className="ml-2"><Badge tone="red"><TriangleExclamationPoint className="size-3" /> Bajo</Badge></span>}
                    </td>
                    <td className={`${td} tabular text-right`}>{formatQty(i.min_stock_alert)}</td>
                    <td className={`${td} tabular text-right`}>{i.unit_cost != null ? formatMoney(i.unit_cost) : '—'}</td>
                    <td className={`${td} tabular text-right`}>{i.unit_cost != null ? formatMoney(Math.max(0, i.quantity) * i.unit_cost) : '—'}</td>
                    <td className={`${td} text-right whitespace-nowrap`}>
                      <Button size="sm" variant="ghost" icon={<PackagePlus className="size-4" />} onClick={() => setRestocking(i)} title="Registrar entrada de mercancía">Entrada</Button>
                      <IconBtn label={`Editar ${i.name}`} onClick={() => setEditing(i)}><Pencil className="size-4" /></IconBtn>
                      <IconBtn label={`Eliminar ${i.name}`} onClick={() => setDeleting(i)} danger><Trash className="size-4" /></IconBtn>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Panel>

      <ItemFormDialog
        item={editing}
        suppliers={suppliers}
        onClose={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          void reload();
        }}
      />
      <RestockDialog item={restocking} onClose={() => setRestocking(null)} onDone={() => { setRestocking(null); void reload(); }} />
      <ConfirmDialog
        open={!!deleting}
        title="¿Eliminar producto?"
        message={<>Se eliminará <strong>{deleting?.name}</strong>. Si ya tiene consumos registrados no se podrá borrar (para no perder el histórico).</>}
        confirmLabel="Eliminar"
        busy={deleteBusy}
        onConfirm={() => void remove()}
        onClose={() => setDeleting(null)}
      />
      <ReorderDialog open={reorderOpen} items={low} onClose={() => setReorderOpen(false)} />
    </>
  );
}

function IconBtn({ label, onClick, danger, children }: { label: string; onClick: () => void; danger?: boolean; children: ReactNode }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} className={`ml-1 inline-grid size-9 place-items-center rounded-lg text-slate-500 ${danger ? 'hover:bg-red-50 hover:text-red-600' : 'hover:bg-slate-100 hover:text-slate-800'}`}>
      {children}
    </button>
  );
}

// --- Alta / edición ---------------------------------------------------------------------

const UNITS = ['ud', 'm', 'm²', 'm³', 'kg', 'l', 'saco', 'caja', 'rollo'];

function ItemFormDialog({
  item, suppliers, onClose, onSaved,
}: { item: InventoryItem | 'new' | null; suppliers: string[]; onClose: () => void; onSaved: () => void }) {
  const { service } = useApp();
  const toast = useToast();
  const isNew = item === 'new';
  const [f, setF] = useState({ name: '', sku: '', unit: 'ud', quantity: '0', min: '0', supplier: '', cost: '' });
  const [saving, setSaving] = useState(false);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!item) return;
    setTouched(false);
    const n = (v: number | null) => (v == null ? '' : String(v).replace('.', ','));
    setF(
      item === 'new'
        ? { name: '', sku: '', unit: 'ud', quantity: '0', min: '0', supplier: '', cost: '' }
        : { name: item.name, sku: item.sku ?? '', unit: item.unit, quantity: n(item.quantity), min: n(item.min_stock_alert), supplier: item.supplier ?? '', cost: n(item.unit_cost) },
    );
  }, [item]);

  const num = (s: string) => (s.trim() === '' ? null : Number(s.replace(',', '.')));
  const errors = {
    name: f.name.trim().length < 2 ? 'Nombre obligatorio' : null,
    quantity: !Number.isFinite(num(f.quantity) ?? NaN) ? 'Número no válido' : null,
    min: !Number.isFinite(num(f.min) ?? NaN) || (num(f.min) ?? 0) < 0 ? 'Número ≥ 0' : null,
    cost: f.cost && (!Number.isFinite(num(f.cost) ?? NaN) || (num(f.cost) ?? 0) < 0) ? 'Precio no válido' : null,
  };
  const valid = !Object.values(errors).some(Boolean);

  async function submit() {
    setTouched(true);
    if (!valid || !item) return;
    setSaving(true);
    const input: InventoryInput = {
      name: f.name.trim(),
      sku: f.sku.trim().toUpperCase() || null,
      unit: f.unit.trim() || 'ud',
      quantity: num(f.quantity) ?? 0,
      min_stock_alert: num(f.min) ?? 0,
      supplier: f.supplier.trim() || null,
      unit_cost: num(f.cost),
    };
    try {
      if (item === 'new') await service.createItem(input);
      else await service.updateItem(item.id, input);
      toast(item === 'new' ? 'Producto creado' : 'Producto actualizado');
      onSaved();
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setSaving(false);
    }
  }

  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));

  return (
    <Dialog
      open={!!item}
      onClose={onClose}
      title={isNew ? 'Nuevo producto' : 'Editar producto'}
      size="lg"
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="primary" loading={saving} onClick={() => void submit()}>{isNew ? 'Crear producto' : 'Guardar'}</Button>
        </>
      }
    >
      <form className="grid gap-4 sm:grid-cols-6" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <Field label="Nombre *" error={touched ? errors.name : null} className="sm:col-span-4">
          <input className={inputCls} value={f.name} onChange={set('name')} autoFocus placeholder="Ej.: Cemento cola C2TE gris (saco 25 kg)" />
        </Field>
        <Field label="Código (SKU)" className="sm:col-span-2">
          <input className={`${inputCls} font-mono uppercase`} value={f.sku} onChange={set('sku')} />
        </Field>
        <Field label={isNew ? 'Stock inicial' : 'Stock actual'} error={touched ? errors.quantity : null} hint={isNew ? undefined : 'Corrección manual'} className="sm:col-span-2">
          <input className={inputCls} inputMode="decimal" value={f.quantity} onChange={set('quantity')} />
        </Field>
        <Field label="Stock mínimo (alerta)" error={touched ? errors.min : null} className="sm:col-span-2">
          <input className={inputCls} inputMode="decimal" value={f.min} onChange={set('min')} />
        </Field>
        <Field label="Unidad" className="sm:col-span-2">
          <input className={inputCls} list="units" value={f.unit} onChange={set('unit')} />
          <datalist id="units">{UNITS.map((u) => <option key={u} value={u} />)}</datalist>
        </Field>
        <Field label="Proveedor" className="sm:col-span-4">
          <input className={inputCls} list="suppliers" value={f.supplier} onChange={set('supplier')} placeholder="Escribe o elige uno existente" />
          <datalist id="suppliers">{suppliers.map((s) => <option key={s} value={s} />)}</datalist>
        </Field>
        <Field label="Coste unitario (€)" error={touched ? errors.cost : null} className="sm:col-span-2">
          <input className={inputCls} inputMode="decimal" value={f.cost} onChange={set('cost')} placeholder="0,00" />
        </Field>
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}

// --- Entrada de mercancía --------------------------------------------------------------------

function RestockDialog({ item, onClose, onDone }: { item: InventoryItem | null; onClose: () => void; onDone: () => void }) {
  const { service } = useApp();
  const toast = useToast();
  const [qty, setQty] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (item) {
      setQty(String(suggestedQty(item)));
      setNotes(item.supplier ? `Albarán ${item.supplier}` : '');
    }
  }, [item]);

  const value = Number(qty.replace(',', '.'));
  const valid = Number.isFinite(value) && value > 0;

  async function submit() {
    if (!item || !valid) return;
    setBusy(true);
    try {
      await service.restockItem(item.id, value, notes.trim() || null);
      toast(`Entrada registrada: +${formatQty(value)} ${item.unit}`);
      onDone();
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={!!item}
      onClose={onClose}
      title="Registrar entrada de mercancía"
      description={item?.name}
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="primary" loading={busy} disabled={!valid} onClick={() => void submit()}>Añadir al stock</Button>
        </>
      }
    >
      {item && (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <p className="text-sm text-slate-600">
            Stock actual: <strong>{formatQty(item.quantity)} {item.unit}</strong> · mínimo {formatQty(item.min_stock_alert)}
            {valid && <> → quedará en <strong>{formatQty(item.quantity + value)} {item.unit}</strong></>}
          </p>
          <Field label={`Cantidad recibida (${item.unit})`}>
            <input className={inputCls} inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} autoFocus />
          </Field>
          <Field label="Nota (opcional)" hint="Queda registrada en el histórico de movimientos.">
            <input className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
          <button type="submit" hidden />
        </form>
      )}
    </Dialog>
  );
}

// --- Lista de reposición -----------------------------------------------------------------------

function ReorderDialog({ open, items, onClose }: { open: boolean; items: InventoryItem[]; onClose: () => void }) {
  const { company } = useSession();
  const toast = useToast();
  const [qtys, setQtys] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<'pdf' | null>(null);

  useEffect(() => {
    if (open) setQtys(Object.fromEntries(items.map((i) => [i.id, String(suggestedQty(i))])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const lines: ReorderLine[] = items
    .map((item) => ({ item, qty: Number((qtys[item.id] ?? '').replace(',', '.')) }))
    .filter((l) => Number.isFinite(l.qty) && l.qty > 0);
  const groups = groupBySupplier(lines);
  const total = lines.reduce((a, l) => a + lineCost(l), 0);

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast('Pedido copiado al portapapeles');
    } catch {
      toast('No se pudo copiar. Selecciona el texto manualmente.', 'error');
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Lista de reposición"
      description="Cantidades propuestas para volver al doble del mínimo. Puedes ajustarlas antes de exportar."
      size="xl"
      footer={
        <>
          <span className="mr-auto self-center text-sm text-slate-600">
            {lines.length} artículos · coste estimado <strong className="text-slate-900">{formatMoney(total)}</strong>
          </span>
          <Button
            icon={<FileSpreadsheet className="size-4" />}
            disabled={!lines.length}
            onClick={async () => {
              try {
                await exportReorderCsv(company, lines);
              } catch (e) {
                toast(errorMessage(e), 'error');
              }
            }}
          >
            CSV
          </Button>
          <Button
            variant="primary"
            icon={<FileText className="size-4" />}
            loading={busy === 'pdf'}
            disabled={!lines.length}
            onClick={async () => {
              setBusy('pdf');
              try {
                await exportReorderPdf(company, lines);
              } catch (e) {
                toast(errorMessage(e), 'error');
              } finally {
                setBusy(null);
              }
            }}
          >
            Descargar PDF
          </Button>
        </>
      }
    >
      {items.length === 0 ? (
        <Empty icon={<ShoppingCart className="size-10" />} title="Nada que reponer" text="Ningún artículo está por debajo del mínimo." />
      ) : (
        <div className="space-y-6">
          {groupBySupplier(items.map((item) => ({ item, qty: 0 }))).map(([sup, ls]) => {
            const group = groups.find(([g]) => g === sup)?.[1] ?? [];
            const msg = supplierMessage(company, sup, group);
            return (
              <section key={sup}>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <h3 className="flex items-center gap-2 font-semibold"><Truck className="size-4 text-slate-400" /> {sup}</h3>
                  <span className="ml-auto flex gap-1">
                    <Button size="sm" variant="ghost" icon={<Copy className="size-4" />} disabled={!group.length} onClick={() => void copy(msg)}>Copiar pedido</Button>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(msg)}`}
                      target="_blank"
                      rel="noreferrer"
                      aria-disabled={!group.length}
                      className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 ${group.length ? '' : 'pointer-events-none opacity-50'}`}
                    >
                      <MessageCircle className="size-4" /> WhatsApp
                    </a>
                  </span>
                </div>
                <div className="overflow-x-auto rounded-lg ring-1 ring-slate-200">
                  <table className="w-full min-w-[560px]">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className={th}>Artículo</th>
                        <th className={`${th} text-right`}>Stock / mín.</th>
                        <th className={`${th} text-right`}>A pedir</th>
                        <th className={`${th} text-right`}>Coste est.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {ls.map(({ item }) => {
                        const q = Number((qtys[item.id] ?? '').replace(',', '.'));
                        return (
                          <tr key={item.id}>
                            <td className={td}>
                              {item.name}
                              {item.sku && <span className="block font-mono text-xs text-slate-400">{item.sku}</span>}
                            </td>
                            <td className={`${td} tabular text-right whitespace-nowrap text-red-700`}>
                              {formatQty(item.quantity)} / {formatQty(item.min_stock_alert)} {item.unit}
                            </td>
                            <td className={`${td} text-right`}>
                              <input
                                className={`${inputBase} tabular ml-auto w-24 text-right`}
                                inputMode="decimal"
                                aria-label={`Cantidad a pedir de ${item.name}`}
                                value={qtys[item.id] ?? ''}
                                onChange={(e) => setQtys((x) => ({ ...x, [item.id]: e.target.value }))}
                              />
                            </td>
                            <td className={`${td} tabular text-right`}>
                              {item.unit_cost != null && Number.isFinite(q) ? formatMoney(item.unit_cost * q) : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {sup === NO_SUPPLIER && <p className="mt-1 text-xs text-slate-500">Asigna un proveedor a estos artículos para agruparlos en su pedido.</p>}
              </section>
            );
          })}
        </div>
      )}
    </Dialog>
  );
}
