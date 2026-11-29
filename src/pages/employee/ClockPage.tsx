import { useMemo, useState, type ReactNode } from 'react';
import { Coffee, LogIn, MapPin, Play, Square } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../components/common/Toast';
import { Card, ConfirmSheet, ErrorBlock, LoadingBlock, SectionTitle, Spinner } from '../../components/common/ui';
import { getPosition } from '../../lib/geo';
import { errorMessage } from '../../lib/errors';
import { useNow, useResource } from '../../lib/hooks';
import {
  breakMs, formatDuration, formatHM, formatLongDate, formatShortDay, formatTime, isSameDay, openBreak, startOfWeek, workedMs,
} from '../../lib/time';
import type { TimeEntry } from '../../types/database';

type Action = 'in' | 'pause' | 'resume' | 'out';

export function ClockPage() {
  const { service } = useApp();
  const toast = useToast();
  const now = useNow(1000);
  const weekStart = useMemo(() => startOfWeek(), []);
  const { data: entries, error, loading, reload } = useResource(
    () => service.listMyEntriesSince(weekStart),
    [service, weekStart],
  );
  const [busy, setBusy] = useState<Action | null>(null);
  const [confirmOut, setConfirmOut] = useState(false);

  if (!entries) {
    return loading ? <LoadingBlock /> : <ErrorBlock message={error ?? 'Error'} onRetry={reload} />;
  }

  const nowMs = now.getTime();
  const current = entries.find((e) => e.status !== 'finished') ?? null;
  const currentBreak = current ? openBreak(current) : null;
  const today = entries.filter((e) => isSameDay(new Date(e.clock_in), now));
  const todayWorked = today.reduce((acc, e) => acc + workedMs(e, nowMs), 0);
  const todayBreaks = today.reduce((acc, e) => acc + breakMs(e, nowMs), 0);
  const weekWorked = entries
    .filter((e) => new Date(e.clock_in) >= weekStart)
    .reduce((acc, e) => acc + workedMs(e, nowMs), 0);

  async function run(action: Action, fn: () => Promise<string>) {
    if (busy) return; // evita dobles toques con guantes
    setBusy(action);
    try {
      const msg = await fn();
      await reload();
      toast(msg);
    } catch (e) {
      toast(errorMessage(e), 'error');
      await reload();
    } finally {
      setBusy(null);
    }
  }

  const clockIn = () =>
    run('in', async () => {
      const coords = await getPosition();
      await service.clockIn(coords);
      return coords ? 'Entrada registrada · ubicación guardada' : 'Entrada registrada (sin ubicación)';
    });
  const pause = () => current && run('pause', async () => (await service.startBreak(current.id), 'Pausa iniciada'));
  const resume = () => current && run('resume', async () => (await service.endBreak(current.id), 'Jornada reanudada'));
  const clockOut = () =>
    current &&
    run('out', async () => {
      await service.clockOut(current.id);
      setConfirmOut(false);
      return 'Jornada finalizada. ¡Hasta mañana!';
    });

  // --- Estado ----------------------------------------------------------------------
  const status = !current
    ? { dot: 'bg-slate-400', text: 'Fuera de turno' }
    : current.status === 'paused' && currentBreak
      ? { dot: 'bg-amber-500 animate-pulse', text: `En pausa desde las ${formatTime(currentBreak.started_at)}` }
      : { dot: 'bg-emerald-500 animate-pulse', text: `Trabajando desde las ${formatTime(current.clock_in)}` };

  const [hh, mm, ss] = [now.getHours(), now.getMinutes(), now.getSeconds()].map((n) => String(n).padStart(2, '0'));

  return (
    <div className="space-y-4">
      {/* Reloj + estado */}
      <Card className="text-center">
        <p className="text-lg text-slate-500">{formatLongDate(now)}</p>
        <p className="tabular mt-1 text-7xl leading-none font-extrabold tracking-tight" aria-live="off">
          {hh}:{mm}
          <span className="text-3xl text-slate-400">:{ss}</span>
        </p>
        <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-slate-100 px-4 py-2 text-lg font-semibold" role="status">
          <span className={`size-3 rounded-full ${status.dot}`} aria-hidden />
          {status.text}
        </p>
      </Card>

      {/* Botón principal */}
      {!current && (
        <BigAction
          onClick={clockIn}
          busy={busy === 'in'}
          disabled={!!busy}
          className="bg-brand text-brand-fg"
          icon={<LogIn className="size-12" strokeWidth={2.5} />}
          label="Entrar a trabajar"
          hint={busy === 'in' ? 'Obteniendo ubicación…' : 'Se registrará la hora y tu ubicación'}
        />
      )}
      {current?.status === 'working' && (
        <BigAction
          onClick={pause}
          busy={busy === 'pause'}
          disabled={!!busy}
          className="bg-amber-400 text-amber-950"
          icon={<Coffee className="size-12" strokeWidth={2.5} />}
          label="Pausar"
          hint="Almuerzo, descanso o asunto personal"
        />
      )}
      {current?.status === 'paused' && (
        <BigAction
          onClick={resume}
          busy={busy === 'resume'}
          disabled={!!busy}
          className="bg-emerald-600 text-white"
          icon={<Play className="size-12" strokeWidth={2.5} />}
          label="Reanudar"
          hint={currentBreak ? `Llevas ${formatDuration(nowMs - new Date(currentBreak.started_at).getTime())} en pausa` : undefined}
        />
      )}
      {current && (
        <button
          onClick={() => setConfirmOut(true)}
          disabled={!!busy}
          className="flex h-16 w-full items-center justify-center gap-3 rounded-2xl bg-white text-xl font-bold text-red-700 ring-2 ring-red-600 active:bg-red-50 disabled:opacity-50"
        >
          <Square className="size-6 fill-current" aria-hidden /> Finalizar jornada
        </button>
      )}

      {/* Resumen de hoy */}
      <Card>
        <SectionTitle>Hoy</SectionTitle>
        <div className="grid grid-cols-3 gap-2 text-center">
          <Stat label="Trabajado" value={formatHM(todayWorked)} strong />
          <Stat label="Pausas" value={formatHM(todayBreaks)} />
          <Stat label="Entrada" value={today.length ? formatTime(today[today.length - 1].clock_in) : '—'} />
        </div>
        <p className="mt-3 border-t border-slate-100 pt-3 text-center text-base text-slate-600">
          Esta semana: <strong className="text-slate-900">{formatDuration(weekWorked)}</strong>
        </p>
      </Card>

      {/* Últimos fichajes */}
      <Card>
        <SectionTitle>Últimos fichajes de la semana</SectionTitle>
        {entries.length === 0 ? (
          <p className="py-4 text-center text-base text-slate-500">Aún no has fichado esta semana.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {entries.slice(0, 5).map((e) => (
              <EntryRow key={e.id} entry={e} nowMs={nowMs} />
            ))}
          </ul>
        )}
      </Card>

      <ConfirmSheet
        open={confirmOut}
        title="¿Finalizar la jornada?"
        message={
          <>
            Hoy llevas <strong>{formatDuration(todayWorked)}</strong> trabajadas. Una vez finalizada, solo tu
            responsable podrá corregir el fichaje.
          </>
        }
        confirmLabel="Sí, finalizar jornada"
        tone="danger"
        busy={busy === 'out'}
        onConfirm={() => void clockOut()}
        onCancel={() => setConfirmOut(false)}
      />
    </div>
  );
}

