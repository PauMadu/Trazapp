import { useEffect, useState } from 'react';
import { ArrowLeftRight, Check, ImagePlus, Palette, RotateCcw, Settings2, ShieldCheck, UserRound } from 'lucide-react';
import { demoService } from '../../services/dataService';
import { useApp } from '../../context/AppContext';
import { useToast } from '../common/Toast';
import { Sheet } from '../common/ui';

const PRESETS = [
  { name: 'Naranja', color: '#EA580C' },
  { name: 'Azul', color: '#2563EB' },
  { name: 'Verde', color: '#15803D' },
  { name: 'Rojo', color: '#DC2626' },
  { name: 'Amarillo', color: '#FACC15' },
  { name: 'Grafito', color: '#334155' },
];

/**
 * Solo en modo demo. Botón flotante que alterna AL INSTANTE entre la vista de
 * Gerente y la de Trabajador durante una presentación comercial.
 *  · Vista trabajador: arriba a la derecha (no tapa botones ni listas).
 *  · Vista gerente: abajo a la derecha, con ⚙ para elegir trabajador concreto,
 *    cambiar nombre/color/logo delante del cliente y reiniciar los datos.
 */
export function DemoSwitcher() {
  const { session } = useApp();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(session?.company.name ?? '');

  useEffect(() => setName(session?.company.name ?? ''), [session?.company.name]);

  if (!demoService || !session) return null;
  const demo = demoService;
  const users = demo.getDemoUsers();
  const isAdmin = session.profile.role === 'admin';

  const commitName = () => {
    const n = name.trim();
    if (n.length >= 2 && n !== session.company.name) demo.updateBranding({ name: n });
  };

  return (
    <>
      {/* Botón flotante: un toque alterna Gerente ⇄ Trabajador */}
      <div
        className={`fixed z-50 flex items-center rounded-full bg-slate-900/85 p-1 text-white shadow-lg backdrop-blur-sm ${
          isAdmin ? 'right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))]' : 'top-[calc(env(safe-area-inset-top)+0.95rem)] right-3'
        }`}
        role="group"
        aria-label="Modo demo"
      >
        <button
          onClick={() => {
            demo.toggleRole();
            navigator.vibrate?.(20);
          }}
          className="flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold hover:bg-white/10 active:bg-white/20"
          title={isAdmin ? 'Cambiar a la vista del trabajador' : 'Cambiar a la vista del gerente'}
        >
          <ArrowLeftRight className="size-4" aria-hidden />
          {isAdmin ? 'Ver como trabajador' : 'Gerente'}
        </button>
        {isAdmin && (
          <button
            onClick={() => setOpen(true)}
            aria-label="Opciones de demo"
            className="grid size-9 place-items-center rounded-full hover:bg-white/10 active:bg-white/20"
          >
            <Settings2 className="size-4" />
          </button>
        )}
      </div>

      <Sheet open={open} onClose={() => { commitName(); setOpen(false); }} title="Opciones de demo">
        <p className="mb-3 text-sm font-bold tracking-wide text-slate-500 uppercase">Ver la app como</p>
        <div className="grid gap-2">
          {users.map((u) => {
            const active = u.id === demo.activeUserId;
            const Icon = u.role === 'admin' ? ShieldCheck : UserRound;
            return (
              <button
                key={u.id}
                onClick={() => { demo.setActiveUser(u.id); setOpen(false); }}
                className={`flex h-16 items-center gap-3 rounded-2xl px-4 text-left ring-2 ${
                  active ? 'bg-brand-soft ring-brand' : 'bg-slate-50 ring-transparent active:bg-slate-100'
                }`}
              >
                <Icon className="size-6 shrink-0 text-slate-600" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{u.full_name}</span>
                  <span className="block text-sm text-slate-500">{u.role === 'admin' ? 'Gerente' : 'Trabajador'}</span>
                </span>
                {active && <Check className="size-6 text-brand-ink" aria-label="Activo" />}
              </button>
            );
          })}
        </div>

        <p className="mt-6 mb-3 flex items-center gap-2 text-sm font-bold tracking-wide text-slate-500 uppercase">
          <Palette className="size-4" aria-hidden /> Marca del cliente
        </p>
        <label className="block">
          <span className="text-sm font-medium text-slate-600">Nombre de la empresa</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={commitName}
            onKeyDown={(e) => e.key === 'Enter' && commitName()}
            className="mt-1 h-12 w-full rounded-xl border border-slate-300 px-3 text-base"
          />
        </label>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {PRESETS.map((p) => (
            <button
              key={p.color}
              onClick={() => demo.updateBranding({ primary_color: p.color })}
              aria-label={`Color ${p.name}`}
              className={`size-11 rounded-full ring-offset-2 ${session.company.primary_color.toUpperCase() === p.color ? 'ring-3 ring-slate-900' : ''}`}
              style={{ backgroundColor: p.color }}
            />
          ))}
          <label className="relative grid size-11 place-items-center overflow-hidden rounded-full bg-[conic-gradient(red,yellow,lime,cyan,blue,magenta,red)]" aria-label="Color personalizado">
            <input
              type="color"
              value={session.company.primary_color}
              onChange={(e) => demo.updateBranding({ primary_color: e.target.value.toUpperCase() })}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
          </label>
        </div>
        <label className="mt-4 flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-100 font-semibold text-slate-700 active:bg-slate-200">
          <ImagePlus className="size-5" aria-hidden /> Subir logo
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) demo.updateBranding({ logo_url: URL.createObjectURL(f) });
            }}
          />
        </label>

        <button
          onClick={() => { demo.reset(); setOpen(false); toast('Datos de demo reiniciados', 'info'); }}
          className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl text-base font-semibold text-red-700 active:bg-red-50"
        >
          <RotateCcw className="size-5" aria-hidden /> Reiniciar demo
        </button>
      </Sheet>
    </>
  );
}
