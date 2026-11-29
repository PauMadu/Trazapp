import { useEffect, useState, type ReactNode } from 'react';
import { Coffee, Copy, ImagePlus, KeyRound, Pencil, ShieldCheck, Trash, UserCheck, UserPlus, UserX } from 'lucide-react';
import { useApp, useSession } from '../../context/AppContext';
import { useToast } from '../../components/common/Toast';
import { CompanyLogo } from '../../components/layout/Header';
import { Spinner } from '../../components/common/ui';
import { buildPalette } from '../../lib/brand';
import { errorMessage } from '../../lib/errors';
import { resizeLogo } from '../../lib/image';
import type { TeamMember, UserRole } from '../../types/database';
import { useAdmin } from '../../context/AdminContext';
import { Avatar, Badge, Button, ConfirmDialog, Dialog, Field, PageHeader, Panel, inputBase, inputCls, td, th } from '../../components/admin/ui';

const PRESETS = ['#EA580C', '#DC2626', '#CA8A04', '#15803D', '#0D9488', '#2563EB', '#4F46E5', '#334155'];

export function SettingsPage() {
  return (
    <>
      <PageHeader title="Ajustes de empresa" description="Marca blanca de la app y gestión del equipo." />
      <div className="grid gap-6 xl:grid-cols-5">
        <BrandingPanel />
        <TeamPanel />
      </div>
    </>
  );
}

// --- Marca blanca ------------------------------------------------------------------------

