import type { Coords } from '../types/database';

/**
 * Pide la posición GPS sin bloquear nunca el fichaje: si el navegador no la
 * soporta, el usuario la deniega o tarda demasiado, devuelve null.
 * (Requiere HTTPS o localhost.)
 */
export function getPosition(timeoutMs = 8000): Promise<Coords | null> {
  // En el iframe aislado de la demo la ubicación está bloqueada: no esperamos en balde.
  if (import.meta.env.VITE_ARTIFACT === 'true') return Promise.resolve(null);
  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 60_000 },
    );
  });
}
