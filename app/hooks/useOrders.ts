'use client';
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../supabase';
import type { Order, PaymentMethod } from '../types';

/** Daftar order + realtime + aksi di tab Dapur. */
export function useOrders() {
  const [orders, setOrders] = useState<Order[]>([]);

  const fetchOrders = useCallback(async () => {
    const { data } = await supabase.from('orders').select('*').order('created_at', { ascending: false });
    if (data) setOrders(data);
  }, []);

  useEffect(() => {
    fetchOrders();
    let t: ReturnType<typeof setTimeout>;
    const ch = supabase.channel('rt').on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
      clearTimeout(t); t = setTimeout(fetchOrders, 500);
    }).subscribe();
    return () => { supabase.removeChannel(ch); clearTimeout(t); };
  }, [fetchOrders]);

  const updateStatus = async (id: string, status: Order['status']) => {
    setOrders(prev => prev.map(o => o.id === id ? { ...o, status } : o));
    await supabase.from('orders').update({ status }).eq('id', id);
  };

  const updatePayment = async (id: string, payment_method: PaymentMethod) => {
    setOrders(prev => prev.map(o => o.id === id ? { ...o, payment_method } : o));
    await supabase.from('orders').update({ payment_method }).eq('id', id);
  };

  const deleteOrder = async (id: string) => {
    setOrders(prev => prev.filter(o => o.id !== id));
    await supabase.from('orders').delete().eq('id', id);
  };

  /** return false kalau gagal (sudah di-rollback). */
  const toggleItemDone = async (orderId: string, itemIndex: number): Promise<boolean> => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return false;
    const newItems = order.items.map((item, i) => i === itemIndex ? { ...item, isDone: !item.isDone } : item);
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, items: newItems } : o));
    const { error } = await supabase.from('orders').update({ items: newItems }).eq('id', orderId);
    if (error) {
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, items: order.items } : o));
      return false;
    }
    return true;
  };

  return { orders, fetchOrders, updateStatus, updatePayment, deleteOrder, toggleItemDone };
}
