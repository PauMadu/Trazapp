import type { Coords } from '../types/database';

/**
 * Pide la posición GPS sin bloquear nunca el fichaje: si el navegador no la
 * soporta, el usuario la deniega o tarda demasiado, devuelve null.
 * (Requiere HTTPS o localhost.)
 */
export function getPosition(timeoutMs = 8000): Promise<Coords | null> {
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
