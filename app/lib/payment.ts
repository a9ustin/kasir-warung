import type { Order, PaidMethod } from '../types';

type PayInfo = Pick<Order, 'total' | 'payment_method' | 'dp_amount' | 'dp_method'>;

/** DP yang sudah masuk (0 kalau belum bayar sama sekali). */
export function dpOf(o: PayInfo): number {
  if (o.payment_method === 'Belum Bayar') return 0;
  return Math.min(Math.max(Number(o.dp_amount) || 0, 0), o.total);
}

/** Bagian yang dibayar di luar DP: untuk status DP = sisa tagihan, untuk lunas = pelunasannya. */
export const remainderOf = (o: PayInfo) => o.total - dpOf(o);

/** Sisa tagihan yang belum masuk (Belum Bayar = semua, DP = total - DP, lunas = 0). */
export function outstandingOf(o: PayInfo): number {
  if (o.payment_method === 'Belum Bayar') return o.total;
  if (o.payment_method === 'DP') return o.total - dpOf(o);
  return 0;
}

export type Breakdown = { cash: number; mandiri: number; gopay: number };

/** Uang yang benar-benar sudah masuk, dipisah per metode (DP dan pelunasan bisa beda metode). */
export function paidBreakdown(o: PayInfo): Breakdown {
  const b: Breakdown = { cash: 0, mandiri: 0, gopay: 0 };
  if (o.payment_method === 'Belum Bayar') return b;
  const add = (m: PaidMethod | string | null | undefined, v: number) => {
    if (v <= 0) return;
    if (m === 'QRIS Mandiri') b.mandiri += v;
    else if (m === 'QRIS Gopay') b.gopay += v;
    else b.cash += v;
  };
  const dp = dpOf(o);
  add(o.dp_method, dp);
  if (o.payment_method !== 'DP') add(o.payment_method, o.total - dp);
  return b;
}
