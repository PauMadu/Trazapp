// Clima con Open-Meteo: gratuito y sin clave de API. Si falla, la cabecera usa el valor manual de Ajustes.
export type Weather = { temp: number; code: number; max: number; min: number };

export async function fetchWeather(lat: number, lon: number): Promise<Weather> {
  const q = new URLSearchParams({
    latitude: String(lat), longitude: String(lon),
    current: 'temperature_2m,weather_code', daily: 'temperature_2m_max,temperature_2m_min',
    timezone: 'auto', forecast_days: '1',
  });
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?${q}`);
  if (!r.ok) throw new Error('Sin clima');
  const j = await r.json();
  return {
    temp: Math.round(j.current.temperature_2m), code: j.current.weather_code,
    max: Math.round(j.daily.temperature_2m_max[0]), min: Math.round(j.daily.temperature_2m_min[0]),
  };
}

/** Códigos WMO → texto y tipo de icono. */
export function describeWeather(code: number): { text: string; kind: 'sun' | 'cloud' | 'rain' | 'storm' | 'snow' | 'fog' } {
  if (code === 0) return { text: 'Despejado', kind: 'sun' };
  if (code <= 2) return { text: 'Poco nuboso', kind: 'sun' };
  if (code === 3) return { text: 'Nublado', kind: 'cloud' };
  if (code <= 48) return { text: 'Niebla', kind: 'fog' };
  if (code <= 67 || (code >= 80 && code <= 82)) return { text: 'Lluvia', kind: 'rain' };
  if (code <= 77 || code === 85 || code === 86) return { text: 'Nieve', kind: 'snow' };
  return { text: 'Tormenta', kind: 'storm' };
}
