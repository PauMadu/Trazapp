import { downloadCsv } from '../../../lib/export/csv';
import { slug } from '../../../lib/export/download';
import { addFooters, hexToRgb, lastTableY, loadPdf } from '../../../lib/export/pdf';
import { formatDate, formatMoney, formatQty } from '../../../lib/time';
import type { Company, InventoryItem } from '../../../lib/types';

export interface ReorderLine {
  item: InventoryItem;
  qty: number; // cantidad a pedir
}

export const NO_SUPPLIER = 'Sin proveedor asignado';

/** Propuesta: reponer hasta el doble del mínimo (mínimo 1 unidad). */
export const suggestedQty = (i: InventoryItem) =>
  Math.max(1, Math.ceil(Math.max(i.min_stock_alert * 2, i.min_stock_alert + 1) - i.quantity));

export function groupBySupplier(lines: ReorderLine[]) {
  const groups = new Map<string, ReorderLine[]>();
  for (const l of lines) {
    const k = l.item.supplier?.trim() || NO_SUPPLIER;
    groups.set(k, [...(groups.get(k) ?? []), l]);
  }
  return [...groups.entries()].sort(([a], [b]) => (a === NO_SUPPLIER ? 1 : b === NO_SUPPLIER ? -1 : a.localeCompare(b, 'es')));
}

export const lineCost = (l: ReorderLine) => (l.item.unit_cost ?? 0) * l.qty;

/** Texto listo para pegar en WhatsApp o en un email al proveedor. */
export function supplierMessage(company: Company, supplier: string, lines: ReorderLine[]) {
  const items = lines
    .map((l) => `• ${formatQty(l.qty)} ${l.item.unit} — ${l.item.name}${l.item.sku ? ` (ref. ${l.item.sku})` : ''}`)
    .join('\n');
  return `Hola${supplier === NO_SUPPLIER ? '' : `, ${supplier}`}. Somos ${company.name.replace(/\.+$/, '')}. Queremos hacer el siguiente pedido:\n\n${items}\n\n¿Nos confirmáis disponibilidad y plazo de entrega? Gracias.`;
}

export function exportReorderCsv(company: Company, lines: ReorderLine[]) {
  downloadCsv(
    `lista-reposicion_${slug(company.name)}_${new Date().toISOString().slice(0, 10)}.csv`,
    ['Proveedor', 'Referencia', 'Artículo', 'Stock actual', 'Mínimo', 'Cantidad a pedir', 'Unidad', 'Coste unitario', 'Coste estimado'],
    groupBySupplier(lines).flatMap(([sup, ls]) =>
      ls.map((l) => [
        sup, l.item.sku ?? '', l.item.name, l.item.quantity, l.item.min_stock_alert, l.qty, l.item.unit,
        l.item.unit_cost ?? '', l.item.unit_cost != null ? Math.round(lineCost(l) * 100) / 100 : '',
      ]),
    ),
  );
}

export async function exportReorderPdf(company: Company, lines: ReorderLine[]) {
  const { jsPDF, autoTable } = await loadPdf();
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const brand = hexToRgb(company.primary_color);
  doc.setFillColor(...brand);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 4, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('Lista de reposición', 14, 16);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(90);
  doc.text(`${company.name} · ${formatDate(new Date())}`, 14, 22);

  let y = 30;
  for (const [supplier, ls] of groupBySupplier(lines)) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(20);
    doc.text(supplier, 14, y);
    autoTable(doc, {
      startY: y + 2,
      head: [['Ref.', 'Artículo', 'Stock', 'Mínimo', 'Pedir', 'Coste est.']],
      body: ls.map((l) => [
        l.item.sku ?? '—', l.item.name, `${formatQty(l.item.quantity)} ${l.item.unit}`, formatQty(l.item.min_stock_alert),
        `${formatQty(l.qty)} ${l.item.unit}`, l.item.unit_cost != null ? formatMoney(lineCost(l)) : '—',
      ]),
      foot: [['', '', '', '', 'Total', formatMoney(ls.reduce((a, l) => a + lineCost(l), 0))]],
      theme: 'grid',
      headStyles: { fillColor: brand, textColor: 255 },
      footStyles: { fillColor: [241, 245, 249], textColor: 20, fontStyle: 'bold' },
      styles: { fontSize: 9 },
      columnStyles: { 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right', fontStyle: 'bold' }, 5: { halign: 'right' } },
    });
    y = lastTableY(doc) + 12;
  }
  addFooters(doc, `${company.name} · Lista de reposición`);
  doc.save(`lista-reposicion_${slug(company.name)}_${new Date().toISOString().slice(0, 10)}.pdf`);
}
