import { useCallback, useEffect, useState } from 'react';

// Todo lo local vive en localStorage bajo el prefijo 'lp:'. Así la copia de seguridad es un volcado de esas claves.
const PREFIX = 'lp:';
const EVENT = 'lp-sync';

export function readPersisted<T>(key: string, initial: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? initial : (JSON.parse(raw) as T);
  } catch {
    return initial;
  }
}

/** useState persistido; varias instancias con la misma clave se mantienen sincronizadas. */
export function usePersisted<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => readPersisted(key, initial));

  useEffect(() => {
    const onSync = (e: Event) => {
      if ((e as CustomEvent<string>).detail === key) setValue(readPersisted(key, initial));
    };
    window.addEventListener(EVENT, onSync);
    return () => window.removeEventListener(EVENT, onSync);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      const resolved = typeof next === 'function' ? (next as (p: T) => T)(readPersisted(key, initial)) : next;
      localStorage.setItem(PREFIX + key, JSON.stringify(resolved));
      setValue(resolved);
      window.dispatchEvent(new CustomEvent(EVENT, { detail: key }));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );

  return [value, set] as const;
}

export function exportBackup(): string {
  const data: Record<string, unknown> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)!;
    if (k.startsWith(PREFIX)) data[k.slice(PREFIX.length)] = JSON.parse(localStorage.getItem(k)!);
  }
  return JSON.stringify({ app: 'life-planner', version: 1, exportedAt: new Date().toISOString(), data }, null, 2);
}

/** Valida y restaura una copia. Lanza un error legible si el archivo no es válido. */
export function importBackup(json: string) {
  let parsed: { app?: string; merge?: boolean; data?: Record<string, unknown> };
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error('El archivo no es un JSON válido.');
  }
  if (parsed.app !== 'life-planner' || typeof parsed.data !== 'object' || !parsed.data) {
    throw new Error('Este archivo no es una copia de Life Planner.');
  }
  if (!parsed.merge) clearAll(); // con "merge": true solo se sobrescriben las claves del archivo
  for (const [k, v] of Object.entries(parsed.data)) localStorage.setItem(PREFIX + k, JSON.stringify(v));
}

export function clearAll() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith(PREFIX))
    .forEach((k) => localStorage.removeItem(k));
}

export const uid = () => crypto.randomUUID().slice(0, 8);
