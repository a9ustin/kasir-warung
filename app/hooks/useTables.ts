'use client';
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { slugify, type TableDef } from '../lib/self-order';

export type DiningTable = TableDef & { sort_order: number; active: boolean };

/** Daftar meja (tabel dining_tables). Hanya dipakai di sisi kasir (sudah login). */
export function useTables() {
  const [all, setAll] = useState<DiningTable[]>([]);
  const [ready, setReady] = useState(false);
  const [missing, setMissing] = useState(false); // SQL belum dijalankan

  const refresh = useCallback(async () => {
    const { data, error } = await supabase.from('dining_tables').select('code,label,sort_order,active').order('sort_order').order('label');
    if (error) { setMissing(true); setReady(true); return; }
    setMissing(false); setAll((data ?? []) as DiningTable[]); setReady(true);
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  /** Tambah meja. Mengembalikan pesan kesalahan, atau null kalau berhasil. */
  const add = async (rawLabel: string): Promise<string | null> => {
    const label = rawLabel.trim().replace(/\s+/g, ' ').slice(0, 24);
    if (!label) return 'Nama meja belum diisi';
    if (label.toLowerCase() === 'kasir') return 'Nama "Kasir" sudah dipakai QR kasir';
    if (all.some(t => t.label.toLowerCase() === label.toLowerCase())) return `Meja "${label}" sudah ada`;
    let base = slugify(label) || 'meja', code = base, n = 2;
    while (all.some(t => t.code === code) || code === 'kasir') code = `${base}-${n++}`;
    const sort = Math.max(0, ...all.map(t => t.sort_order)) + 1;
    const { error } = await supabase.from('dining_tables').insert({ code, label, sort_order: sort, active: true });
    if (error) return 'Gagal menyimpan meja. Cek koneksi.';
    await refresh(); return null;
  };

  /** Ganti nama. Pesanan/meja terbuka yang sedang berjalan ikut diganti supaya tidak hilang. */
  const rename = async (code: string, rawLabel: string): Promise<string | null> => {
    const cur = all.find(t => t.code === code); if (!cur) return 'Meja tidak ditemukan';
    const label = rawLabel.trim().replace(/\s+/g, ' ').slice(0, 24);
    if (!label) return 'Nama meja belum diisi';
    if (label === cur.label) return null;
    if (label.toLowerCase() === 'kasir') return 'Nama "Kasir" sudah dipakai QR kasir';
    if (all.some(t => t.code !== code && t.label.toLowerCase() === label.toLowerCase())) return `Meja "${label}" sudah ada`;
    const { error } = await supabase.from('dining_tables').update({ label }).eq('code', code);
    if (error) return 'Gagal mengganti nama.';
    await supabase.from('opened_tables').update({ table_code: label }).eq('table_code', cur.label);
    await supabase.from('incoming_orders').update({ table_code: label }).eq('table_code', cur.label).in('status', ['pending', 'accepted']);
    await refresh(); return null;
  };

  const setActive = async (code: string, active: boolean): Promise<boolean> => {
    const { error } = await supabase.from('dining_tables').update({ active }).eq('code', code);
    if (!error) await refresh();
    return !error;
  };

  const remove = async (code: string): Promise<boolean> => {
    const { error } = await supabase.from('dining_tables').delete().eq('code', code);
    if (!error) await refresh();
    return !error;
  };

  const active = all.filter(t => t.active);
  return { all, active, ready, missing, add, rename, setActive, remove, refresh };
}
export type TablesApi = ReturnType<typeof useTables>;
