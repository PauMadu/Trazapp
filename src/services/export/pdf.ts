// jsPDF + autotable pesan ~150 KB: se cargan solo al exportar.
import type { jsPDF as JsPDF } from 'jspdf';
import { buildPalette } from '../../lib/brand';
import { downloadBlob } from './download';

export async function loadPdf() {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  return { jsPDF, autoTable };
}

export const lastTableY = (doc: JsPDF) =>
  (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 40;

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(buildPalette(hex).ink.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Guarda el PDF pasando por downloadBlob (respeta el bloqueo de descargas de la demo). */
export function savePdf(doc: JsPDF, filename: string): Promise<void> {
  return downloadBlob(doc.output('blob'), filename);
}

/** Pie con número de página y fecha de generación en todas las páginas. */
export function addFooters(doc: JsPDF, text: string) {
  const pages = doc.getNumberOfPages();
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(120);
    doc.text(text, 14, h - 8);
    doc.text(`Página ${i} de ${pages}`, w - 14, h - 8, { align: 'right' });
  }
}
