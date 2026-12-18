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
