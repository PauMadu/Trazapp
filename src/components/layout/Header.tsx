import { LogOut } from 'lucide-react';
import { useApp, useSession } from '../../context/AppContext';
import { initials } from '../../lib/brand';

export function CompanyLogo({ name, logoUrl, size = 'size-11' }: { name: string; logoUrl: string | null; size?: string }) {
  if (logoUrl) {
    return <img src={logoUrl} alt={name} className={`${size} shrink-0 rounded-xl bg-white object-contain`} />;
  }
  return (
    <div aria-hidden className={`${size} grid shrink-0 place-items-center rounded-xl bg-brand text-lg font-extrabold text-brand-fg`}>
      {initials(name)}
    </div>
  );
}

export function Header() {
  const { service, signOut } = useApp();
  const { company, profile } = useSession();

  return (
    <header className="sticky top-0 z-40 bg-white pt-safe shadow-sm">
      <div className="h-1 bg-brand" />
      <div className="mx-auto flex h-16 max-w-lg items-center gap-3 px-4">
        <CompanyLogo name={company.name} logoUrl={company.logo_url} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg leading-tight font-bold">{company.name}</p>
          <p className="truncate text-sm text-slate-500">{profile.full_name}</p>
        </div>
        {/* En demo, hueco para el botón flotante de demo (mismo sitio que "cerrar sesión") */}
        {service.mode === 'demo' && <div className="w-28 shrink-0" aria-hidden />}
        {service.mode === 'supabase' && (
          <button
            onClick={() => void signOut()}
            aria-label="Cerrar sesión"
            className="-mr-2 grid size-12 place-items-center rounded-full text-slate-500 active:bg-slate-100"
          >
            <LogOut className="size-6" />
          </button>
        )}
      </div>
    </header>
  );
}