function BrandingPanel() {
  const { service, reloadSession } = useApp();
  const { company } = useSession();
  const toast = useToast();
  const [name, setName] = useState(company.name);
  const [taxId, setTaxId] = useState(company.tax_id ?? '');
  const [weekly, setWeekly] = useState(String(company.weekly_hours).replace('.', ','));
  const [color, setColor] = useState(company.primary_color.toUpperCase());
  const [logo, setLogo] = useState<string | null>(company.logo_url);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(company.name);
    setTaxId(company.tax_id ?? '');
    setWeekly(String(company.weekly_hours).replace('.', ','));
    setColor(company.primary_color.toUpperCase());
    setLogo(company.logo_url);
  }, [company]);

  const weeklyNum = Number(weekly.replace(',', '.'));
  const colorValid = /^#[0-9A-F]{6}$/i.test(color);
  const errors = {
    name: name.trim().length < 2 ? 'Nombre obligatorio' : null,
    weekly: !(weeklyNum > 0 && weeklyNum <= 60) ? 'Entre 1 y 60 horas' : null,
    color: colorValid ? null : 'Formato #RRGGBB',
  };
  const dirty =
    name !== company.name || taxId !== (company.tax_id ?? '') || weeklyNum !== company.weekly_hours ||
    color.toUpperCase() !== company.primary_color.toUpperCase() || logo !== company.logo_url;
  const preview = buildPalette(colorValid ? color : company.primary_color);

  async function onLogo(file: File | undefined) {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(file.type)) return toast('Sube una imagen PNG, JPG o WebP', 'error');
    setUploading(true);
    try {
      const blob = await resizeLogo(file);
      setLogo(await service.uploadCompanyLogo(blob, blob.type === 'image/png' ? 'png' : 'jpg'));
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    if (errors.name || errors.weekly || errors.color) return toast('Revisa los campos marcados', 'error');
    setSaving(true);
    try {
      await service.updateCompany({
        name: name.trim(),
        tax_id: taxId.trim().toUpperCase() || null,
        weekly_hours: weeklyNum,
        primary_color: color.toUpperCase(),
        logo_url: logo,
      });
      await reloadSession(); // aplica la nueva marca en toda la app
      toast('Ajustes guardados. La app de los empleados ya muestra la nueva marca.');
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Panel
      title="Marca blanca y datos de empresa"
      className="xl:col-span-2"
      actions={<Button variant="primary" size="sm" loading={saving} disabled={!dirty} onClick={() => void save()}>Guardar</Button>}
    >
      <div className="space-y-5">
        {/* Logo */}
        <div className="flex items-center gap-4">
          <div className="grid size-20 shrink-0 place-items-center rounded-xl bg-slate-50 ring-1 ring-slate-200">
            {uploading ? <Spinner /> : <CompanyLogo name={name || company.name} logoUrl={logo} size="size-16" />}
          </div>
          <div className="space-y-2">
            <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg bg-white px-3 text-sm font-semibold ring-1 ring-slate-300 hover:bg-slate-50">
              <ImagePlus className="size-4" /> {logo ? 'Cambiar logo' : 'Subir logo'}
              <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => { void onLogo(e.target.files?.[0]); e.target.value = ''; }} />
            </label>
            {logo && (
              <button onClick={() => setLogo(null)} className="ml-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-red-600">
                <Trash className="size-4" /> Quitar
              </button>
            )}
            <p className="text-xs text-slate-500">PNG con fondo transparente recomendado. Se ajusta a 512 px.</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nombre comercial" error={errors.name} className="sm:col-span-2">
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="CIF" hint="Aparece en el informe de jornada.">
            <input className={`${inputCls} uppercase`} value={taxId} onChange={(e) => setTaxId(e.target.value)} placeholder="B12345678" />
          </Field>
          <Field label="Jornada semanal (h)" error={errors.weekly} hint="Para calcular horas extra.">
            <input className={inputCls} inputMode="decimal" value={weekly} onChange={(e) => setWeekly(e.target.value)} />
          </Field>
        </div>

        {/* Color */}
        <div>
          <span className="mb-2 block text-sm font-medium text-slate-700">Color corporativo</span>
          <div className="flex flex-wrap items-center gap-2">
            {PRESETS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                aria-label={`Color ${c}`}
                className={`size-8 rounded-full ring-offset-2 ${color.toUpperCase() === c ? 'ring-2 ring-slate-900' : ''}`}
                style={{ backgroundColor: c }}
              />
            ))}
            <label className="relative size-8 cursor-pointer overflow-hidden rounded-full bg-[conic-gradient(red,yellow,lime,cyan,blue,magenta,red)]" title="Elegir otro color">
              <input type="color" value={colorValid ? color : '#000000'} onChange={(e) => setColor(e.target.value.toUpperCase())} className="absolute inset-0 opacity-0" aria-label="Elegir otro color" />
            </label>
            <input className={`${inputBase} w-28 font-mono uppercase`} value={color} onChange={(e) => setColor(e.target.value)} aria-label="Código de color" />
          </div>
          {errors.color && <p className="mt-1 text-xs text-red-600">{errors.color}</p>}
        </div>

        {/* Vista previa de la app del operario */}
        <div>
          <span className="mb-2 block text-sm font-medium text-slate-700">Vista previa (móvil del operario)</span>
          <div className="mx-auto max-w-xs overflow-hidden rounded-2xl bg-slate-100 ring-1 ring-slate-200">
            <div className="h-1" style={{ background: preview.brand }} />
            <div className="flex items-center gap-2 bg-white px-3 py-2">
              {logo ? (
                <img src={logo} alt="" className="size-8 rounded-lg object-contain" />
              ) : (
                <span className="grid size-8 place-items-center rounded-lg text-xs font-extrabold" style={{ background: preview.brand, color: preview.fg }}>
                  {(name || 'E').slice(0, 2).toUpperCase()}
                </span>
              )}
              <span className="truncate text-sm font-bold">{name || company.name}</span>
            </div>
            <div className="p-3">
              <div className="flex h-20 flex-col items-center justify-center rounded-xl text-lg font-extrabold shadow" style={{ background: preview.brand, color: preview.fg }}>
                <Coffee className="mb-1 size-5" /> Entrar a trabajar
              </div>
              <p className="mt-2 text-center text-xs font-semibold" style={{ color: preview.ink }}>Trabajando desde las 07:58</p>
            </div>
          </div>
        </div>
      </div>
    </Panel>
  );
}

// --- Equipo ------------------------------------------------------------------------------------

