'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { isNetworkError, saveOrder } from '../lib/orders-api';
import { loadOutbox, saveOutbox, type Pending } from '../lib/outbox';

/** Antrean pesanan offline: disimpan di HP, dikirim otomatis begitu internet kembali. */
export function useOutbox(onSynced: () => void) {
  const [pending, setPending] = useState<Pending[]>([]);
  const [online, setOnline] = useState(true);
  const busy = useRef(false);
  const onSyncedRef = useRef(onSynced);
  useEffect(() => { onSyncedRef.current = onSynced; });

  const flush = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      let list = loadOutbox();
      let sent = 0;
      for (const p of list) {
        const { error } = await saveOrder(p.payload);
        if (!error) {
          list = list.filter(x => x.id !== p.id);
          saveOutbox(list); setPending(list); sent++;
          continue;
        }
        if (isNetworkError(error)) break; // masih offline, coba lagi nanti
        // gagal karena sebab lain: tetap disimpan, jangan sampai hilang
        p.lastError = (error as { message?: string }).message ?? 'Gagal';
        saveOutbox(list); setPending([...list]);
      }
      if (sent > 0) onSyncedRef.current();
    } finally { busy.current = false; }
  }, []);

  useEffect(() => {
    setPending(loadOutbox());
    setOnline(navigator.onLine);
    const on = () => { setOnline(true); flush(); };
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    flush();
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, [flush]);

  // selama masih ada yang menunggu, coba kirim lagi tiap 20 detik
  useEffect(() => {
    if (pending.length === 0) return;
    const t = setInterval(flush, 20000);
    return () => clearInterval(t);
  }, [pending.length, flush]);

  /** Simpan order baru ke antrean. Mengembalikan id order. */
  const enqueue = (payload: Record<string, unknown>, name: string, total: number, existingId?: string) => {
    const id = existingId ?? (payload.id as string | undefined) ?? crypto.randomUUID();
    const item: Pending = {
      id, name, total, queuedAt: new Date().toISOString(),
      payload: { ...payload, id, created_at: (payload.created_at as string | undefined) ?? new Date().toISOString() },
    };
    const list = [...loadOutbox(), item];
    saveOutbox(list); setPending(list);
    return id;
  };

  return { pending, online, flush, enqueue };
}
