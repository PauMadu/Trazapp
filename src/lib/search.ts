/** Búsqueda tolerante: ignora mayúsculas y tildes ("silicona" encuentra "Silicona", "porcelanico" → "Porcelánico"). */
export const normalize = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

export function matches(query: string, ...fields: (string | null | undefined)[]): boolean {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;
  const haystack = normalize(fields.filter(Boolean).join(' '));
  return terms.every((t) => haystack.includes(t));
}
