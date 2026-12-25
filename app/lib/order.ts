import type { MenuItem } from '../types';

const DEFAULT_ORDER = ['Nasi', 'Ala Carte', 'Snack', 'Minuman', 'Tambahan', 'Rokok', 'Sembako'];

/** Urutan kategori: nomor urut yang diatur kasir (category_order); yang belum diatur ikut urutan bawaan. */
export function orderedCategories(menus: Pick<MenuItem, 'category' | 'category_order'>[]): string[] {
  const best = new Map<string, number>();
  for (const m of menus) best.set(m.category, Math.max(best.get(m.category) ?? 0, m.category_order ?? 0));
  const rank = (c: string) => { const o = best.get(c) ?? 0; return o > 0 ? o : 1e6; };
  const dflt = (c: string) => { const i = DEFAULT_ORDER.indexOf(c); return i === -1 ? 99 : i; };
  return [...best.keys()].sort((a, b) => rank(a) - rank(b) || dflt(a) - dflt(b) || a.localeCompare(b, 'id'));
}

/** Urutan menu dalam satu kategori: nomor urut, lalu nama. */
export const byMenuOrder = (a: MenuItem, b: MenuItem) =>
  (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.name.localeCompare(b.name, 'id');

/** Pindahkan satu elemen dari indeks `from` ke `to`. */
export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = [...list];
  const [x] = next.splice(from, 1);
  next.splice(to, 0, x);
  return next;
}
