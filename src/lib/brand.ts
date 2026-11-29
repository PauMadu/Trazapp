// Marca blanca: el color corporativo se inyecta como variables CSS que Tailwind
// expone como `bg-brand`, `text-brand-ink`, etc. (ver index.css).

const DEFAULT_COLOR = '#2563EB';

function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const toHex = (rgb: [number, number, number]) =>
  '#' + rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('');

function luminance([r, g, b]: [number, number, number]): number {
  const f = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

export interface BrandPalette {
  brand: string; // color corporativo tal cual
  fg: string; // texto legible SOBRE el color (blanco o casi negro)
  ink: string; // versión oscurecida para texto/iconos sobre fondo blanco (≥ 4.5:1)
}

export function buildPalette(color: string | null | undefined): BrandPalette {
  const rgb = hexToRgb(color ?? '') ?? hexToRgb(DEFAULT_COLOR)!;
  const brand = toHex(rgb);
  const L = luminance(rgb);
  const fg = contrast(L, 1) >= contrast(L, luminance([15, 23, 42])) ? '#ffffff' : '#0f172a';

  // Oscurece hasta cumplir WCAG AA sobre blanco (colores claros como amarillo).
  let ink = rgb;
  for (let i = 0; i < 20 && contrast(luminance(ink), 1) < 4.5; i++) {
    ink = ink.map((c) => c * 0.88) as [number, number, number];
  }
  return { brand, fg, ink: toHex(ink) };
}

export function applyBrand(color: string | null | undefined, title?: string) {
  const p = buildPalette(color);
  const root = document.documentElement.style;
  root.setProperty('--brand', p.brand);
  root.setProperty('--brand-fg', p.fg);
  root.setProperty('--brand-ink', p.ink);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', p.brand);
  if (title) document.title = title;
}

export function initials(name: string): string {
  return name
    .replace(/\b(S\.?L\.?U?|S\.?A\.?|S\.?C\.?)\b\.?/gi, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
}