function BigAction({
  onClick, busy, disabled, className, icon, label, hint,
}: {
  onClick: () => void; busy: boolean; disabled: boolean; className: string;
  icon: ReactNode; label: string; hint?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`flex h-44 w-full flex-col items-center justify-center gap-2 rounded-3xl shadow-lg transition-transform active:scale-[0.98] disabled:opacity-80 ${className}`}
    >
      {busy ? <Spinner className="size-12" /> : <span aria-hidden>{icon}</span>}
      <span className="text-3xl font-extrabold">{label}</span>
      {hint && <span className="px-4 text-base font-medium opacity-85">{hint}</span>}
    </button>
  );
}

function Stat({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="rounded-xl bg-slate-50 px-1 py-3">
      <p className={`tabular leading-tight font-bold whitespace-nowrap ${strong ? 'text-2xl text-brand-ink' : 'text-xl'}`}>{value}</p>
      <p className="mt-1 text-sm text-slate-500">{label}</p>
    </div>
  );
}

function EntryRow({ entry, nowMs }: { entry: TimeEntry; nowMs: number }) {
  const open = entry.status !== 'finished';
  return (
    <li className="flex items-center gap-3 py-3">
      <div className="w-24 shrink-0">
        <p className="font-semibold">{formatShortDay(new Date(entry.clock_in))}</p>
        {entry.lat !== null && (
          <p className="flex items-center gap-1 text-xs text-slate-500">
            <MapPin className="size-3" aria-hidden /> Ubicación
          </p>
        )}
      </div>
      <p className="tabular flex-1 text-base text-slate-700">
        {formatTime(entry.clock_in)} → {entry.clock_out ? formatTime(entry.clock_out) : <span className="font-semibold text-emerald-700">en curso</span>}
      </p>
      <p className={`tabular shrink-0 font-bold ${open ? 'text-emerald-700' : ''}`}>{formatDuration(workedMs(entry, nowMs))}</p>
    </li>
  );
}
