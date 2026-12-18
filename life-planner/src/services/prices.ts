// Precios de cripto con CoinGecko (API pública, sin clave). Límite ~10-30 consultas/min: se usa solo al pulsar el botón.
export async function fetchCryptoPrices(ids: string[]): Promise<Record<string, number>> {
  const r = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${[...new Set(ids)].join(',')}&vs_currencies=eur`);
  if (!r.ok) throw new Error(`CoinGecko respondió ${r.status}. Espera un minuto y reintenta.`);
  const j = (await r.json()) as Record<string, { eur?: number }>;
  return Object.fromEntries(Object.entries(j).filter(([, v]) => typeof v.eur === 'number').map(([k, v]) => [k, v.eur!]));
}
