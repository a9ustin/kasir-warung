import type { CartItem, SelectedVariant } from '../types';
import { makeCartKey } from './format';
import type { Incoming, SoItem } from './self-order';

/** Hasil edit kasir untuk satu item pesanan masuk. */
export type ItemEdit = { qty: number; unit: number | null; rejected: boolean };

export const initEdits = (items: SoItem[]): ItemEdit[] =>
  items.map(i => ({ qty: i.qty, unit: i.unit ?? null, rejected: !!i.rejected }));

/** Item setelah diedit kasir (disimpan kembali di incoming_orders.items, termasuk yang ditolak). */
export const applyEdits = (items: SoItem[], edits: ItemEdit[]): SoItem[] =>
  items.map((it, i) => ({ ...it, qty: edits[i].qty, unit: edits[i].unit, rejected: edits[i].rejected }));

export const sumItems = (items: SoItem[]) =>
  items.reduce((s, i) => (i.rejected ? s : s + (i.unit ?? 0) * i.qty), 0);

/** Item custom yang belum diberi harga oleh kasir. */
export const unpricedCustom = (items: SoItem[]) => items.filter(i => !i.rejected && i.custom && !(i.unit && i.unit > 0));

/** Ubah item pesanan masuk (yang tidak ditolak) menjadi item keranjang kasir. */
export function toCartItems(items: SoItem[]): CartItem[] {
  return items.filter(i => !i.rejected).map(it => {
    const orderType = it.takeaway ? 'Take Away' as const : 'Dine In' as const;
    const unit = Number(it.unit ?? 0);
    const sv: SelectedVariant[] = (it.variants ?? []).map(v => ({
      group_id: v.group_id, group_name: v.group_name ?? '', option_name: v.option_name, price_add: v.price_add ?? 0,
    }));
    if (it.custom) {
      const key = `custom-${crypto.randomUUID()}`;
      return {
        cartKey: key, id: key, name: it.name, price: unit, category: 'Dadakan', qty: it.qty, note: it.note ?? '', isDone: false,
        isCustom: true, orderType, selectedVariants: [], finalPrice: unit,
      };
    }
    const id = it.menu_id ?? `x-${crypto.randomUUID()}`;
    const base = makeCartKey(id, orderType, sv);
    return {
      cartKey: base, id, name: it.name, price: it.price ?? unit, category: it.category ?? '', qty: it.qty, note: it.note ?? '', isDone: false,
      orderType, selectedVariants: sv, finalPrice: unit,
    };
  });
}

/** Nama pemesan yang tampil di Dapur: "Kursi 1 · Budi". */
export const orderName = (inc: Pick<Incoming, 'table_code' | 'customer_name' | 'service'>) => {
  const n = inc.customer_name.trim();
  if (inc.table_code === 'Kasir') return n || (inc.service === 'PICKUP' ? 'Kasir · Pick Up' : 'Kasir');
  return n ? `${inc.table_code} · ${n}` : inc.table_code;
};

/** Gabungkan item baru ke item pesanan yang sudah ada (item sama dijumlahkan). */
export function mergeCartItems(existing: CartItem[], added: CartItem[]): CartItem[] {
  const out = existing.map(i => ({ ...i }));
  for (const a of added) {
    const j = out.findIndex(x => !a.isCustom && x.cartKey === a.cartKey && x.finalPrice === a.finalPrice && !x.isDone);
    if (j === -1) out.push(a); else out[j] = { ...out[j], qty: Number(out[j].qty) + Number(a.qty) };
  }
  return out;
}
