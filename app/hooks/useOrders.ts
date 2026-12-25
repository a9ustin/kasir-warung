'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../supabase';
import type { Order, PaymentMethod } from '../types';

/** Hanya memuat pesanan 60 hari terakhir (+ yang masih berjalan / belum lunas / terjadwal), supaya tetap ringan. */
export const ORDER_WINDOW_DAYS = 60;

/**
 * Daftar order + realtime + aksi di tab Dapur.
 * - Tampilan berubah SEKETIKA, lalu dikirim ke server di belakang layar (dibatalkan kalau gagal).
 * - Tulisan ke satu order diurutkan, jadi klik cepat beruntun tidak saling menimpa.
 * - Data dari server (realtime / ambil ulang) tidak boleh menimpa order yang baru saja diubah di sini,
 *   supaya centang / status tidak "loncat balik" sebentar.
 */
export function useOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const ref = useRef<Order[]>([]);
  const commit = (next: Order[]) => { ref.current = next; setOrders(next); };

  const inflight = useRef(new Map<string, number>());   // id → jumlah tulisan yang sedang berjalan
  const lastWrite = useRef(new Map<string, number>());  // id → waktu tulisan terakhir selesai
  const chain = useRef(new Map<string, Promise<unknown>>());
  const writes = useRef(0);                              // total tulisan berjalan
  const lastAny = useRef(0);
  const busy = (id: string) => (inflight.current.get(id) ?? 0) > 0 || Date.now() - (lastWrite.current.get(id) ?? 0) < 3000;

  const fetchOrders = useCallback(async () => {
    const started = Date.now();
    const since = new Date(Date.now() - ORDER_WINDOW_DAYS * 86400000).toISOString();
    const yesterday = new Date(Date.now() - 86400000).toISOString();
    let res = await supabase.from('orders').select('*')
      .or(`created_at.gte.${since},pickup_at.gte.${yesterday},status.in.("To Do","In Progress"),payment_method.in.("Belum Bayar","DP")`)
      .order('created_at', { ascending: false });
    if (res.error) {
      console.error(res.error);
      res = await supabase.from('orders').select('*').gte('created_at', since).order('created_at', { ascending: false });
    }
    if (!res.data) return;
    // ada perubahan lokal selama mengambil data → hasilnya sudah basi, ulangi sebentar lagi
    if (writes.current > 0 || lastAny.current >= started) { setTimeout(fetchOrders, 1500); return; }
    commit(res.data);
  }, []);

  useEffect(() => {
    fetchOrders();
    // Realtime: langsung gabungkan baris yang berubah (tanpa mengambil ulang semua order).
    const ch = supabase.channel('rt').on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, payload => {
      if (payload.eventType === 'DELETE') {
        const id = (payload.old as { id?: string })?.id;
        if (id) commit(ref.current.filter(o => o.id !== id));
        return;
      }
      const row = payload.new as Order;
      if (!row?.id || busy(row.id)) return; // perubahan dari sini sendiri sedang berjalan
      const has = ref.current.some(o => o.id === row.id);
      const next = has ? ref.current.map(o => o.id === row.id ? { ...o, ...row } : o) : [row, ...ref.current];
      commit(has ? next : next.sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? '')));
    }).subscribe();
    // Jaring pengaman: sinkron penuh tiap 2 menit dan saat aplikasi dibuka lagi / internet kembali
    const t = setInterval(() => { if (!document.hidden) fetchOrders(); }, 120000);
    const vis = () => { if (!document.hidden) fetchOrders(); };
    document.addEventListener('visibilitychange', vis);
    window.addEventListener('online', fetchOrders);
    return () => { supabase.removeChannel(ch); clearInterval(t); document.removeEventListener('visibilitychange', vis); window.removeEventListener('online', fetchOrders); };
  }, [fetchOrders]);

  /** Ubah satu order di layar dulu, lalu kirim (berurutan per order). Kalau gagal, kembalikan. */
  const mutate = (
    id: string,
    patch: (o: Order) => Order,
    send: (latest: Order) => PromiseLike<{ error: unknown }>,
  ): Promise<boolean> => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return Promise.resolve(false);
    const prev = ref.current.find(o => o.id === id);
    if (!prev) return Promise.resolve(false);
    commit(ref.current.map(o => o.id === id ? patch(o) : o));
    writes.current++; lastAny.current = Date.now();
    inflight.current.set(id, (inflight.current.get(id) ?? 0) + 1);
    const run = async (): Promise<boolean> => {
      try {
        const latest = ref.current.find(o => o.id === id);
        if (!latest) return false;
        const { error } = await send(latest);
        if (error) throw error;
        return true;
      } catch (e) {
        console.error(e);
        commit(ref.current.map(o => o.id === id ? prev : o));
        return false;
      } finally {
        writes.current--; lastAny.current = Date.now();
        inflight.current.set(id, Math.max(0, (inflight.current.get(id) ?? 1) - 1));
        lastWrite.current.set(id, Date.now());
      }
    };
    const p = (chain.current.get(id) ?? Promise.resolve()).then(run);
    chain.current.set(id, p.catch(() => undefined));
    return p;
  };

  const updateStatus = (id: string, status: Order['status']) =>
    mutate(id, o => ({ ...o, status }), () => supabase.from('orders').update({ status }).eq('id', id));

  const updatePayment = (id: string, payment_method: PaymentMethod) =>
    mutate(id, o => ({ ...o, payment_method }), () => supabase.from('orders').update({ payment_method }).eq('id', id));

  /** Batalkan pesanan: tetap tersimpan (bisa dipulihkan), tidak dihitung ke laporan. */
  const cancelOrder = (id: string) => {
    const at = new Date().toISOString();
    return mutate(id, o => ({ ...o, cancelled_at: at }), () => supabase.from('orders').update({ cancelled_at: at }).eq('id', id));
  };
  const restoreOrder = (id: string) =>
    mutate(id, o => ({ ...o, cancelled_at: null }), () => supabase.from('orders').update({ cancelled_at: null }).eq('id', id));

  /** Centang item di dapur. Yang dikirim selalu daftar item terbaru di layar, jadi klik cepat tidak saling menimpa. */
  const toggleItemDone = (orderId: string, itemIndex: number): Promise<boolean> =>
    mutate(orderId,
      o => ({ ...o, items: o.items.map((item, i) => i === itemIndex ? { ...item, isDone: !item.isDone } : item) }),
      latest => supabase.from('orders').update({ items: latest.items }).eq('id', orderId));

  /** Tampilkan order baru seketika (sebelum terkirim ke server). Panggil fungsi yang dikembalikan setelah kirim selesai: true = berhasil, false = tarik lagi dari layar. */
  const addLocal = (o: Order) => {
    writes.current++; lastAny.current = Date.now();
    commit([o, ...ref.current.filter(x => x.id !== o.id)]);
    return (ok: boolean) => {
      writes.current--; lastAny.current = Date.now(); lastWrite.current.set(o.id, Date.now());
      if (!ok) commit(ref.current.filter(x => x.id !== o.id));
    };
  };

  return { orders, fetchOrders, updateStatus, updatePayment, cancelOrder, restoreOrder, toggleItemDone, addLocal };
}
