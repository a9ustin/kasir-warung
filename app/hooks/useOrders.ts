'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../supabase';
import type { Order, PaymentMethod } from '../types';

/** Hanya memuat pesanan 60 hari terakhir (+ yang masih berjalan / belum lunas / terjadwal), supaya tetap ringan. */
export const ORDER_WINDOW_DAYS = 60;

/** Daftar order + realtime + aksi di tab Dapur. Setiap aksi dibatalkan (rollback) kalau gagal dikirim. */
export function useOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const ref = useRef<Order[]>([]);
  useEffect(() => { ref.current = orders; }, [orders]);

  const fetchOrders = useCallback(async () => {
    const since = new Date(Date.now() - ORDER_WINDOW_DAYS * 86400000).toISOString();
    const yesterday = new Date(Date.now() - 86400000).toISOString();
    let res = await supabase.from('orders').select('*')
      .or(`created_at.gte.${since},pickup_at.gte.${yesterday},status.in.("To Do","In Progress"),payment_method.in.("Belum Bayar","DP")`)
      .order('created_at', { ascending: false });
    if (res.error) {
      console.error(res.error);
      res = await supabase.from('orders').select('*').gte('created_at', since).order('created_at', { ascending: false });
    }
    if (res.data) setOrders(res.data);
  }, []);

  useEffect(() => {
    fetchOrders();
    let t: ReturnType<typeof setTimeout>;
    const ch = supabase.channel('rt').on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
      clearTimeout(t); t = setTimeout(fetchOrders, 500);
    }).subscribe();
    return () => { supabase.removeChannel(ch); clearTimeout(t); };
  }, [fetchOrders]);

  /** Ubah tampilan dulu, kirim ke server; kalau gagal kembalikan tampilan. Mengembalikan true kalau berhasil. */
  const mutate = async (
    patch: (prev: Order[]) => Order[],
    send: () => PromiseLike<{ error: unknown }>,
  ): Promise<boolean> => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
    const snapshot = ref.current;
    setOrders(patch);
    try {
      const { error } = await send();
      if (error) throw error;
      return true;
    } catch (e) {
      console.error(e);
      setOrders(snapshot);
      return false;
    }
  };

  const updateStatus = (id: string, status: Order['status']) =>
    mutate(p => p.map(o => o.id === id ? { ...o, status } : o), () => supabase.from('orders').update({ status }).eq('id', id));

  const updatePayment = (id: string, payment_method: PaymentMethod) =>
    mutate(p => p.map(o => o.id === id ? { ...o, payment_method } : o), () => supabase.from('orders').update({ payment_method }).eq('id', id));

  /** Batalkan pesanan: tetap tersimpan (bisa dipulihkan), tidak dihitung ke laporan. */
  const cancelOrder = (id: string) => {
    const at = new Date().toISOString();
    return mutate(p => p.map(o => o.id === id ? { ...o, cancelled_at: at } : o), () => supabase.from('orders').update({ cancelled_at: at }).eq('id', id));
  };
  const restoreOrder = (id: string) =>
    mutate(p => p.map(o => o.id === id ? { ...o, cancelled_at: null } : o), () => supabase.from('orders').update({ cancelled_at: null }).eq('id', id));

  const toggleItemDone = async (orderId: string, itemIndex: number): Promise<boolean> => {
    const order = ref.current.find(o => o.id === orderId);
    if (!order) return false;
    const newItems = order.items.map((item, i) => i === itemIndex ? { ...item, isDone: !item.isDone } : item);
    return mutate(p => p.map(o => o.id === orderId ? { ...o, items: newItems } : o), () => supabase.from('orders').update({ items: newItems }).eq('id', orderId));
  };

  return { orders, fetchOrders, updateStatus, updatePayment, cancelOrder, restoreOrder, toggleItemDone };
}
