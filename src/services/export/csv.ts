import { downloadBlob } from './download';

type Cell = string | number | null | undefined;

/**
 * CSV pensado para Excel en español: separador ';', decimales con coma,
 * BOM UTF-8 (para que las tildes se vean bien) y saltos de línea CRLF.
 */
export function toCsv(header: string[], rows: Cell[][]): string {
  const esc = (v: Cell) => {
    if (v === null || v === undefined) return '';
    // Texto que empieza por = + - @ (o tab/CR) se antepone con ' para que Excel no lo ejecute como fórmula.
    const s = typeof v === 'number' ? String(v).replace('.', ',') : v.replace(/^[=+\-@\t\r]/, "'$&");
    return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [header, ...rows].map((r) => r.map(esc).join(';')).join('\r\n');
}

export function downloadCsv(filename: string, header: string[], rows: Cell[][]): Promise<void> {
  return downloadBlob(new Blob(['﻿', toCsv(header, rows)], { type: 'text/csv;charset=utf-8' }), filename);
}
