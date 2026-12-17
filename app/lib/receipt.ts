import type { CartItem, Order } from '../types';
import type { PrintData } from './escpos-print';
import { variantLabel } from './format';
import { dpOf } from './payment';

/** Ubah item keranjang jadi baris struk (nama + varian, harga satuan final). */
export const toPrintItems = (items: CartItem[]): PrintData['items'] =>
  items.map(c => {
    const v = variantLabel(c.selectedVariants);
    return {
      name: v ? `${c.name} (${v})` : c.name,
      qty: Number(c.qty) || 1,
      price: c.finalPrice ?? c.price,
      orderType: c.orderType,
      note: c.note,
    };
  });

/** Data struk dari order yang sudah tersimpan (Dapur / Rekap). */
export function orderToPrintData(order: Order, cashGiven = 0): PrintData {
  const dp = dpOf(order);
  return {
    created_at: order.created_at,
    customer_name: order.customer_name,
    payment_method: order.payment_method,
    order_note: order.order_note,
    items: toPrintItems(order.items),
    total: order.total,
    cash_given: cashGiven,
    pickup_at: order.pickup_at ?? null,
    queue_no: order.queue_no ?? null,
    ...(order.is_dine_in ? { is_dine_in: true } : {}),
    ...(order.is_delivery ? { is_delivery: true, delivery_address: order.delivery_address ?? null, delivery_fee: Number(order.delivery_fee) || 0 } : {}),
    ...(dp > 0 ? { dp_amount: dp, dp_method: order.dp_method ?? 'Cash' } : {}),
  };
}
