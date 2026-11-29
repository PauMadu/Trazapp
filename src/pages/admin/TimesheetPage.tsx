import { useMemo, useState } from 'react';
import {
  CalendarRange, Clock3, FileSpreadsheet, FileText, Hourglass, MapPin, TriangleExclamationPoint, Users,
} from 'lucide-react';
import { useApp, useSession } from '../../context/AppContext';
import { useToast } from '../../components/common/Toast';
import { ErrorBlock, LoadingBlock } from '../../components/common/ui';
import { errorMessage } from '../../lib/errors';
import { useResource } from '../../lib/hooks';
import { buildTimesheet } from '../../lib/timesheet';
import {
  addDays, endOfMonth, formatDate, formatHM, formatMonth, formatTime, parseLocalDate, startOfMonth, startOfWeek, toLocalYMD,
} from '../../lib/time';
import { useAdmin } from '../../context/AdminContext';
import { Avatar, Badge, Button, Empty, KpiCard, PageHeader, Panel, inputBase, inputCls, td, th } from '../../components/admin/ui';
import { exportTimesheetCsv, exportTimesheetPdf } from '../../services/export/timesheetReport';

type Preset = 'week' | 'month' | 'prevMonth' | 'custom';

function rangeFor(p: Exclude<Preset, 'custom'>): [string, string] {
  const now = new Date();
  if (p === 'week') return [toLocalYMD(startOfWeek(now)), toLocalYMD(now)];
  if (p === 'month') return [toLocalYMD(startOfMonth(now)), toLocalYMD(endOfMonth(now))];
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return [toLocalYMD(prev), toLocalYMD(endOfMonth(prev))];
}

