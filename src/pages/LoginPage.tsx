import { useState, type FormEvent } from 'react';
import { LogIn } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Spinner } from '../components/common/ui';
import { errorMessage } from '../lib/errors';

export function LoginPage() {
  const { service, error: sessionError } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await service.signIn(email, password); // onAuthChange recarga la sesión
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  const shown = error ?? sessionError;

  return (
    <main className="flex min-h-dvh flex-col justify-center bg-slate-100 px-5 pt-safe pb-safe">
      <div className="mx-auto w-full max-w-sm">
        <img src="/icon.svg" alt="" className="mx-auto size-20 rounded-3xl shadow-md" />
        <h1 className="mt-5 text-center text-3xl font-extrabold">Acceso</h1>
        <p className="mt-1 text-center text-base text-slate-600">Entra con el usuario que te dio tu empresa.</p>

        <form onSubmit={submit} className="mt-8 space-y-4">
          <label className="block">
            <span className="text-base font-semibold text-slate-700">Email</span>
            <input
              type="email"
              autoComplete="username"
              inputMode="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 h-14 w-full rounded-xl border border-slate-300 bg-white px-4 text-lg"
            />
          </label>
          <label className="block">
            <span className="text-base font-semibold text-slate-700">Contraseña</span>
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 h-14 w-full rounded-xl border border-slate-300 bg-white px-4 text-lg"
            />
          </label>
          {shown && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-base font-medium text-red-800">
              {shown}
            </p>
          )}
          <button
            type="submit"
            disabled={busy}
            className="flex h-16 w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 text-xl font-bold text-white active:bg-slate-800 disabled:opacity-60"
          >
            {busy ? <Spinner /> : <LogIn className="size-6" aria-hidden />} Entrar
          </button>
        </form>

        {/* Información al trabajador (art. 13 RGPD y art. 90 LOPDGDD: geolocalización) */}
        <details className="mt-8 rounded-xl border border-slate-200 bg-white p-4 text-base text-slate-700">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-slate-900">¿Qué datos guarda esta app?</summary>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            <li>Tu nombre, tu email y tus horas de entrada, salida y pausas (registro de jornada obligatorio, se conserva 4 años).</li>
            <li>Tu ubicación aproximada <strong>solo al fichar la entrada</strong> y si das permiso. Sin permiso puedes fichar igual.</li>
            <li>Los partes de trabajo, sus fotos y el material que apuntes. No fotografíes a personas.</li>
          </ul>
          <p className="mt-3">
            Solo los ves tú y la gerencia de tu empresa, que es la responsable de tus datos. Se guardan en servidores de la Unión
            Europea. Para consultarlos, corregirlos o borrarlos, pídelo a tu empresa.
          </p>
        </details>
      </div>
    </main>
  );
}
