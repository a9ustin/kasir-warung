import { supabase } from '../supabase';

type ErrLike = { message?: string; code?: string } | null | undefined;

/** Error karena tidak ada internet (bukan karena data salah). */
export function isNetworkError(e: ErrLike | unknown): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  const m = String((e as ErrLike)?.message ?? e ?? '');
  return /failed to fetch|networkerror|load failed|network request failed|fetch failed/i.test(m);
}

/**
 * Simpan order (baru kalau editId kosong, update kalau ada).
 * Kolom opsional yang belum dibuat di Supabase (PGRST204) dibuang lalu dicoba lagi,
 * jadi order tetap masuk walau SQL terbaru belum dijalankan. Nama kolom yang dibuang dikembalikan di `dropped`.
 */
export async function saveOrder(payload: Record<string, unknown>, editId?: string | null) {
  let body = { ...payload };
  const dropped: string[] = [];
  for (let i = 0; i < 8; i++) {
    const { error } = editId
      ? await supabase.from('orders').update(body).eq('id', editId)
      : await supabase.from('orders').insert([body]);
    if (!error) return { error: null, dropped };
    // id yang sama sudah pernah masuk (pengiriman ulang) → anggap sukses
    if (!editId && error.code === '23505') return { error: null, dropped };
    const missing = /Could not find the '([^']+)' column/.exec(error.message ?? '')?.[1];
    if (missing && missing in body) {
      const { [missing]: _drop, ...rest } = body; void _drop;
      body = rest; dropped.push(missing); continue;
    }
    // id bukan uuid → kirim tanpa id
    if (!editId && error.code === '22P02' && 'id' in body) {
      const { id: _id, ...rest } = body; void _id;
      body = rest; continue;
    }
    return { error, dropped };
  }
  return { error: new Error('Gagal menyimpan setelah beberapa percobaan'), dropped };
}
