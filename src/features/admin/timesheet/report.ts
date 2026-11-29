// Informe de registro de jornada (art. 34.9 ET, RDL 8/2019) en CSV y PDF.
import { downloadCsv } from '../../../lib/export/csv';
import { slug } from '../../../lib/export/download';
import { addFooters, hexToRgb, lastTableY, loadPdf } from '../../../lib/export/pdf';
import { decimalHours, type EmployeeSummary } from '../../../lib/timesheet';
import { formatDate, formatHM, formatTime, parseLocalDate } from '../../../lib/time';
import type { Company, TeamMember } from '../../../lib/types';

export interface ReportInput {
  company: Company;
  team: TeamMember[];
  summaries: EmployeeSummary[];
  from: string; // YYYY-MM-DD
  to: string; // YYYY-MM-DD (inclusive)
}

const weekday = (ymd: string) => parseLocalDate(ymd).toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', '');
const fileBase = ({ company, from, to }: ReportInput) => `registro-jornada_${slug(company.name)}_${from}_${to}`;

function observations(open: boolean, isToday: boolean, located: boolean) {
  const obs: string[] = [];
  if (open) obs.push(isToday ? 'En curso' : 'Sin fichaje de salida');
  if (located) obs.push('Geolocalizado');
  return obs.join(' · ');
}

export function exportTimesheetCsv(input: ReportInput) {
  const emails = new Map(input.team.map((m) => [m.id, m.email ?? '']));
  const today = new Date().toDateString();
  const rows = input.summaries.flatMap((s) =>
    s.rows.map((r) => [
      s.name,
      emails.get(s.userId) ?? '',
      formatDate(parseLocalDate(r.day)),
      formatTime(r.entry.clock_in),
      r.entry.clock_out ? formatTime(r.entry.clock_out) : '',
      Math.round(r.breakMs / 60000),
      decimalHours(r.workedMs),
      r.entry.lat ?? '',
      r.entry.lng ?? '',
      observations(r.open, new Date(r.entry.clock_in).toDateString() === today, r.entry.lat !== null),
    ]),
  );
  downloadCsv(
    `${fileBase(input)}.csv`,
    ['Trabajador', 'Email', 'Fecha', 'Entrada', 'Salida', 'Pausas (min)', 'Horas trabajadas', 'Latitud', 'Longitud', 'Observaciones'],
    rows,
  );
}

export async function exportTimesheetPdf(input: ReportInput) {
  const { jsPDF, autoTable } = await loadPdf();
  const { company, summaries, from, to } = input;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const brand = hexToRgb(company.primary_color);
  const pageW = doc.internal.pageSize.getWidth();
  const period = `${formatDate(parseLocalDate(from))} – ${formatDate(parseLocalDate(to))}`;
  const today = new Date().toDateString();

  const header = (title: string, subtitle?: string) => {
    doc.setFillColor(...brand);
    doc.rect(0, 0, pageW, 4, 'F');
    doc.setTextColor(20);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text(title, 14, 16);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(110);
    doc.text('Registro diario de jornada · art. 34.9 del Estatuto de los Trabajadores (RDL 8/2019)', 14, 21.5);
    doc.setFontSize(10);
    doc.setTextColor(30);
    const lines = [
      `Empresa: ${company.name}${company.tax_id ? `   ·   CIF: ${company.tax_id}` : ''}`,
      `Periodo: ${period}   ·   Jornada ordinaria: ${String(company.weekly_hours).replace('.', ',')} h/semana`,
    ];
    if (subtitle) lines.push(subtitle);
    doc.text(lines, 14, 29, { lineHeightFactor: 1.5 });
    return 29 + lines.length * 5.5;
  };

  // --- Portada: resumen de todo el equipo ---
  let y = header('Informe de registro de jornada');
  autoTable(doc, {
    startY: y + 2,
    head: [['Trabajador', 'Días', 'Horas trabajadas', 'Horas extra', 'Incidencias']],
    body: summaries.map((s) => [s.name, s.days, formatHM(s.workedMs), formatHM(s.overtimeMs), s.incidentCount || '—']),
    foot: [[
      'Total',
      summaries.reduce((a, s) => a + s.days, 0),
      formatHM(summaries.reduce((a, s) => a + s.workedMs, 0)),
      formatHM(summaries.reduce((a, s) => a + s.overtimeMs, 0)),
      '',
    ]],
    theme: 'grid',
    headStyles: { fillColor: brand, textColor: 255 },
    footStyles: { fillColor: [241, 245, 249], textColor: 20, fontStyle: 'bold' },
    styles: { fontSize: 9.5 },
    columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'center' } },
  });
  doc.setFontSize(8);
  doc.setTextColor(110);
  doc.text(
    doc.splitTextToSize(
      'Horas extra: exceso sobre la jornada ordinaria semanal, calculado por semana natural (lunes a domingo). ' +
        'Los registros deben conservarse durante 4 años y estar a disposición de las personas trabajadoras, ' +
        'sus representantes legales y la Inspección de Trabajo y Seguridad Social.',
      pageW - 28,
    ),
    14,
    lastTableY(doc) + 8,
  );

  // --- Una página por trabajador, con firmas ---
  for (const s of summaries) {
    doc.addPage();
    y = header('Registro de jornada', `Trabajador/a: ${s.name}`);
    autoTable(doc, {
      startY: y + 2,
      head: [['Fecha', 'Día', 'Entrada', 'Salida', 'Pausas', 'Horas', 'Observaciones']],
      body: s.rows.map((r) => [
        formatDate(parseLocalDate(r.day)),
        weekday(r.day),
        formatTime(r.entry.clock_in),
        r.entry.clock_out ? formatTime(r.entry.clock_out) : '—',
        formatHM(r.breakMs),
        formatHM(r.workedMs),
        observations(r.open, new Date(r.entry.clock_in).toDateString() === today, r.entry.lat !== null),
      ]),
      foot: [['Total', `${s.days} días`, '', '', formatHM(s.breakMs), formatHM(s.workedMs), `Extra: ${formatHM(s.overtimeMs)}`]],
      theme: 'striped',
      headStyles: { fillColor: brand, textColor: 255 },
      footStyles: { fillColor: [241, 245, 249], textColor: 20, fontStyle: 'bold' },
      styles: { fontSize: 9 },
      columnStyles: { 4: { halign: 'right' }, 5: { halign: 'right', fontStyle: 'bold' } },
    });

    // Bloque de firmas (salta de página si no cabe)
    let sy = lastTableY(doc) + 18;
    if (sy > doc.internal.pageSize.getHeight() - 45) {
      doc.addPage();
      sy = 30;
    }
    doc.setDrawColor(150);
    doc.setFontSize(9);
    doc.setTextColor(60);
    const boxW = (pageW - 28 - 10) / 2;
    doc.rect(14, sy, boxW, 26);
    doc.rect(14 + boxW + 10, sy, boxW, 26);
    doc.text('Firma de la empresa', 16, sy + 5);
    doc.text('Firma de la persona trabajadora', 16 + boxW + 10, sy + 5);
    doc.text(`En ____________________, a ____ de ______________ de ______`, 14, sy + 34);
  }

  addFooters(doc, `${company.name} · Generado el ${formatDate(new Date())} a las ${formatTime(new Date().toISOString())}`);
  doc.save(`${fileBase(input)}.pdf`);
}