function TeamPanel() {
  const { service } = useApp();
  const { profile } = useSession();
  const { team, reloadTeam } = useAdmin();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<TeamMember | null>(null);
  const [toggling, setToggling] = useState<TeamMember | null>(null);
  const [busy, setBusy] = useState(false);

  const sorted = [...team].sort((a, b) => Number(b.active) - Number(a.active) || a.full_name.localeCompare(b.full_name, 'es'));

  async function toggleActive() {
    if (!toggling) return;
    setBusy(true);
    try {
      await service.updateTeamMember(toggling.id, { active: !toggling.active });
      toast(toggling.active ? `${toggling.full_name} dado de baja` : `${toggling.full_name} reactivado`);
      setToggling(null);
      await reloadTeam();
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel
      title={`Equipo (${team.filter((m) => m.active).length} activos)`}
      className="xl:col-span-3"
      bodyClass="overflow-x-auto"
      actions={<Button variant="primary" size="sm" icon={<UserPlus className="size-4" />} onClick={() => setAdding(true)}>Dar de alta</Button>}
    >
      <table className="w-full min-w-[560px]">
        <thead className="border-b border-slate-100 bg-slate-50">
          <tr>
            <th className={th}>Persona</th>
            <th className={th}>Rol</th>
            <th className={`${th} text-right`}>€/hora</th>
            <th className={th}>Estado</th>
            <th className={th}><span className="sr-only">Acciones</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {sorted.map((m) => {
            const isMe = m.id === profile.id;
            return (
              <tr key={m.id} className={m.active ? '' : 'bg-slate-50 text-slate-400'}>
                <td className={td}>
                  <span className="flex items-center gap-3">
                    <Avatar name={m.full_name} size="size-8" />
                    <span className="min-w-0">
                      <span className={`block font-medium ${m.active ? 'text-slate-900' : 'text-slate-400'}`}>{m.full_name}{isMe && ' (tú)'}</span>
                      <span className="block truncate text-xs text-slate-500">{m.email ?? '—'}</span>
                    </span>
                  </span>
                </td>
                <td className={td}>{m.role === 'admin' ? <Badge tone="brand"><ShieldCheck className="size-3" /> Gerente</Badge> : 'Empleado'}</td>
                <td className={`${td} tabular text-right`}>{m.hourly_rate != null ? m.hourly_rate.toLocaleString('es-ES', { minimumFractionDigits: 2 }) : '—'}</td>
                <td className={td}>{m.active ? <Badge tone="green">Activo</Badge> : <Badge tone="slate">De baja</Badge>}</td>
                <td className={`${td} text-right whitespace-nowrap`}>
                  <IconAction label={`Editar a ${m.full_name}`} onClick={() => setEditing(m)}><Pencil className="size-4" /></IconAction>
                  {!isMe &&
                    (m.active ? (
                      <IconAction label="Dar de baja" danger onClick={() => setToggling(m)}><UserX className="size-4" /></IconAction>
                    ) : (
                      <IconAction label="Reactivar" onClick={() => setToggling(m)}><UserCheck className="size-4 text-emerald-700" /></IconAction>
                    ))}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <NewEmployeeDialog open={adding} onClose={() => setAdding(false)} onCreated={() => { setAdding(false); void reloadTeam(); }} />
      <EditMemberDialog member={editing} isMe={editing?.id === profile.id} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); void reloadTeam(); }} />
      <ConfirmDialog
        open={!!toggling}
        title={toggling?.active ? `¿Dar de baja a ${toggling.full_name}?` : `¿Reactivar a ${toggling?.full_name}?`}
        message={
          toggling?.active
            ? 'Perderá el acceso a la app inmediatamente. Sus fichajes y partes se conservan (obligación legal de 4 años) y puedes reactivarlo cuando quieras.'
            : 'Volverá a poder entrar en la app con su email y contraseña.'
        }
        confirmLabel={toggling?.active ? 'Dar de baja' : 'Reactivar'}
        busy={busy}
        onConfirm={() => void toggleActive()}
        onClose={() => setToggling(null)}
      />
    </Panel>
  );
}

function IconAction({ label, onClick, danger, children }: { label: string; onClick: () => void; danger?: boolean; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`ml-1 inline-grid size-9 place-items-center rounded-lg text-slate-500 ${danger ? 'hover:bg-red-50 hover:text-red-600' : 'hover:bg-slate-100 hover:text-slate-800'}`}
    >
      {children}
    </button>
  );
}

function generatePassword() {
  // Sin caracteres ambiguos (0/O, 1/l/I): se dicta por teléfono o se escribe en un papel.
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

function NewEmployeeDialog({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: () => void }) {
  const { service } = useApp();
  const toast = useToast();
  const [f, setF] = useState({ full_name: '', email: '', password: '', role: 'employee' as UserRole, rate: '' });
  const [saving, setSaving] = useState(false);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (open) {
      setF({ full_name: '', email: '', password: generatePassword(), role: 'employee', rate: '' });
      setTouched(false);
    }
  }, [open]);

  const rate = f.rate.trim() === '' ? null : Number(f.rate.replace(',', '.'));
  const errors = {
    full_name: f.full_name.trim().length < 2 ? 'Nombre obligatorio' : null,
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim()) ? null : 'Email no válido',
    password: f.password.length < 8 ? 'Mínimo 8 caracteres' : null,
    rate: rate !== null && !(rate >= 0) ? 'Importe no válido' : null,
  };
  const valid = !Object.values(errors).some(Boolean);

  async function submit() {
    setTouched(true);
    if (!valid) return;
    setSaving(true);
    try {
      await service.createEmployee({ full_name: f.full_name.trim(), email: f.email.trim(), password: f.password, role: f.role, hourly_rate: rate });
      toast(`${f.full_name.trim()} dado de alta. Pásale su email y contraseña.`);
      onCreated();
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setSaving(false);
    }
  }

  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Dar de alta a una persona"
      description="Podrá entrar en la app con este email y contraseña."
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="primary" loading={saving} onClick={() => void submit()}>Dar de alta</Button>
        </>
      }
    >
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <Field label="Nombre y apellidos *" error={touched ? errors.full_name : null} className="sm:col-span-2">
          <input className={inputCls} value={f.full_name} onChange={set('full_name')} autoFocus />
        </Field>
        <Field label="Email *" error={touched ? errors.email : null} className="sm:col-span-2">
          <input type="email" className={inputCls} value={f.email} onChange={set('email')} autoComplete="off" />
        </Field>
        <Field label="Contraseña inicial *" error={touched ? errors.password : null} hint="Generada automáticamente. Cópiala antes de cerrar." className="sm:col-span-2">
          <div className="flex gap-2">
            <input className={`${inputCls} font-mono`} value={f.password} onChange={set('password')} autoComplete="new-password" />
            <Button type="button" icon={<KeyRound className="size-4" />} onClick={() => setF((x) => ({ ...x, password: generatePassword() }))} title="Generar otra">
              <span className="sr-only">Generar otra</span>
            </Button>
            <Button
              type="button"
              icon={<Copy className="size-4" />}
              onClick={() =>
                navigator.clipboard
                  ?.writeText(`Usuario: ${f.email.trim()}\nContraseña: ${f.password}`)
                  .then(() => toast('Datos de acceso copiados'))
                  .catch(() => toast('No se pudo copiar. Cópialos a mano.', 'error'))
              }
              title="Copiar email y contraseña"
            >
              <span className="sr-only">Copiar</span>
            </Button>
          </div>
        </Field>
        <Field label="Rol">
          <select className={inputCls} value={f.role} onChange={set('role')}>
            <option value="employee">Empleado (app de fichaje)</option>
            <option value="admin">Gerente (panel completo)</option>
          </select>
        </Field>
        <Field label="Coste €/hora" error={touched ? errors.rate : null} hint="Opcional. Solo lo ve el gerente.">
          <input className={inputCls} inputMode="decimal" value={f.rate} onChange={set('rate')} placeholder="18,50" />
        </Field>
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}

