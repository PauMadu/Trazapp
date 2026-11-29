// Ilustraciones SVG ligeras que hacen de "fotos de obra" en la demo (sin red).
const svg = (body: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">${body}</svg>`,
  )}`;

const tiles = (() => {
  let r = '<rect width="400" height="400" fill="#9ca3af"/>';
  for (let y = 0; y < 400; y += 100)
    for (let x = 0; x < 400; x += 100)
      r += `<rect x="${x + 2}" y="${y + 2}" width="96" height="96" fill="${(x + y) % 200 ? '#d1d5db' : '#cbd5e1'}"/>`;
  return r + '<rect x="60" y="250" width="280" height="150" rx="6" fill="#f8fafc" stroke="#94a3b8" stroke-width="4"/><circle cx="200" cy="330" r="10" fill="#64748b"/>';
})();

const paint =
  '<rect width="400" height="400" fill="#f1f5f9"/><rect y="300" width="400" height="100" fill="#a16207"/>' +
  '<rect x="40" y="60" width="150" height="110" fill="#e2e8f0" stroke="#cbd5e1" stroke-width="6"/>' +
  '<rect x="250" y="190" width="60" height="110" fill="#cbd5e1"/><rect x="0" y="295" width="400" height="8" fill="#e2e8f0"/>';

const panel =
  '<rect width="400" height="400" fill="#e5e7eb"/><rect x="70" y="50" width="260" height="300" rx="10" fill="#f8fafc" stroke="#475569" stroke-width="6"/>' +
  Array.from({ length: 8 }, (_, i) => `<rect x="${95 + i * 28}" y="120" width="22" height="70" rx="3" fill="${i < 2 ? '#2563eb' : '#334155'}"/>`).join('') +
  Array.from({ length: 8 }, (_, i) => `<rect x="${95 + i * 28}" y="230" width="22" height="70" rx="3" fill="#334155"/>`).join('');

const heater =
  '<rect width="400" height="400" fill="#e2e8f0"/><rect x="130" y="40" width="140" height="260" rx="60" fill="#f8fafc" stroke="#94a3b8" stroke-width="5"/>' +
  '<circle cx="200" cy="240" r="14" fill="#ef4444"/><path d="M175 300v60M225 300v60" stroke="#64748b" stroke-width="10"/>';

export const DEMO_PHOTOS = {
  bathroom: svg(tiles),
  paint: svg(paint),
  panel: svg(panel),
  heater: svg(heater),
};
