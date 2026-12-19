import { readTs, stampKey } from '../lib/store.ts';

// Sincronización entre dispositivos: inicio de sesión por enlace al correo + un documento de Firestore por usuario.
// Cada clave local 'lp:*' se guarda con su marca de tiempo; gana la edición más reciente.
// shortcut: todo va en un solo documento (límite 1 MiB), si se acerca habría que partirlo por claves.

const CFG = import.meta.env.VITE_FIREBASE_CONFIG as string | undefined;
export const cloudConfigured = !!CFG;

const PREFIX = 'lp:';
const EMAIL_KEY = 'lp-cloud-email';
type Remote = Record<string, { v: string; t: number }>;
export type CloudState = { status: 'off' | 'out' | 'syncing' | 'ok' | 'error'; email?: string; error?: string };

let state: CloudState = { status: cloudConfigured ? 'out' : 'off' };
const listeners = new Set<(s: CloudState) => void>();
const emit = (s: CloudState) => { state = s; listeners.forEach((l) => l(s)); };
export const onCloud = (l: (s: CloudState) => void) => { listeners.add(l); l(state); return () => { listeners.delete(l); }; };

const sdk = async () => {
  const [{ initializeApp }, auth, fs] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]);
  const app = initializeApp(JSON.parse(CFG!));
  // initializeAuth sin popup/redirect: no necesita iframes ni scripts de terceros (CSP)
  return { auth, fs, a: auth.initializeAuth(app, { persistence: auth.indexedDBLocalPersistence }), db: fs.getFirestore(app) };
};
let ready: ReturnType<typeof sdk> | null = null;
const load = () => (ready ??= sdk());

export async function sendLink(email: string) {
  const { auth, a } = await load();
  await auth.sendSignInLinkToEmail(a, email, { url: location.origin + location.pathname, handleCodeInApp: true });
  localStorage.setItem(EMAIL_KEY, email);
}

export async function signOut() {
  const { auth, a } = await load();
  await auth.signOut(a);
}

let stop: (() => void) | null = null;

/** Arranca al abrir la app: completa el enlace del correo si viene en la URL y engancha la sincronización. */
export async function startCloud() {
  if (!cloudConfigured) return;
  try {
    const { auth, fs, a, db } = await load();
    if (auth.isSignInWithEmailLink(a, location.href)) {
      const email = localStorage.getItem(EMAIL_KEY) ?? prompt('Confirma tu correo para terminar de entrar:');
      if (email) await auth.signInWithEmailLink(a, email, location.href);
      history.replaceState(null, '', location.pathname + location.hash);
    }
    auth.onAuthStateChanged(a, (user) => {
      stop?.(); stop = null;
      if (!user) return emit({ status: 'out' });
      stop = attach(user.uid, user.email ?? '', db, fs);
    });
  } catch (e) {
    emit({ status: 'error', error: (e as Error).message });
  }
}

function attach(uid: string, email: string, db: import('firebase/firestore').Firestore, fs: typeof import('firebase/firestore')): () => void {
  const ref = fs.doc(db, 'lifeplanner', uid);
  emit({ status: 'syncing', email });
  const pending = new Set<string>();
  let timer: ReturnType<typeof setTimeout>;

  const push = async () => {
    const ts = readTs(); const keys: Remote = {};
    for (const k of pending) {
      const raw = localStorage.getItem(PREFIX + k);
      if (raw !== null) keys[k] = { v: raw, t: ts[k] ?? Date.now() };
    }
    pending.clear();
    if (!Object.keys(keys).length) return;
    try { await fs.setDoc(ref, { keys }, { merge: true }); emit({ status: 'ok', email }); }
    catch (e) { emit({ status: 'error', email, error: (e as Error).message }); }
  };
  const queue = (k: string) => { pending.add(k); clearTimeout(timer); timer = setTimeout(push, 1200); };
  const onChanged = (e: Event) => queue((e as CustomEvent<string>).detail);
  window.addEventListener('lp-changed', onChanged);

  const unsub = fs.onSnapshot(ref, (snap) => {
    if (snap.metadata.hasPendingWrites) return;
    const remote = ((snap.data() as { keys?: Remote } | undefined)?.keys ?? {});
    const ts = readTs();
    for (const [k, r] of Object.entries(remote)) {
      const lt = ts[k];
      if (lt === undefined || r.t > lt) {
        localStorage.setItem(PREFIX + k, r.v); stampKey(k, r.t);
        window.dispatchEvent(new CustomEvent('lp-sync', { detail: k }));
      }
    }
    // Lo local que la nube no tiene (o tiene más antiguo) se sube
    for (let i = 0; i < localStorage.length; i++) {
      const lk = localStorage.key(i)!;
      if (!lk.startsWith(PREFIX)) continue;
      const k = lk.slice(PREFIX.length);
      if (!remote[k] || (ts[k] ?? 0) > remote[k].t) { if (ts[k] === undefined) stampKey(k); queue(k); }
    }
    emit({ status: 'ok', email });
  }, (e) => emit({ status: 'error', email, error: e.message }));

  return () => { unsub(); window.removeEventListener('lp-changed', onChanged); clearTimeout(timer); };
}
