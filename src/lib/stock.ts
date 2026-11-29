import type { InventoryItem } from '../types/database';

/** Alerta de reposición: stock igual o inferior al mínimo configurado. */
export const isLowStock = (item: Pick<InventoryItem, 'quantity' | 'min_stock_alert'>) =>
  item.quantity <= item.min_stock_alert;
