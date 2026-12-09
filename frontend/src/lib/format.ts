import type { OrderStatus } from '../api/types';

const money = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });

export const formatMoney = (value: number) => money.format(value);

export const formatMs = (ms: number) => (ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`);

export const STATUS_LABEL: Record<OrderStatus, string> = {
  CREATED: 'Por confirmar',
  CONFIRMED: 'Confirmado',
  CANCELLED: 'Cancelado',
};

/** Convierte "1,250.50" o "1250,5" en número; null si no es un monto válido. */
export function parseAmount(raw: string): number | null {
  const clean = raw.trim().replace(/[$\s]/g, '');
  if (!clean) return null;
  const normalized = /,\d{1,2}$/.test(clean) && !clean.includes('.')
    ? clean.replace(',', '.')
    : clean.replace(/,/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  return Number(normalized);
}
