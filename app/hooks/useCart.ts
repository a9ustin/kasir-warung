'use client';
import { useState } from 'react';
import { addDays, fromInputs, toDateInput, toTimeInput } from '../lib/schedule';
import { makeCartKey } from '../lib/format';
import type { CartItem, Order, OrderType, PaidMethod, PaymentMethod, ServiceMode } from '../types';

/** Semua state keranjang kasir: item, pelanggan, pembayaran, DP. */
export function useCart() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [orderNote, setOrderNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Belum Bayar');
  const [cashGiven, setCashGiven] = useState('');
  const [dpAmount, setDpAmount] = useState('');
  const [dpMethod, setDpMethod] = useState<PaidMethod>('Cash');
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  // jadwal ambil: NOW = pesanan langsung (default), LATER = diambil di waktu tertentu
  const [scheduleMode, setScheduleMode] = useState<'NOW' | 'LATER'>('NOW');
  const [pickupDate, setPickupDate] = useState('');
  const [pickupTime, setPickupTime] = useState('');
  // pengantaran: alamat & ongkir boleh kosong
  const [serviceMode, setServiceModeState] = useState<ServiceMode>('PICKUP');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryFee, setDeliveryFee] = useState('');

  // ── turunan ──
  const subtotal = items.reduce((s, i) => s + i.finalPrice * (Number(i.qty) || 0), 0);
  /** Ongkir hanya dihitung kalau pesanan diantar. */
  const isDelivery = serviceMode === 'DELIVERY';
  const isDineIn = serviceMode === 'DINE';
  const fee = isDelivery ? Math.max(parseInt(deliveryFee) || 0, 0) : 0;
  const total = subtotal + fee;
  const dp = parseInt(dpAmount) || 0;
  const hasPaid = paymentMethod !== 'Belum Bayar' && dp > 0;
  /** Uang yang dimasukkan >= total: dianggap langsung lunas, selisihnya kembalian. */
  const dpLunas = hasPaid && total > 0 && dp >= total;
  /** DP sungguhan (masih ada sisa tagihan). */
  const dpActive = hasPaid && !dpLunas;
  const change = dpLunas ? dp - total : 0;
  /** Yang masih harus dibayar sekarang. */
  const remainder = dpActive ? total - dp : dpLunas ? 0 : total;
  /** Metode yang disimpan: kalau uang >= total, jadi lunas via metode "DP via". */
  const effectivePayment: PaymentMethod = dpLunas ? dpMethod : paymentMethod;

  const pickupDt = scheduleMode === 'LATER' ? fromInputs(pickupDate, pickupTime) : null;
  const pickupAt = pickupDt ? pickupDt.toISOString() : null;

  const chooseNow = () => setScheduleMode('NOW');
  const chooseLater = () => {
    setScheduleMode('LATER');
    if (pickupDate && pickupTime) return;
    const now = new Date();
    const next = new Date(now); next.setHours(now.getHours() + 1, 0, 0, 0);
    if (next.getDate() !== now.getDate()) { setPickupDate(toDateInput(addDays(now, 1))); setPickupTime('09:00'); }
    else { setPickupDate(toDateInput(now)); setPickupTime(toTimeInput(next)); }
  };

  /** Pilih Dine In / Delivery / Pick Up. Tipe tiap item ikut disesuaikan (Dine In ↔ Take Away). */
  const setServiceMode = (m: ServiceMode) => {
    setServiceModeState(m);
    if (m === 'DINE') setScheduleMode('NOW');
    const type: OrderType = m === 'DINE' ? 'Dine In' : 'Take Away';
    setItems(prev => prev.map(c => {
      if (c.orderType === type) return c;
      const plain = !c.isCustom && !c.isEdited && !c.cartKey.includes('__edit-');
      return { ...c, orderType: type, cartKey: plain ? makeCartKey(c.id, type, c.selectedVariants) : c.cartKey };
    }));
  };
  /** Tipe item bawaan untuk menu yang baru ditambahkan. */
  const defaultOrderType: OrderType = isDineIn ? 'Dine In' : 'Take Away';

  // ── item ──
  const addItem = (item: CartItem) =>
    setItems(prev => {
      const i = prev.findIndex(c => c.cartKey === item.cartKey);
      if (i === -1) return [...prev, item];
      return prev.map((c, idx) => idx === i ? { ...c, qty: Number(c.qty) + Number(item.qty) } : c);
    });

  const addCustom = (name: string, price: number, orderType: OrderType) => {
    const key = `custom-${crypto.randomUUID()}`;
    setItems(prev => [...prev, {
      cartKey: key, id: key, name, price, category: 'Dadakan', qty: 1, note: '', isDone: false,
      isCustom: true, orderType, selectedVariants: [], finalPrice: price,
    }]);
  };

  const changeQty = (idx: number, delta: number) =>
    setItems(prev => {
      const q = (Number(prev[idx].qty) || 0) + delta;
      if (q <= 0) return prev.filter((_, i) => i !== idx);
      return prev.map((c, i) => i === idx ? { ...c, qty: q } : c);
    });

  const setQty = (idx: number, val: string) =>
    setItems(prev => prev.map((c, i) => i === idx ? { ...c, qty: val === '' ? '' : Number(val) } : c));

  const normalizeQty = (idx: number) =>
    setItems(prev => prev.map((c, i) => i === idx && (!c.qty || Number(c.qty) <= 0) ? { ...c, qty: 1 } : c));

  /** Edit nama / harga satuan / catatan satu item di keranjang. */
  const editItem = (idx: number, patch: { name: string; price: number; note: string }) =>
    setItems(prev => prev.map((c, i) => {
      if (i !== idx) return c;
      const changed = patch.name !== c.name || patch.price !== c.finalPrice;
      return {
        ...c,
        name: patch.name,
        finalPrice: patch.price,
        note: patch.note,
        isEdited: c.isEdited || changed,
        // item yang harganya/namanya diubah tidak boleh ikut menggabung dengan item menu asli
        cartKey: changed && !c.isEdited ? `${c.cartKey}__edit-${crypto.randomUUID()}` : c.cartKey,
      };
    }));

  // ── lifecycle ──
  const clear = () => {
    setItems([]); setCustomerName(''); setOrderNote(''); setPaymentMethod('Belum Bayar');
    setCashGiven(''); setDpAmount(''); setDpMethod('Cash'); setEditingOrder(null);
    setScheduleMode('NOW'); setPickupDate(''); setPickupTime('');
    setServiceModeState('PICKUP'); setDeliveryAddress(''); setDeliveryFee('');
  };

  /** Muat order dari tab Dapur untuk diedit. */
  const loadOrder = (o: Order) => {
    setEditingOrder(o);
    setCustomerName(o.customer_name);
    setItems(o.items.map(i => ({ ...i })));
    setOrderNote(o.order_note ?? '');
    setPaymentMethod(o.payment_method);
    setDpAmount(o.dp_amount ? String(o.dp_amount) : '');
    setDpMethod(o.dp_method ?? 'Cash');
    setCashGiven('');
    setServiceModeState(o.is_dine_in ? 'DINE' : o.is_delivery ? 'DELIVERY' : 'PICKUP');
    setDeliveryAddress(o.delivery_address ?? '');
    setDeliveryFee(o.delivery_fee ? String(o.delivery_fee) : '');
    if (o.pickup_at) {
      const d = new Date(o.pickup_at);
      setScheduleMode('LATER'); setPickupDate(toDateInput(d)); setPickupTime(toTimeInput(d));
    } else { setScheduleMode('NOW'); setPickupDate(''); setPickupTime(''); }
  };

  // ── validasi & payload ──
  const validate = (): string | null => {
    if (!customerName || items.length === 0) return 'Data belum lengkap!';
    if (paymentMethod === 'DP' && dp <= 0) return 'Isi nominal DP!';
    if (scheduleMode === 'LATER') {
      if (!pickupDt) return 'Isi tanggal & jam ambil!';
      const orig = editingOrder?.pickup_at ? new Date(editingOrder.pickup_at).getTime() : null;
      if (pickupDt.getTime() !== orig && pickupDt.getTime() < Date.now() - 5 * 60000) return 'Waktu ambil sudah lewat!';
    }
    return null;
  };

  const cleanItems = () => items.map(c => ({ ...c, qty: Number(c.qty) || 1 }));

  /**
   * Kolom DP untuk Supabase. Hanya dikirim kalau perlu, jadi order biasa
   * tetap jalan walau kolom dp_amount belum dibuat di database.
   */
  const dpPayload = () => {
    if (dpActive) return { dp_amount: dp, dp_method: dpMethod };
    const hadDp = (editingOrder?.dp_amount ?? 0) > 0;
    return hadDp ? { dp_amount: 0, dp_method: null } : {};
  };

  /** Kolom jadwal untuk Supabase. Hanya dikirim kalau perlu (aman walau kolom belum dibuat). */
  const pickupPayload = () => (pickupAt ? { pickup_at: pickupAt } : editingOrder?.pickup_at ? { pickup_at: null } : {});

  /** Kolom antar untuk Supabase. Hanya dikirim kalau perlu (aman walau kolomnya belum dibuat). */
  const deliveryPayload = () => ({
    ...(isDelivery
      ? { is_delivery: true, delivery_address: deliveryAddress.trim() || null, delivery_fee: fee }
      : editingOrder?.is_delivery ? { is_delivery: false, delivery_address: null, delivery_fee: 0 } : {}),
    ...(isDineIn ? { is_dine_in: true } : editingOrder?.is_dine_in ? { is_dine_in: false } : {}),
  });

  return {
    items, customerName, setCustomerName, orderNote, setOrderNote,
    paymentMethod, setPaymentMethod, cashGiven, setCashGiven,
    dpAmount, setDpAmount, dpMethod, setDpMethod,
    editingOrderId: editingOrder?.id ?? null,
    subtotal, fee, total, dp, dpActive, dpLunas, change, remainder, effectivePayment,
    addItem, addCustom, changeQty, setQty, normalizeQty, editItem,
    scheduleMode, chooseNow, chooseLater, pickupDate, setPickupDate, pickupTime, setPickupTime, pickupAt, pickupPayload,
    serviceMode, setServiceMode, isDelivery, isDineIn, defaultOrderType, editingQueueNo: editingOrder?.queue_no ?? null,
    deliveryAddress, setDeliveryAddress, deliveryFee, setDeliveryFee, deliveryPayload,
    clear, loadOrder, validate, cleanItems, dpPayload,
  };
}
export type CartApi = ReturnType<typeof useCart>;
