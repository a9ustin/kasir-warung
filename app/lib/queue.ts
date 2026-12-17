import type { Order } from '../types';

type Dated = Pick<Order, 'pickup_at' | 'created_at'> & { queue_no?: number | null };

const eff = (o: Dated) => new Date(o.pickup_at ?? o.created_at);
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

/**
 * Nomor antrean berikutnya untuk hari `forDate` (hari ambil kalau pesanan terjadwal).
 * Pesanan yang dibatalkan tetap dihitung supaya nomornya tidak dipakai ulang.
 */
export function nextQueueNo(orders: Dated[], pending: Dated[], forDate: Date): number {
  let max = 0;
  for (const o of [...orders, ...pending]) {
    if (o.queue_no && sameDay(eff(o), forDate)) max = Math.max(max, o.queue_no);
  }
  return max + 1;
}