function EditMemberDialog({
  member, isMe, onClose, onSaved,
}: { member: TeamMember | null; isMe: boolean; onClose: () => void; onSaved: () => void }) {
  const { service, reloadSession } = useApp();
  const toast = useToast();
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('employee');
  const [rate, setRate] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (member) {
      setName(member.full_name);
      setRole(member.role);
      setRate(member.hourly_rate != null ? String(member.hourly_rate).replace('.', ',') : '');
    }
  }, [member]);

  const rateNum = rate.trim() === '' ? null : Number(rate.replace(',', '.'));
  const valid = name.trim().length >= 2 && (rateNum === null || rateNum >= 0);

  async function submit() {
    if (!member || !valid) return;
    setSaving(true);
    try {
      await service.updateTeamMember(member.id, { full_name: name.trim(), role, hourly_rate: rateNum });
      if (isMe) await reloadSession();
      toast('Datos actualizados');
      onSaved();
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={!!member}
      onClose={onClose}
      title="Editar persona"
      description={member?.email ?? undefined}
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="primary" loading={saving} disabled={!valid} onClick={() => void submit()}>Guardar</Button>
        </>
      }
    >
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <Field label="Nombre y apellidos" className="sm:col-span-2">
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Rol" hint={isMe ? 'No puedes quitarte el rol de gerente.' : undefined}>
          <select className={inputCls} value={role} disabled={isMe} onChange={(e) => setRole(e.target.value as UserRole)}>
            <option value="employee">Empleado</option>
            <option value="admin">Gerente</option>
          </select>
        </Field>
        <Field label="Coste €/hora">
          <input className={inputCls} inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} />
        </Field>
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}
