'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../supabase';
import { applyEdits, mergeCartItems, orderName, sumItems, toCartItems, type ItemEdit } from '../lib/incoming';
import { saveOrder } from '../lib/orders-api';
import type { Incoming, SoItem } from '../lib/self-order';
import type { CartItem, Order, PaidMethod } from '../types';

function chime(ctx: AudioContext) {
  const t = ctx.currentTime;
  [880, 1175, 1480].forEach((f, i) => {
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t + i * 0.2);
    g.gain.exponentialRampToValueAtTime(0.4, t + i * 0.2 + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.2 + 0.45);
    o.connect(g); g.connect(ctx.destination);
    o.start(t + i * 0.2); o.stop(t + i * 0.2 + 0.5);
  });
}

export type Hours = { open: string; close: string; closeToday: string | null };
export type BlockedClient = { client_token: string; blocked_at: string; note: string };
export type AcceptResult = { ok: true; queueNo?: number | null } | { ok: false; msg: string };

/**
 * Pesanan masuk dari HP pelanggan: daftar, realtime, bunyi + judul tab, layar tetap menyala,
 * tombol ON/OFF, dan aksi terima / tolak / selesai.
 */
export function useIncoming() {
  const [rows, setRows] = useState<Incoming[]>([]);
  const [available, setAvailable] = useState(true);
  const [manualOff, setManualOffState] = useState(false);
  const [strict, setStrictState] = useState(false);
  const [kasirOff, setKasirOffState] = useState(false);
  const [hours, setHours] = useState<Hours>({ open: '07:00', close: '19:00', closeToday: null });
  const [opened, setOpened] = useState<string[]>([]);
  const [blocked, setBlocked] = useState<BlockedClient[]>([]);
  const [soundReady, setSoundReady] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const seen = useRef<Set<string> | null>(null);

  const fetchRows = useCallback(async () => {
    const since = new Date(Date.now() - 24 * 3600000).toISOString();
    const { data, error } = await supabase.from('incoming_orders').select('*')
      .in('status', ['pending', 'accepted']).gte('created_at', since).order('created_at', { ascending: true });
    if (error) { setAvailable(false); return; }
    setAvailable(true); setRows((data ?? []) as Incoming[]);
  }, []);

  const fetchSwitch = useCallback(async () => {
    const { data } = await supabase.from('app_settings').select('key,value').in('key', ['self_order_off', 'tables_need_open', 'kasir_qr_off', 'open_time', 'close_time', 'close_today']);
    const val = (k: string) => data?.find(r => r.key === k)?.value || '';
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
    const ov = val('close_today');
    setHours({ open: val('open_time') || '07:00', close: val('close_time') || '19:00', closeToday: ov.startsWith(today) && ov.length >= 16 ? ov.slice(11, 16) : null });
    setManualOffState(!!data?.some(r => r.key === 'self_order_off' && r.value === '1'));
    setStrictState(!!data?.some(r => r.key === 'tables_need_open' && r.value === '1'));
    setKasirOffState(!!data?.some(r => r.key === 'kasir_qr_off' && r.value === '1'));
  }, []);

  /** Meja yang sedang dibuka kasir + HP yang diblokir. */
  const fetchExtra = useCallback(async () => {
    const [o, b] = await Promise.all([
      supabase.from('opened_tables').select('table_code'),
      supabase.from('blocked_clients').select('*').order('blocked_at', { ascending: false }),
    ]);
    if (!o.error) setOpened((o.data ?? []).map(r => r.table_code as string));
    if (!b.error) setBlocked((b.data ?? []) as BlockedClient[]);
  }, []);

  useEffect(() => {
    fetchRows(); fetchSwitch(); fetchExtra();
    let t: ReturnType<typeof setTimeout>;
    const ch = supabase.channel('incoming-rt').on('postgres_changes', { event: '*', schema: 'public', table: 'incoming_orders' }, () => {
      clearTimeout(t); t = setTimeout(fetchRows, 300);
    }).subscribe();
    // Realtime yang utama; polling hanya jaring pengaman (hemat Disk IO Supabase). Saat layar tidak terlihat dilewati.
    const all = () => { fetchRows(); fetchSwitch(); fetchExtra(); };
    const poll = setInterval(() => { if (!document.hidden) all(); }, 45000);
    const vis = () => { if (!document.hidden) all(); };
    document.addEventListener('visibilitychange', vis);
    return () => { supabase.removeChannel(ch); clearTimeout(t); clearInterval(poll); document.removeEventListener('visibilitychange', vis); };
  }, [fetchRows, fetchSwitch, fetchExtra]);

  // ── bunyi: aktif setelah layar diketuk sekali (aturan browser) ──
  const unlock = useCallback(() => {
    try {
      if (!ctxRef.current) {
        const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        ctxRef.current = new AC();
      }
      ctxRef.current.resume().then(() => setSoundReady(true)).catch(() => {});
    } catch { /* abaikan */ }
  }, []);
  useEffect(() => {
    const h = () => unlock();
    document.addEventListener('pointerdown', h, { once: true });
    return () => document.removeEventListener('pointerdown', h);
  }, [unlock]);
  const beep = useCallback(() => {
    try { if (ctxRef.current && ctxRef.current.state === 'running') chime(ctxRef.current); if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(250); } catch { /* abaikan */ }
  }, []);

  const pending = rows.filter(r => r.status === 'pending');
  const pendingKey = pending.map(p => p.id).join(',');

  // bunyi saat ada pesanan baru, dan diulang tiap 30 detik selama masih ada yang belum diproses
  useEffect(() => {
    const ids = new Set(pending.map(p => p.id));
    if (seen.current === null) { seen.current = ids; if (ids.size > 0) beep(); return; }
    const fresh = [...ids].some(id => !seen.current!.has(id));
    seen.current = ids;
    if (fresh) beep();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingKey]);
  useEffect(() => {
    if (pending.length === 0) return;
    const t = setInterval(beep, 30000);
    return () => clearInterval(t);
  }, [pending.length, beep]);

  // judul tab
  const baseTitle = useRef('');
  useEffect(() => {
    if (!baseTitle.current) baseTitle.current = document.title;
    document.title = pending.length > 0 ? `(${pending.length}) Pesanan masuk!` : baseTitle.current;
  }, [pending.length]);

  // layar tetap menyala selama web kasir terbuka
  useEffect(() => {
    let lock: WakeLockSentinel | null = null; let dead = false;
    const ask = async () => {
      try { if (!dead && document.visibilityState === 'visible' && 'wakeLock' in navigator) lock = await navigator.wakeLock.request('screen'); } catch { /* abaikan */ }
    };
    ask();
    const vis = () => { if (document.visibilityState === 'visible') ask(); };
    document.addEventListener('visibilitychange', vis);
    return () => { dead = true; document.removeEventListener('visibilitychange', vis); lock?.release().catch(() => {}); };
  }, []);

  const setManualOff = async (off: boolean): Promise<boolean> => {
    const prev = manualOff; setManualOffState(off);
    const { error } = await supabase.from('app_settings').upsert({ key: 'self_order_off', value: off ? '1' : '', updated_at: new Date().toISOString() });
    if (error) { console.error(error); setManualOffState(prev); return false; }
    return true;
  };

  // ── aksi ──
  const reject = async (inc: Incoming, items: SoItem[]): Promise<boolean> => {
    const rejected = items.map(i => ({ ...i, rejected: true }));
    const { error } = await supabase.from('incoming_orders').update({ status: 'rejected', items: rejected }).eq('id', inc.id).eq('status', 'pending');
    fetchRows();
    return !error;
  };

  /** Terima: pesanan baru → jadi order di Dapur; tambahan → digabung ke order yang sudah ada. */
  const accept = async (inc: Incoming, edits: ItemEdit[], getQueueNo: () => number): Promise<AcceptResult> => {
    const edited = applyEdits(inc.items, edits);
    const total = sumItems(edited);
    const added = toCartItems(edited);
    if (added.length === 0) return { ok: false, msg: 'Semua item ditolak. Pakai tombol Tolak.' };

    // klaim dulu supaya tidak ganda kalau kasir dibuka di dua perangkat
    const claim = await supabase.from('incoming_orders').update({ status: 'accepted', items: edited, total })
      .eq('id', inc.id).eq('status', 'pending').select('id');
    if (claim.error) return { ok: false, msg: 'Gagal menyimpan. Cek internet.' };
    if (!claim.data || claim.data.length === 0) { fetchRows(); return { ok: false, msg: 'Pesanan ini sudah diproses di perangkat lain.' }; }
    const revert = async () => { await supabase.from('incoming_orders').update({ status: 'pending' }).eq('id', inc.id); fetchRows(); };

    if (inc.add_to) {
      const main = await supabase.from('incoming_orders').select('order_id').eq('id', inc.add_to).maybeSingle();
      const orderId = main.data?.order_id;
      const cur = orderId ? await supabase.from('orders').select('*').eq('id', orderId).maybeSingle() : null;
      const o = cur?.data as Order | null | undefined;
      if (!orderId || !o) { await revert(); return { ok: false, msg: 'Pesanan awal tidak ditemukan.' }; }
      const items: CartItem[] = mergeCartItems(o.items, added);
      const newTotal = items.reduce((s, i) => s + i.finalPrice * (Number(i.qty) || 0), 0) + (o.is_delivery ? Number(o.delivery_fee) || 0 : 0);
      const patch: Record<string, unknown> = { items, total: newTotal };
      if (o.status === 'Done') patch.status = 'To Do';
      // sudah lunas → jadi DP sebesar yang sudah dibayar, sisanya ditagih
      const paid = ['Cash', 'QRIS Mandiri', 'QRIS Gopay'].includes(o.payment_method);
      if (paid && !(o.dp_amount && o.dp_amount > 0)) { patch.payment_method = 'DP'; patch.dp_amount = o.total; patch.dp_method = o.payment_method as PaidMethod; }
      const res = await saveOrder(patch, orderId);
      if (res.error) { await revert(); return { ok: false, msg: 'Gagal menggabungkan ke pesanan.' }; }
      await supabase.from('incoming_orders').update({ order_id: orderId }).eq('id', inc.id);
      fetchRows();
      return { ok: true, queueNo: o.queue_no };
    }

    const orderId = crypto.randomUUID();
    const queueNo = getQueueNo();
    const payload: Record<string, unknown> = {
      id: orderId, customer_name: orderName(inc), order_note: inc.note, items: added, total,
      status: 'To Do', payment_method: 'Belum Bayar', queue_no: queueNo,
      ...(inc.service === 'DINE' ? { is_dine_in: true } : {}),
    };
    const res = await saveOrder(payload);
    if (res.error) { await revert(); return { ok: false, msg: 'Gagal membuat pesanan di Dapur.' }; }
    await supabase.from('incoming_orders').update({ order_id: orderId }).eq('id', inc.id);
    fetchRows();
    return { ok: true, queueNo };
  };

  /** Meja selesai (pelanggan pergi): pesanan berikutnya dari meja ini jadi pesanan baru. */
  const finishTable = async (tableCode: string): Promise<boolean> => {
    const { error } = await supabase.from('incoming_orders').update({ status: 'done' }).eq('table_code', tableCode).eq('status', 'accepted');
    // meja yang sudah dibuka tetap terbuka; ditutup hanya lewat tombol Tutup
    fetchRows();
    return !error;
  };

  // ── jam buka pesan dari HP ──
  const saveSetting = async (key: string, value: string) =>
    !(await supabase.from('app_settings').upsert({ key, value, updated_at: new Date().toISOString() })).error;
  /** Jam buka & tutup tetap (HH:MM). */
  const saveHours = async (open: string, close: string): Promise<boolean> => {
    const ok = (await saveSetting('open_time', open)) && (await saveSetting('close_time', close));
    fetchSwitch(); return ok;
  };
  /** Tutup lebih lambat khusus hari ini (HH:MM), atau null untuk membatalkan. */
  const saveCloseToday = async (time: string | null): Promise<boolean> => {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
    const ok = await saveSetting('close_today', time ? `${today} ${time}` : '');
    fetchSwitch(); return ok;
  };

  // ── mode ketat: meja harus dibuka kasir ──
  const setStrict = async (on: boolean): Promise<boolean> => {
    const prev = strict; setStrictState(on);
    const { error } = await supabase.from('app_settings').upsert({ key: 'tables_need_open', value: on ? '1' : '', updated_at: new Date().toISOString() });
    if (error) { console.error(error); setStrictState(prev); return false; }
    return true;
  };
  const openTable = async (code: string): Promise<boolean> => {
    const { error } = await supabase.from('opened_tables').upsert({ table_code: code, opened_at: new Date().toISOString() });
    fetchExtra(); return !error;
  };
  const openAll = async (codes: string[], open: boolean): Promise<boolean> => {
    const { error } = open
      ? await supabase.from('opened_tables').upsert(codes.map(c => ({ table_code: c, opened_at: new Date().toISOString() })))
      : await supabase.from('opened_tables').delete().in('table_code', codes);
    fetchExtra(); return !error;
  };
  const setKasirOff = async (off: boolean): Promise<boolean> => {
    const prev = kasirOff; setKasirOffState(off);
    const { error } = await supabase.from('app_settings').upsert({ key: 'kasir_qr_off', value: off ? '1' : '', updated_at: new Date().toISOString() });
    if (error) { console.error(error); setKasirOffState(prev); return false; }
    return true;
  };
  const closeTable = async (code: string): Promise<boolean> => {
    const { error } = await supabase.from('opened_tables').delete().eq('table_code', code);
    fetchExtra(); return !error;
  };

  // ── blokir HP pengirim pesanan iseng ──
  const blockClient = async (inc: Incoming): Promise<boolean> => {
    const note = `${inc.table_code}${inc.customer_name ? ` · ${inc.customer_name}` : ''} · ${new Date().toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`;
    const b = await supabase.from('blocked_clients').upsert({ client_token: inc.client_token, note });
    if (b.error) return false;
    await supabase.from('incoming_orders').update({ status: 'rejected' }).eq('client_token', inc.client_token).eq('status', 'pending');
    fetchRows(); fetchExtra();
    return true;
  };
  const unblockClient = async (token: string): Promise<boolean> => {
    const { error } = await supabase.from('blocked_clients').delete().eq('client_token', token);
    fetchExtra(); return !error;
  };

  return { rows, pending, available, manualOff, setManualOff, hours, saveHours, saveCloseToday, strict, setStrict, opened, openTable, closeTable, openAll, kasirOff, setKasirOff, blocked, blockClient, unblockClient, soundReady, unlock, beep, refresh: fetchRows, accept, reject, finishTable };
}
export type IncomingApi = ReturnType<typeof useIncoming>;
