import type { Account } from '../data/sample';

/** Valor actual en €: unidades × precio en cripto; saldo directo en el resto. */
export const valueOf = (a: Account) => (a.units != null ? a.units * (a.price ?? 0) : a.balance);

/** Aportado, valor y ganancia solo de las cuentas con coste conocido (`invested`). */
export function investmentSummary(accounts: Account[]) {
  const inv = accounts.filter((a) => (a.invested ?? 0) > 0);
  const invested = inv.reduce((s, a) => s + a.invested!, 0);
  const value = inv.reduce((s, a) => s + valueOf(a), 0);
  return { invested, value, gain: value - invested, pct: invested ? ((value - invested) / invested) * 100 : 0 };
}

/** Intereses estimados al año de una cuenta remunerada (TAE en %). */
export const yearlyInterest = (a: Account) => (a.rate ? (valueOf(a) * a.rate) / 100 : 0);

/** Periodo de aportación de una fecha: el plan se carga el día 16, así que antes del 16 sigue el mes anterior. */
export function planPeriod(d: Date) {
  const x = new Date(d.getFullYear(), d.getMonth() - (d.getDate() >= 16 ? 0 : 1), 1);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`;
}
const nextPeriod = (p: string) => {
  const [y, m] = p.split('-').map(Number);
  return planPeriod(new Date(y, m, 16)); // el 16 del mes siguiente
};

/**
 * Aplica los planes mensuales pendientes: suma al fondo y resta de la cuenta de origen (por defecto,
 * la cuenta bancaria remunerada). Un fondo sin `lastPlan` solo se marca al día, sin tocar saldos.
 * Devuelve el mismo array si no hay nada que hacer.
 */
export function applyPlans(accounts: Account[], today = new Date()): Account[] {
  const cur = planPeriod(today);
  const out = accounts.map((a) => ({ ...a }));
  let changed = false;
  for (const a of out) {
    if (!a.monthly) continue;
    if (!a.lastPlan) { a.lastPlan = cur; changed = true; continue; }
    let n = 0;
    for (let p = a.lastPlan; p < cur && n < 24; p = nextPeriod(p)) n++;
    if (!n) continue;
    const from = out.find((x) => x.id === (a.fundedFrom ?? out.find((y) => y.type === 'banco' && y.rate)?.id));
    a.lastPlan = cur;
    changed = true;
    if (!from || from === a) continue;
    a.balance += n * a.monthly;
    a.invested = (a.invested ?? 0) + n * a.monthly;
    from.balance -= n * a.monthly;
  }
  return changed ? out : accounts;
}

/** Cifras redondas (1, 2, 2,5 o 5 × 10ⁿ) para el eje de una gráfica, cubriendo [min, max]. */
export function axisTicks(min: number, max: number): number[] {
  const span = max - min || Math.abs(max) * 0.02 || 1;
  const pow = 10 ** Math.floor(Math.log10(span / 3));
  const step = [1, 2, 2.5, 5, 10].find((m) => m * pow >= span / 3)! * pow;
  const first = Math.floor(min / step);
  const last = Math.max(first + 1, Math.ceil(max / step));
  return Array.from({ length: last - first + 1 }, (_, i) => Math.round((first + i) * step * 100) / 100);
}
