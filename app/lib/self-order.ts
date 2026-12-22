import { supabase } from '../supabase';

/** Meja yang punya QR. `code` dipakai di alamat (?meja=kursi-1), `label` dikirim ke server. */
export const TABLES = [
  { code: 'kursi-1', label: 'Kursi 1' }, { code: 'kursi-2', label: 'Kursi 2' }, { code: 'kursi-3', label: 'Kursi 3' },
  { code: 'lesehan-1', label: 'Lesehan 1' }, { code: 'lesehan-2', label: 'Lesehan 2' }, { code: 'lesehan-3', label: 'Lesehan 3' },
  { code: 'lesehan-4', label: 'Lesehan 4' }, { code: 'lesehan-5', label: 'Lesehan 5' },
  { code: 'kasir', label: 'Kasir' },
] as const;
export type TableDef = (typeof TABLES)[number];
export const tableByCode = (code: string | null | undefined) => TABLES.find(t => t.code === (code ?? '').toLowerCase()) ?? null;
export const tableByLabel = (label: string | null | undefined) => TABLES.find(t => t.label === label) ?? null;

export type SoVariant = { group_id: string; group_name?: string; option_name: string; price_add?: number };
/** Satu baris pesanan masuk (disimpan di incoming_orders.items). */
export type SoItem = {
  menu_id?: string; name: string; category?: string; qty: number;
  price?: number | null; unit?: number | null; note: string; takeaway: boolean;
  custom?: boolean; variants?: SoVariant[]; rejected?: boolean;
};
export type IncomingStatus = 'pending' | 'accepted' | 'rejected' | 'done';
export type Incoming = {
  id: string; created_at: string; source: 'MEJA' | 'KASIR'; table_code: string; service: 'DINE' | 'PICKUP';
  customer_name: string; note: string; items: SoItem[]; total: number; has_custom: boolean;
  status: IncomingStatus; order_id: string | null; add_to: string | null; client_token: string;
};

export type TableStateKind = 'free' | 'mine' | 'busy' | 'closed';
export type SoState = {
  open: boolean; manual_off: boolean; open_hour: number; close_hour: number;
  /** Dalam jam buka (tidak peduli tombol OFF). open_time / close_time = 'HH:MM'. */
  in_hours?: boolean; open_time?: string; close_time?: string;
  /** free = boleh pesan, mine = HP ini yang sedang memesan, busy = dipakai HP lain, closed = menunggu dibuka kasir. */
  table_state?: TableStateKind; blocked?: boolean; strict?: boolean;
};
export type Phase = 'pending' | 'queued' | 'cooking' | 'ready' | 'done' | 'rejected' | 'gone';
export type SoStatus = {
  phase: Phase; source?: 'MEJA' | 'KASIR'; table?: string; service?: string; items?: SoItem[]; total?: number;
  queue_no?: number | null; payment?: string; dp_amount?: number; has_custom?: boolean; created_at?: string;
  adds?: { status: IncomingStatus; created_at: string; items: SoItem[] }[];
};

/** Kode unik HP ini (bukan data pribadi). Dipakai supaya hanya pemilik pesanan yang bisa melihat statusnya. */
/** '19:00' → '19.00' */
export const dotTime = (t: string) => t.replace(':', '.');

export function clientToken(): string {
  try {
    let t = localStorage.getItem('kbsToken');
    if (!t) { t = crypto.randomUUID(); localStorage.setItem('kbsToken', t); }
    return t;
  } catch { return 'tmp-' + Math.random().toString(36).slice(2) + Date.now().toString(36); }
}

export async function fetchSoState(): Promise<SoState | null> {
  const { data, error } = await supabase.rpc('self_order_state');
  if (error || !data) return null;
  return data as SoState;
}

/** Status buka/tutup + status meja untuk HP ini. Kalau SQL terbaru belum dijalankan, jatuh ke status buka/tutup biasa. */
export async function fetchTableState(tableLabel: string): Promise<SoState | null> {
  const { data, error } = await supabase.rpc('table_state', { p_table: tableLabel, p_token: clientToken() });
  if (error || !data) return fetchSoState();
  return data as SoState;
}

export type CartPayloadItem =
  | { menu_id: string; qty: number; note: string; takeaway: boolean; variants: { group_id: string; option_name: string }[] }
  | { custom: true; name: string; qty: number; note: string; takeaway: boolean };

export async function placeOrder(a: { table: string; service: 'DINE' | 'PICKUP'; name: string; note: string; items: CartPayloadItem[]; addTo?: string | null }) {
  const { data, error } = await supabase.rpc('place_order', {
    p_table: a.table, p_service: a.service, p_name: a.name, p_note: a.note, p_items: a.items,
    p_token: clientToken(), p_add_to: a.addTo ?? null,
  });
  if (error) {
    const m = error.message || '';
    const net = /failed to fetch|network|load failed/i.test(m);
    return { id: null as string | null, error: net ? 'Tidak ada koneksi internet. Coba lagi ya.' : m.replace(/^.*?ERROR:\s*/, '') || 'Gagal mengirim pesanan.' };
  }
  return { id: data as string, error: null as string | null };
}

export async function fetchStatus(id: string): Promise<SoStatus | null> {
  const { data, error } = await supabase.rpc('order_status', { p_id: id, p_token: clientToken() });
  if (error || !data) return null;
  return data as SoStatus;
}

/** Pesanan aktif di HP ini (disimpan supaya tetap terlihat kalau halaman dimuat ulang). */
export type ActiveOrder = { id: string; table: string; at: number };
const ACTIVE_KEY = 'kbsActive';
export const loadActive = (): ActiveOrder | null => {
  try {
    const a = JSON.parse(localStorage.getItem(ACTIVE_KEY) || 'null') as ActiveOrder | null;
    return a && Date.now() - a.at < 8 * 3600000 ? a : null;
  } catch { return null; }
};
export const saveActive = (a: ActiveOrder | null) => {
  try { a ? localStorage.setItem(ACTIVE_KEY, JSON.stringify(a)) : localStorage.removeItem(ACTIVE_KEY); } catch { /* abaikan */ }
};

/** Meja dari alamat (?meja=...), diingat 2 jam supaya tetap ada setelah muat ulang. */
export function detectTable(): TableDef | null {
  try {
    const fromUrl = tableByCode(new URLSearchParams(window.location.search).get('meja'));
    if (fromUrl) { localStorage.setItem('kbsTable', JSON.stringify({ code: fromUrl.code, at: Date.now() })); return fromUrl; }
    const saved = JSON.parse(localStorage.getItem('kbsTable') || 'null') as { code: string; at: number } | null;
    if (saved && Date.now() - saved.at < 2 * 3600000) return tableByCode(saved.code);
  } catch { /* abaikan */ }
  return null;
}
