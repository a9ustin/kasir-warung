import type { CartItem, SelectedVariant } from '../types';

export const rp = (n: number) => `Rp ${n.toLocaleString('id-ID')}`;

/** Selisih harga varian: +Rp 2.000, −Rp 1.000, atau Gratis. */
export const priceDelta = (n: number) => (n > 0 ? `+Rp ${n.toLocaleString('id-ID')}` : n < 0 ? `−Rp ${Math.abs(n).toLocaleString('id-ID')}` : 'Gratis');

export function makeCartKey(menuId: string, orderType: string, variants: SelectedVariant[]) {
  return `${menuId}__${orderType}__${variants.map(v => `${v.group_id}:${v.option_name}`).sort().join('|')}`;
}

export const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();

export const variantLabel = (v?: SelectedVariant[]) => (v && v.length ? v.map(x => x.option_name).join(', ') : '');

/** Harga satuan (sudah termasuk varian / hasil edit kasir). */
export const unitPrice = (it: CartItem) => it.finalPrice ?? it.price;