export function TimesheetPage() {
  const { service } = useApp();
  const { company } = useSession();
  const { team } = useAdmin();
  const toast = useToast();

  const [preset, setPreset] = useState<Preset>('month');
  const [[from, to], setRange] = useState<[string, string]>(() => rangeFor('month'));
  const [userId, setUserId] = useState('');
  const [view, setView] = useState<'summary' | 'detail'>('summary');
  const [exporting, setExporting] = useState<'pdf' | 'csv' | null>(null);

  const validRange = from && to && from <= to;
  const { data, error, loading, reload } = useResource(
    () =>
      validRange
        ? service.listCompanyEntries({ from: parseLocalDate(from), to: addDays(parseLocalDate(to), 1), userId: userId || null })
        : Promise.resolve([]),
    [service, from, to, userId],
  );

  const sheet = useMemo(
    () => buildTimesheet(data ?? [], team, company.weekly_hours, Date.now()),
    [data, team, company.weekly_hours],
  );
  const todayYmd = toLocalYMD(new Date());
  const incidents = sheet.summaries.reduce((a, s) => a + s.incidentCount, 0);

  const pick = (p: Preset) => {
    setPreset(p);
    if (p !== 'custom') setRange(rangeFor(p));
  };

  async function doExport(kind: 'pdf' | 'csv') {
    if (sheet.summaries.length === 0) return toast('No hay fichajes en el periodo seleccionado', 'info');
    setExporting(kind);
    try {
      const input = { company, team, summaries: sheet.summaries, from, to };
      if (kind === 'pdf') await exportTimesheetPdf(input);
      else await exportTimesheetCsv(input);
      toast(kind === 'pdf' ? 'Informe PDF descargado' : 'CSV descargado');
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setExporting(null);
    }
  }

  const periodLabel =
    preset === 'month' || preset === 'prevMonth'
      ? formatMonth(parseLocalDate(from))
      : validRange
        ? `${formatDate(parseLocalDate(from))} – ${formatDate(parseLocalDate(to))}`
        : 'Rango no válido';

  return (
    <>
      <PageHeader
        title="Control horario"
        description="Registro de jornada de todo el equipo. Exportable para la Inspección de Trabajo."
        actions={
          <>
            <Button icon={<FileSpreadsheet className="size-4" />} loading={exporting === 'csv'} onClick={() => void doExport('csv')}>
              CSV
            </Button>
            <Button variant="primary" icon={<FileText className="size-4" />} loading={exporting === 'pdf'} onClick={() => void doExport('pdf')}>
              Exportar informe mensual
            </Button>
          </>
        }
      />

      {/* Filtros */}
      <Panel className="mb-6" bodyClass="flex flex-wrap items-end gap-3 p-4">
        <div>
          <span className="mb-1 block text-sm font-medium text-slate-700">Periodo</span>
          <div className="inline-flex flex-wrap rounded-lg bg-slate-100 p-1">
            {([['week', 'Esta semana'], ['month', 'Este mes'], ['prevMonth', 'Mes anterior'], ['custom', 'Personalizado']] as const).map(([p, l]) => (
              <button
                key={p}
                onClick={() => pick(p)}
                aria-pressed={preset === p}
                className={`h-8 rounded-md px-3 text-sm font-medium ${preset === p ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
        <label>
          <span className="mb-1 block text-sm font-medium text-slate-700">Desde</span>
          <input type="date" className={`${inputBase} w-40`} value={from} max={to} onChange={(e) => { setPreset('custom'); setRange([e.target.value, to]); }} />
        </label>
        <label>
          <span className="mb-1 block text-sm font-medium text-slate-700">Hasta</span>
          <input type="date" className={`${inputBase} w-40`} value={to} min={from} onChange={(e) => { setPreset('custom'); setRange([from, e.target.value]); }} />
        </label>
        <label className="min-w-48 flex-1 sm:flex-none">
          <span className="mb-1 block text-sm font-medium text-slate-700">Empleado</span>
          <select className={inputCls} value={userId} onChange={(e) => setUserId(e.target.value)}>
            <option value="">Todo el equipo</option>
            {team.map((m) => (
              <option key={m.id} value={m.id}>{m.full_name}{m.active ? '' : ' (baja)'}</option>
            ))}
          </select>
        </label>
      </Panel>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Horas trabajadas" value={formatHM(sheet.totals.workedMs)} sub={periodLabel} icon={<Clock3 className="size-5" />} />
        <KpiCard
          label="Horas extra"
          value={formatHM(sheet.totals.overtimeMs)}
          sub={`Sobre ${String(company.weekly_hours).replace('.', ',')} h/semana`}
          icon={<Hourglass className="size-5" />}
          tone={sheet.totals.overtimeMs > 0 ? 'amber' : 'slate'}
        />
        <KpiCard label="Jornadas registradas" value={sheet.totals.days} sub={`${sheet.summaries.length} personas`} icon={<CalendarRange className="size-5" />} tone="slate" />
        <KpiCard
          label="Incidencias"
          value={incidents}
          sub={incidents ? 'Jornadas sin fichaje de salida' : 'Sin incidencias'}
          icon={<TriangleExclamationPoint className="size-5" />}
          tone={incidents ? 'red' : 'green'}
        />
      </div>

      <Panel
        className="mt-6"
        bodyClass="overflow-x-auto"
        title={
          <div className="inline-flex rounded-lg bg-slate-100 p-1" role="group" aria-label="Vista">
            {([['summary', 'Resumen por empleado'], ['detail', 'Detalle de fichajes']] as const).map(([v, l]) => (
              <button
                key={v}
                onClick={() => setView(v)}
                aria-pressed={view === v}
                className={`h-8 rounded-md px-3 text-sm font-medium ${view === v ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
              >
                {l}
              </button>
            ))}
          </div>
        }
      >
        {!data ? (
          loading ? <LoadingBlock /> : <div className="p-4"><ErrorBlock message={error ?? 'Error'} onRetry={reload} /></div>
        ) : !validRange ? (
          <Empty icon={<CalendarRange className="size-10" />} title="Revisa las fechas" text="La fecha de inicio debe ser anterior a la de fin." />
        ) : sheet.rows.length === 0 ? (
          <Empty icon={<Users className="size-10" />} title="No hay fichajes en este periodo" />
        ) : view === 'summary' ? (
          <table className="w-full min-w-[720px]">
            <thead className="border-b border-slate-100 bg-slate-50">
              <tr>
                <th className={th}>Empleado</th>
                <th className={`${th} text-right`}>Días</th>
                <th className={`${th} text-right`}>Horas trabajadas</th>
                <th className={`${th} text-right`}>Media diaria</th>
                <th className={`${th} text-right`}>Pausas</th>
                <th className={`${th} text-right`}>Horas extra</th>
                <th className={`${th} text-center`}>Incidencias</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sheet.summaries.map((s) => {
                const inc = s.incidentCount;
                return (
                  <tr
                    key={s.userId}
                    className="cursor-pointer hover:bg-slate-50"
                    onClick={() => { setUserId(s.userId); setView('detail'); }}
                    title="Ver detalle de fichajes"
                  >
                    <td className={td}><span className="flex items-center gap-3"><Avatar name={s.name} size="size-8" /> <span className="font-medium text-slate-900">{s.name}</span></span></td>
                    <td className={`${td} tabular text-right`}>{s.days}</td>
                    <td className={`${td} tabular text-right font-semibold text-slate-900`}>{formatHM(s.workedMs)}</td>
                    <td className={`${td} tabular text-right`}>{formatHM(s.avgDailyMs)}</td>
                    <td className={`${td} tabular text-right`}>{formatHM(s.breakMs)}</td>
                    <td className={`${td} tabular text-right`}>
                      {s.overtimeMs > 0 ? <Badge tone="amber">{formatHM(s.overtimeMs)}</Badge> : <span className="text-slate-400">—</span>}
                    </td>
                    <td className={`${td} text-center`}>{inc ? <Badge tone="red">{inc}</Badge> : <span className="text-slate-400">—</span>}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="border-t border-slate-200 bg-slate-50">
              <tr>
                <td className={`${td} font-semibold`}>Total</td>
                <td className={`${td} tabular text-right font-semibold`}>{sheet.totals.days}</td>
                <td className={`${td} tabular text-right font-semibold`}>{formatHM(sheet.totals.workedMs)}</td>
                <td className={td} />
                <td className={td} />
                <td className={`${td} tabular text-right font-semibold`}>{formatHM(sheet.totals.overtimeMs)}</td>
                <td className={td} />
              </tr>
            </tfoot>
          </table>
        ) : (
          <table className="w-full min-w-[760px]">
            <thead className="border-b border-slate-100 bg-slate-50">
              <tr>
                <th className={th}>Fecha</th>
                <th className={th}>Empleado</th>
                <th className={th}>Entrada</th>
                <th className={th}>Salida</th>
                <th className={`${th} text-right`}>Pausas</th>
                <th className={`${th} text-right`}>Horas</th>
                <th className={th}>Ubicación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[...sheet.rows].reverse().map((r) => (
                <tr key={r.entry.id} className={r.open && r.day !== todayYmd ? 'bg-red-50/60' : ''}>
                  <td className={`${td} whitespace-nowrap`}>{formatDate(parseLocalDate(r.day))}</td>
                  <td className={td}>{r.name}</td>
                  <td className={`${td} tabular`}>{formatTime(r.entry.clock_in)}</td>
                  <td className={`${td} tabular`}>
                    {r.entry.clock_out ? (
                      formatTime(r.entry.clock_out)
                    ) : r.day === todayYmd ? (
                      <Badge tone="green">En curso</Badge>
                    ) : (
                      <Badge tone="red">Sin salida</Badge>
                    )}
                  </td>
                  <td className={`${td} tabular text-right`}>{formatHM(r.breakMs)}</td>
                  <td className={`${td} tabular text-right font-semibold text-slate-900`}>{formatHM(r.workedMs)}</td>
                  <td className={td}>
                    {r.entry.lat !== null && r.entry.lng !== null ? (
                      <a href={`https://www.google.com/maps?q=${r.entry.lat},${r.entry.lng}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand-ink hover:underline">
                        <MapPin className="size-3.5" /> Ver
                      </a>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
      <p className="mt-3 text-xs text-slate-500">
        Horas extra = exceso sobre la jornada ordinaria semanal (Ajustes de empresa), calculado por semana natural.
      </p>
    </>
  );
}
