import type { SoItem, SoVariant } from '../lib/self-order';

/** Satu baris keranjang pelanggan. Harga di sini hanya perkiraan; harga resmi dihitung server saat pesanan dikirim. */
export type CartLine = {
  key: string; menu_id?: string; name: string; custom?: boolean;
  qty: number; note: string; takeaway: boolean; variants: SoVariant[]; unit: number | null;
};

export const lineKey = (menuId: string, variants: SoVariant[], takeaway: boolean, note: string) =>
  `${menuId}|${variants.map(v => `${v.group_id}:${v.option_name}`).sort().join(',')}|${takeaway ? 'B' : 'D'}|${note.trim().toLowerCase()}`;

export const estimate = (lines: CartLine[]) => ({
  total: lines.reduce((s, l) => s + (l.unit ?? 0) * l.qty, 0),
  hasCustom: lines.some(l => l.custom),
  count: lines.reduce((s, l) => s + l.qty, 0),
});

const CART_KEY = 'kbsCart';
/** Keranjang yang tidak disentuh selama ini dibuang, supaya tidak ada sisa pesanan lama saat menu dibuka lagi. */
const CART_TTL = 3 * 3600000;
export const loadCart = (): CartLine[] => {
  try {
    const v = JSON.parse(localStorage.getItem(CART_KEY) || 'null');
    // format lama (hanya daftar, tanpa waktu) dianggap sudah basi
    if (!v || Array.isArray(v) || !Array.isArray(v.lines) || Date.now() - Number(v.at) > CART_TTL) { localStorage.removeItem(CART_KEY); return []; }
    return (v.lines as CartLine[]).slice(0, 30);
  } catch { return []; }
};
export const saveCart = (lines: CartLine[]) => {
  try { lines.length ? localStorage.setItem(CART_KEY, JSON.stringify({ at: Date.now(), lines })) : localStorage.removeItem(CART_KEY); } catch { /* abaikan */ }
};

export const itemVariantText = (it: Pick<SoItem, 'variants'>) => (it.variants ?? []).map(v => v.option_name).join(', ');
