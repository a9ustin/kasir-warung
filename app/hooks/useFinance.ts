'use client';
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../supabase';
import type { CashClosing, Expense } from '../types';
import type { ToastFn } from './useToast';

const WINDOW_DAYS = 60;

/** Pengeluaran + riwayat tutup kasir. */
export function useFinance(toast: ToastFn) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [closings, setClosings] = useState<CashClosing[]>([]);

  const fetchAll = useCallback(async () => {
    const since = new Date(Date.now() - WINDOW_DAYS * 86400000).toISOString();
    const [e, c] = await Promise.all([
      supabase.from('expenses').select('*').gte('spent_at', since).order('spent_at', { ascending: false }),
      supabase.from('cash_closings').select('*').order('closed_at', { ascending: false }).limit(10),
    ]);
    if (e.data) setExpenses(e.data);
    if (c.data) setClosings(c.data);
  }, []);
  useEffect(() => { fetchAll(); }, [fetchAll]);

  const fail = (error: unknown) => {
    console.error(error);
    toast(navigator.onLine ? 'Gagal menyimpan. Sudah jalankan SQL terbaru?' : 'Sedang offline ❌');
    return false;
  };

  const addExpense = async (e: { name: string; amount: number; paid_with: Expense['paid_with'] }) => {
    const { data, error } = await supabase.from('expenses').insert([e]).select();
    if (error || !data) return fail(error);
    setExpenses(prev => [data[0], ...prev]);
    return true;
  };

  const deleteExpense = async (id: string) => {
    const { error } = await supabase.from('expenses').delete().eq('id', id);
    if (error) return fail(error);
    setExpenses(prev => prev.filter(x => x.id !== id));
    return true;
  };

  const saveClosing = async (c: Omit<CashClosing, 'id' | 'closed_at'>) => {
    const { data, error } = await supabase.from('cash_closings').insert([c]).select();
    if (error || !data) return fail(error);
    setClosings(prev => [data[0], ...prev].slice(0, 10));
    return true;
  };

  return { expenses, closings, addExpense, deleteExpense, saveClosing };
}
