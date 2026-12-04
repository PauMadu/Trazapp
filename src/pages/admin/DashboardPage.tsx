import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight, ClipboardCheck, Clock3, MapPin, RefreshCw, TriangleExclamationPoint, Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAdmin } from '../../context/AdminContext';
import { useNow, useResource } from '../../lib/hooks';
import { addDays, formatHM, formatQty, formatTime, openBreak, startOfDay, workedMs } from '../../lib/time';
import type { TimeEntry } from '../../types/database';
import { isLowStock } from '../../lib/stock';
import { Avatar, Badge, Button, Empty, KpiCard, PageHeader, Panel } from '../../components/admin/ui';
import { OrderDrawer } from '../../components/admin/OrderDrawer';
import type { AdminSection } from './AdminLayout';

const REFRESH_MS = 30_000;

type LiveState = 'working' | 'paused' | 'done' | 'absent';

export function DashboardPage({ onNavigate }: { onNavigate: (s: AdminSection) => void }) {
  const { service } = useApp();
  const { team } = useAdmin();
  const now = useNow(1000);
  const today = useMemo(() => startOfDay(), []);

  const entriesRes = useResource(
    () => service.listCompanyEntries({ from: today, to: addDays(today, 1), includeOpen: true }),
    [service, today],
  );
  const ordersRes = useResource(() => service.listOrders(today), [service, today]);
  const invRes = useResource(() => service.listInventory(), [service]);
  const [updatedAt, setUpdatedAt] = useState(() => new Date());
  const [openOrder, setOpenOrder] = useState<string | null>(null);

  const refresh = () => {
    void entriesRes.reload();
    void ordersRes.reload();
    void invRes.reload();
    setUpdatedAt(new Date());
  };

  // "En vivo": refresco periódico (más barato y robusto que websockets para 5-30 empleados).
  useEffect(() => {
    const id = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const nowMs = now.getTime();
  const entries = entriesRes.data ?? [];
  const orders = ordersRes.data ?? [];
  const lowStock = (invRes.data ?? []).filter(isLowStock).sort((a, b) => a.quantity - b.quantity);

  // Estado en directo de cada persona
  const people = team
    .filter((m) => m.active && (m.role === 'employee' || entries.some((e) => e.user_id === m.id)))
    .map((m) => {
      const mine = entries.filter((e) => e.user_id === m.id).sort((a, b) => a.clock_in.localeCompare(b.clock_in));
      const open = mine.find((e) => e.status !== 'finished') ?? null;
      const last = mine[mine.length - 1] ?? null;
      const state: LiveState = open ? (open.status === 'paused' ? 'paused' : 'working') : last ? 'done' : 'absent';
      return {
        member: m,
        state,
        open,
        first: mine[0] ?? null,
        last,
        worked: mine.reduce((acc, e) => acc + workedMs(e, nowMs), 0),
      };
    })
    .sort((a, b) => ORDER[a.state] - ORDER[b.state] || a.member.full_name.localeCompare(b.member.full_name, 'es'));

  const active = people.filter((p) => p.state === 'working' || p.state === 'paused');
  const paused = people.filter((p) => p.state === 'paused').length;
  const teamHours = people.reduce((acc, p) => acc + p.worked, 0);
  const completedToday = orders.filter((o) => o.status === 'completed' && o.completed_at && new Date(o.completed_at) >= today);
  const openOrders = orders.filter((o) => o.status !== 'completed');
  const unassigned = openOrders.filter((o) => !o.assigned_to).length;
  const secondsAgo = Math.max(0, Math.round((nowMs - updatedAt.getTime()) / 1000));

  return (
    <>
      <PageHeader
        title="Resumen en vivo"
        description={`Actualizado hace ${secondsAgo < 5 ? 'un momento' : `${secondsAgo} s`} · se refresca solo cada 30 s`}
        actions={<Button icon={<RefreshCw className="size-4" />} onClick={refresh}>Actualizar</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Trabajando ahora"
          value={<>{active.length}<span className="text-base font-medium text-slate-400"> / {people.length}</span></>}
          sub={paused ? `${paused} en pausa` : 'Nadie en pausa'}
          icon={<Users className="size-5" />}
          tone="green"
          onClick={() => onNavigate('horario')}
        />
        <KpiCard label="Horas del equipo hoy" value={formatHM(teamHours)} sub="Tiempo efectivo, sin pausas" icon={<Clock3 className="size-5" />} />
        <KpiCard
          label="Partes completados hoy"
          value={completedToday.length}
          sub={`${openOrders.length} abiertos${unassigned ? ` · ${unassigned} sin asignar` : ''}`}
          icon={<ClipboardCheck className="size-5" />}
          tone="slate"
          onClick={() => onNavigate('partes')}
        />
        <KpiCard
          label="Alertas de stock"
          value={lowStock.length}
          sub={lowStock.length ? 'Artículos bajo mínimo' : 'Todo en orden'}
          icon={<TriangleExclamationPoint className="size-5" />}
          tone={lowStock.length ? 'red' : 'green'}
          onClick={() => onNavigate('inventario')}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel title="Equipo hoy" className="lg:col-span-2" bodyClass="">
          {people.length === 0 ? (
            <Empty icon={<Users className="size-10" />} title="Todavía no hay empleados" text="Dalos de alta en Ajustes de empresa." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {people.map(({ member, state, open, first, last, worked }) => (
                <li key={member.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
                  <div className="relative">
                    <Avatar name={member.full_name} />
                    <LiveDot state={state} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-slate-900">{member.full_name}</p>
                    <p className="text-sm text-slate-500">
                      <StateText state={state} open={open} last={last} />
                    </p>
                  </div>
                  <div className="flex w-full items-center gap-4 pl-[3.25rem] text-sm sm:ml-auto sm:w-auto sm:pl-0">
                    {first && (
                      <span className="text-slate-500">
                        Entrada <strong className="tabular text-slate-800">{formatTime(first.clock_in)}</strong>
                      </span>
                    )}
                    {first?.lat != null && first.lng != null && (
                      <a
                        href={`https://www.google.com/maps?q=${first.lat},${first.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-slate-400 hover:text-brand-ink"
                        aria-label={`Ver ubicación de entrada de ${member.full_name}`}
                        title="Ubicación al fichar"
                      >
                        <MapPin className="size-4" />
                      </a>
                    )}
                    <span className={`tabular ml-auto w-16 text-right font-semibold ${state === 'absent' ? 'text-slate-300' : 'text-slate-900'}`}>
                      {formatHM(worked)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="space-y-6">
          <Panel
            title="Completados hoy"
            actions={<Button variant="ghost" size="sm" onClick={() => onNavigate('partes')}>Ver partes <ArrowRight className="size-4" /></Button>}
            bodyClass=""
          >
            {completedToday.length === 0 ? (
              <p className="p-4 text-sm text-slate-500">Aún no se ha cerrado ningún parte hoy.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {completedToday.map((o) => (
                  <li key={o.id}>
                    <button onClick={() => setOpenOrder(o.id)} className="block w-full px-4 py-3 text-left hover:bg-slate-50">
                      <p className="text-sm font-medium text-slate-900">{o.title}</p>
                      <p className="text-sm text-slate-500">
                        {o.client_name} · {o.completed_at && formatTime(o.completed_at)}
                        {o.photo_urls.length > 0 && ` · ${o.photo_urls.length} foto${o.photo_urls.length > 1 ? 's' : ''}`}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            title={<h2 className="flex items-center gap-2 font-semibold"><TriangleExclamationPoint className="size-4 text-red-600" /> Stock bajo</h2>}
            actions={<Button variant="ghost" size="sm" onClick={() => onNavigate('inventario')}>Reponer <ArrowRight className="size-4" /></Button>}
            bodyClass=""
          >
            {lowStock.length === 0 ? (
              <p className="p-4 text-sm text-slate-500">Ningún artículo por debajo del mínimo.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {lowStock.slice(0, 6).map((i) => (
                  <li key={i.id} className="flex items-center gap-3 px-4 py-2.5">
                    <span className="min-w-0 flex-1 truncate text-sm text-slate-800">{i.name}</span>
                    <Badge tone="red">
                      {formatQty(i.quantity)} / mín. {formatQty(i.min_stock_alert)} {i.unit}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      {openOrder && <OrderDrawer orderId={openOrder} onClose={() => setOpenOrder(null)} onChanged={() => void ordersRes.reload()} />}
    </>
  );
}

const ORDER: Record<LiveState, number> = { working: 0, paused: 1, done: 2, absent: 3 };

function LiveDot({ state }: { state: LiveState }) {
  if (state === 'absent') return null;
  const color = state === 'working' ? 'bg-emerald-500' : state === 'paused' ? 'bg-amber-500' : 'bg-slate-400';
  return (
    <span className="absolute -right-0.5 -bottom-0.5 flex size-3.5">
      {state === 'working' && <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />}
      <span className={`relative inline-flex size-3.5 rounded-full border-2 border-white ${color}`} />
    </span>
  );
}

function StateText({ state, open, last }: { state: LiveState; open: TimeEntry | null; last: TimeEntry | null }) {
  if (state === 'working') return <span className="font-medium text-emerald-700">Trabajando</span>;
  if (state === 'paused') {
    const b = open && openBreak(open);
    return <span className="font-medium text-amber-700">En pausa{b ? ` desde las ${formatTime(b.started_at)}` : ''}</span>;
  }
  if (state === 'done') return <span>Jornada terminada{last?.clock_out ? ` a las ${formatTime(last.clock_out)}` : ''}</span>;
  return <span className="text-slate-400">Sin fichar hoy</span>;
}
