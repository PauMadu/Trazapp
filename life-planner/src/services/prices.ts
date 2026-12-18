// Precios de cripto en vivo con CoinGecko (API pública, sin clave, con CORS para el navegador).
// Una sola petición para todas las monedas. Límite gratuito ~10-30 peticiones/min: la app pide cada 2 min.
export type Quote = { eur: number; change24h?: number };

export async function fetchCryptoPrices(ids: string[]): Promise<Record<string, Quote>> {
  const q = new URLSearchParams({ ids: [...new Set(ids)].join(','), vs_currencies: 'eur', include_24hr_change: 'true' });
  const r = await fetch(`https://api.coingecko.com/api/v3/simple/price?${q}`);
  if (!r.ok) throw new Error(`CoinGecko respondió ${r.status}`);
  const j = (await r.json()) as Record<string, { eur?: number; eur_24h_change?: number }>;
  return Object.fromEntries(
    Object.entries(j)
      .filter(([, v]) => typeof v.eur === 'number')
      .map(([k, v]) => [k, { eur: v.eur!, change24h: v.eur_24h_change }]),
  );
}
