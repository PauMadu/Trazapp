import { useCallback, useEffect, useState } from 'react';

// Todo lo local vive en localStorage bajo el prefijo 'lp:'. Así la copia de seguridad es un volcado de esas claves.
const PREFIX = 'lp:';
const EVENT = 'lp-sync';
// Marca de tiempo por clave (ms) para la sincronización en la nube: gana la edición más reciente.
const TS = 'lp-ts';
export const readTs = (): Record<string, number> => {
  try { return JSON.parse(localStorage.getItem(TS) ?? '{}'); } catch { return {}; }
};
export const stampKey = (key: string, t = Date.now()) => localStorage.setItem(TS, JSON.stringify({ ...readTs(), [key]: t }));
const touch = (key: string) => { stampKey(key); window.dispatchEvent(new CustomEvent('lp-changed', { detail: key })); };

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
      const json = JSON.stringify(resolved);
      // Escribir lo mismo (o el valor por defecto) no cuenta como edición: si no, un dispositivo vacío pisaría los datos de la nube.
      if (json === (localStorage.getItem(PREFIX + key) ?? JSON.stringify(initial))) return;
      localStorage.setItem(PREFIX + key, json);
      setValue(resolved);
      touch(key);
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
  for (const [k, v] of Object.entries(parsed.data)) {
    let val = v;
    // Con "merge", las listas de objetos con «id» se unen por id: así no se pierde lo que ya hubiera en este navegador.
    if (parsed.merge && Array.isArray(v) && v.every((x) => x && typeof x === 'object' && 'id' in x)) {
      try {
        const old = JSON.parse(localStorage.getItem(PREFIX + k) ?? '[]');
        if (Array.isArray(old)) { const ids = new Set(v.map((x) => x.id)); val = [...old.filter((x) => !ids.has(x?.id)), ...v]; }
      } catch { /* valor guardado ilegible: se sobrescribe */ }
    }
    localStorage.setItem(PREFIX + k, JSON.stringify(val));
    stampKey(k);
  }
}

export function clearAll() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith(PREFIX))
    .forEach((k) => localStorage.removeItem(k));
}

export const uid = () => crypto.randomUUID().slice(0, 8);
