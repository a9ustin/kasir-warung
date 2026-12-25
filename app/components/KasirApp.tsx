'use client';
import { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { useCart } from '../hooks/useCart';
import { useConfirm } from '../hooks/useConfirm';
import { useIncoming } from '../hooks/useIncoming';
import { useMenuData } from '../hooks/useMenuData';
import { useOrders } from '../hooks/useOrders';
import { useOutbox } from '../hooks/useOutbox';
import { usePrint } from '../hooks/usePrint';
import { useToast } from '../hooks/useToast';
import { rememberAddress } from '../lib/delivery';
import { isNetworkError, saveOrder } from '../lib/orders-api';
import { nextQueueNo } from '../lib/queue';
import type { ItemEdit } from '../lib/incoming';
import type { Incoming } from '../lib/self-order';
import { useTables } from '../hooks/useTables';
import { rp, unitPrice, variantLabel } from '../lib/format';
import { dpOf, remainderOf } from '../lib/payment';
import { fmtPickup } from '../lib/schedule';
import { orderToPrintData, toPrintItems } from '../lib/receipt';
import type { MasterSubTab, Order, PaymentMethod, Tab } from '../types';
import CardSheet from './CardSheet';
import SyncBanner from './SyncBanner';
import ConfirmDialog from './ConfirmDialog';
import ScheduleBanner from './ScheduleBanner';
import IncomingTab from './incoming/IncomingTab';
import KasirTab from './kasir/KasirTab';
import MasterTab from './master/MasterTab';
import Navbar from './Navbar';
import RekapTab from './rekap/RekapTab';
import Toasts from './Toasts';
import TrackerTab from './tracker/TrackerTab';

const TABS: Tab[] = ['KASIR', 'MASUK', 'TRACKER', 'REKAP', 'MASTER'];

export default function KasirApp() {
  const [activeTab, setActiveTab] = useState<Tab>('KASIR');
  const [masterSubTab, setMasterSubTab] = useState<MasterSubTab>('MENU');
  const [mounted, setMounted] = useState(false);
  const [cardsOpen, setCardsOpen] = useState(false);

  const toast = useToast();
  const { dialog, confirm, close } = useConfirm();
  const printer = usePrint();
  const cart = useCart();
  const menu = useMenuData();
  const orders = useOrders();
  const outbox = useOutbox(() => orders.fetchOrders());
  const incoming = useIncoming();
  const tables = useTables();

  // Pesanan dibatalkan tidak ikut dihitung; ditampilkan terpisah di tab Dapur
  const live = orders.orders.filter(o => !o.cancelled_at);
  const cancelled = orders.orders.filter(o => o.cancelled_at);
  const failMsg = () => toast.show(navigator.onLine ? 'Gagal tersimpan ❌ Coba lagi.' : 'Sedang offline ❌');

  // Nomor antrean berikutnya (hari ambil kalau terjadwal). Saat edit, nomor lama dipertahankan.
  const queueNo = cart.editingQueueNo ?? nextQueueNo(
    orders.orders,
    outbox.pending.map(p => ({
      queue_no: p.payload.queue_no as number | undefined,
      pickup_at: p.payload.pickup_at as string | null | undefined,
      created_at: String(p.payload.created_at ?? p.queuedAt),
    })),
    cart.pickupAt ? new Date(cart.pickupAt) : new Date(),
  );

  // ── Pesanan masuk dari HP pelanggan ──
  const acceptIncoming = async (inc: Incoming, edits: ItemEdit[]) => {
    const r = await incoming.accept(inc, edits, () => nextQueueNo(
      orders.orders,
      outbox.pending.map(p => ({ queue_no: p.payload.queue_no as number | undefined, pickup_at: p.payload.pickup_at as string | null | undefined, created_at: String(p.payload.created_at ?? p.queuedAt) })),
      new Date(),
    ));
    if (!r.ok) return toast.show(r.msg);
    orders.fetchOrders();
    toast.show(inc.add_to ? 'Tambahan digabung ke pesanan ✅' : `Diterima ✅ masuk Dapur${r.queueNo ? ` · #${r.queueNo}` : ''}`);
  };
  const rejectIncoming = async (inc: Incoming) => {
    if (await incoming.reject(inc, inc.items)) toast.show('Pesanan ditolak'); else failMsg();
  };
  const blockIncoming = (inc: Incoming) => confirm(
    `Tolak semua pesanan dari HP ini dan blokir? HP ini tidak bisa memesan lewat web lagi (bisa dibuka blokirnya nanti).`,
    async () => { if (await incoming.blockClient(inc)) toast.show('HP diblokir 🚫'); else failMsg(); },
  );
  const unblockClient = async (token: string) => { if (await incoming.unblockClient(token)) toast.show('Blokir dibuka ✅'); else failMsg(); };
  const toggleStrict = async () => {
    const on = !incoming.strict;
    if (await incoming.setStrict(on)) toast.show(on ? 'Meja harus dibuka kasir: HIDUP' : 'Meja harus dibuka kasir: MATI'); else failMsg();
  };
  const openAllTables = async (open: boolean) => {
    const codes = tables.active.map(t => t.label);
    if (await incoming.openAll(codes, open)) toast.show(open ? 'Semua meja dibuka ✅' : 'Semua meja ditutup'); else failMsg();
  };
  const toggleKasirQr = async () => {
    const off = !incoming.kasirOff;
    if (await incoming.setKasirOff(off)) toast.show(off ? 'QR kasir dimatikan' : 'QR kasir dinyalakan ✅'); else failMsg();
  };
  const openTable = async (code: string, open: boolean) => {
    if (await (open ? incoming.openTable(code) : incoming.closeTable(code))) toast.show(open ? `${code} dibuka ✅` : `${code} ditutup`); else failMsg();
  };
  const finishTable = (code: string, unpaid: boolean) => confirm(
    unpaid ? `${code} belum lunas. Tetap kosongkan meja?` : `Kosongkan ${code}? Pesanan berikutnya dari meja ini jadi pesanan baru.`,
    async () => { if (await incoming.finishTable(code)) toast.show(`${code} kosong ✅`); else failMsg(); },
  );

  // Ingat tab terakhir (dibaca setelah mount supaya tidak bentrok dengan SSR)
  useEffect(() => {
    const t = localStorage.getItem('activeTab') as Tab | null;
    const s = localStorage.getItem('masterSubTab') as MasterSubTab | null;
    if (t && TABS.includes(t)) setActiveTab(t);
    if (s === 'MENU' || s === 'VARIAN') setMasterSubTab(s);
    setMounted(true);
  }, []);

  const switchTab = (tab: Tab) => {
    setActiveTab(tab);
    localStorage.setItem('activeTab', tab);
    if (tab !== 'KASIR') cart.clear();
  };
  const switchMasterSubTab = (tab: MasterSubTab) => {
    setMasterSubTab(tab);
    localStorage.setItem('masterSubTab', tab);
  };

  // ── Kasir: kirim order ──
  const submitOrder = async () => {
    const err = cart.validate();
    if (err) return toast.show(err);
    const editId = cart.editingOrderId;
    const payload: Record<string, unknown> = {
      customer_name: cart.customerName,
      order_note: cart.orderNote,
      items: cart.cleanItems(),
      total: cart.total,
      status: 'To Do',
      payment_method: cart.effectivePayment,
      ...cart.dpPayload(),
      ...cart.pickupPayload(),
      ...cart.deliveryPayload(),
      ...(editId ? {} : { queue_no: queueNo }),
    };

    if (editId && !navigator.onLine) return toast.show('Sedang offline. Edit pesanan belum bisa disimpan.');

    if (editId) {
      // edit pesanan lama: tunggu hasilnya dulu (jarang dilakukan)
      const res = await saveOrder(payload, editId);
      if (res.error) { console.error(res.error); return toast.show('Gagal proses!'); }
      if (cart.isDelivery) rememberAddress(cart.deliveryAddress);
      cart.clear(); switchTab('TRACKER'); orders.fetchOrders();
      return toast.show(res.dropped.length ? `Tersimpan, tapi kolom ${res.dropped.join(', ')} belum ada. Jalankan SQL terbaru di Supabase.` : 'Pesanan diperbarui ✅');
    }

    // Pesanan baru: tampil di dapur SEKETIKA, dikirim ke server di belakang layar.
    // Kalau gagal (offline / error), disimpan di HP dan dicoba lagi otomatis, jadi tidak hilang.
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const withId = { ...payload, id, created_at: createdAt };
    const name = cart.customerName, total = cart.total, delivery = cart.isDelivery, addr = cart.deliveryAddress;
    const settle = orders.addLocal({ ...withId, cancelled_at: null } as unknown as Order);
    if (delivery) rememberAddress(addr);
    cart.clear(); switchTab('TRACKER');
    toast.show('Dikirim ke dapur! 🍳');
    (async () => {
      const res = navigator.onLine ? await saveOrder(withId) : { error: new Error('offline'), dropped: [] as string[] };
      if (!res.error) {
        settle(true);
        if (res.dropped.length) toast.show(`Tersimpan, tapi kolom ${res.dropped.join(', ')} belum ada. Jalankan SQL terbaru di Supabase.`);
        return;
      }
      console.error(res.error);
      settle(false);
      outbox.enqueue(withId, name, total, id);
      toast.show(isNetworkError(res.error) ? 'Offline: pesanan disimpan di HP & terkirim otomatis nanti 📡' : 'Gagal terkirim. Disimpan di HP & dicoba lagi otomatis ⚠️');
    })();
  };

  // ── Print ──
  const printCart = () => {
    if (!cart.customerName || cart.items.length === 0) return toast.show('Keranjang kosong!');
    printer.print({
      created_at: new Date().toISOString(),
      customer_name: cart.customerName,
      payment_method: cart.effectivePayment,
      pickup_at: cart.pickupAt,
      queue_no: queueNo,
      ...(cart.isDineIn ? { is_dine_in: true } : {}),
      ...(cart.isDelivery ? { is_delivery: true, delivery_address: cart.deliveryAddress.trim() || null, delivery_fee: cart.fee } : {}),
      order_note: cart.orderNote,
      items: toPrintItems(cart.items),
      total: cart.total,
      cash_given: cart.dpLunas ? cart.dp : parseInt(cart.cashGiven) || 0,
      ...(cart.dpActive ? { dp_amount: cart.dp, dp_method: cart.dpMethod } : {}),
    });
  };
  const printOrder = (o: Order, cashGiven?: string) => printer.print(orderToPrintData(o, parseInt(cashGiven || '0') || 0));

  // ── Dapur ──
  const editOrder = (o: Order) => { cart.loadOrder(o); switchTab('KASIR'); };
  const cancelOrder = (id: string) => confirm('Batalkan pesanan ini? Tidak dihitung ke laporan, tapi bisa dipulihkan dari bagian "Dibatalkan".', async () => {
    if (await orders.cancelOrder(id)) toast.show('Dibatalkan ❌'); else failMsg();
  });
  const restoreOrder = async (id: string) => {
    if (await orders.restoreOrder(id)) toast.show('Dipulihkan ✅'); else failMsg();
  };
  const setStatus = async (id: string, s: Order['status']) => { if (!(await orders.updateStatus(id, s))) failMsg(); };
  const setPayment = async (id: string, p: PaymentMethod) => { if (!(await orders.updatePayment(id, p))) failMsg(); };
  const logout = () => {
    if (outbox.pending.length > 0) return toast.show('Masih ada pesanan belum terkirim. Tunggu terkirim dulu.');
    confirm('Keluar dari akun? Kamu harus login lagi nanti.', () => { supabase.auth.signOut(); });
  };
  const toggleItem = async (orderId: string, idx: number) => {
    if (!(await orders.toggleItemDone(orderId, idx))) failMsg();
  };
  const copyWA = (o: Order) => {
    const dp = dpOf(o);
    const lines = o.items.map(it => {
      const v = variantLabel(it.selectedVariants);
      return `- ${it.qty}x ${it.name}${v ? ` (${v})` : ''}${it.note ? ` - ${it.note}` : ''} (${rp(Number(it.qty) * unitPrice(it))})`;
    }).join('\n');
    const dpText = dp > 0
      ? `\nDP: ${rp(dp)}\n*${o.payment_method === 'DP' ? 'Sisa bayar' : 'Sisa (dilunasi)'}: ${rp(remainderOf(o))}*\n`
      : '';
    const fee = o.is_delivery ? Number(o.delivery_fee) || 0 : 0;
    const ambil = o.pickup_at ? `*${o.is_delivery ? 'Antar' : 'Ambil'}: ${fmtPickup(o.pickup_at)}*\n\n` : '';
    const feeText = fee > 0 ? `\nOngkir: ${rp(fee)}` : '';
    navigator.clipboard.writeText(`${ambil}${lines}${feeText}\n\n*Total: ${rp(o.total)}*${dpText}\n\n*Terima Kasih!* 🙏`);
    toast.show('Disalin!');
  };

  if (!mounted) return null;
  return (
    <>
      <ConfirmDialog dialog={dialog} onClose={close} />
      <CardSheet open={cardsOpen} onClose={() => setCardsOpen(false)} onPrint={printer.printCard}
        autoReview={printer.autoReview} onAutoReview={printer.setAutoReview} density={printer.density} onDensity={printer.setDensity} />

      <div className="min-h-screen bg-[#FAF9F6] text-[#3B3633] font-sans pb-10">
        <Navbar activeTab={activeTab} onSwitch={switchTab} onOpenCards={() => setCardsOpen(true)} badges={{ MASUK: incoming.pending.length }} />
        <SyncBanner online={outbox.online} pending={outbox.pending} onFlush={outbox.flush} />

        <div className="w-full px-4 md:px-8 max-w-7xl mx-auto">
          {(activeTab === 'KASIR' || activeTab === 'TRACKER') && <ScheduleBanner orders={live} />}

          {activeTab === 'KASIR' && (
            <KasirTab menu={menu} cart={cart} queueNo={queueNo} onSubmit={submitOrder} onPrint={printCart} toast={toast.show} />
          )}

          {activeTab === 'MASUK' && (
            <IncomingTab api={incoming} tables={tables} onConfirm={confirm} orders={orders.orders} onAccept={acceptIncoming} onReject={rejectIncoming} onBlock={blockIncoming} onUnblock={unblockClient}
              onFinish={finishTable} onToggleStrict={toggleStrict} onOpenTable={openTable} onOpenAll={openAllTables} onToggleKasir={toggleKasirQr} onNotify={toast.show} />
          )}

          {activeTab === 'TRACKER' && (
            <TrackerTab orders={live} cancelled={cancelled} onRestore={restoreOrder}
              onPrint={printOrder} onEdit={editOrder} onDelete={cancelOrder}
              onStatus={setStatus} onPayment={setPayment}
              onToggleItem={toggleItem} onCopy={copyWA} />
          )}

          {activeTab === 'REKAP' && <RekapTab orders={orders.orders} onPrint={o => printOrder(o)} toast={toast.show} confirm={confirm} />}

          {activeTab === 'MASTER' && (
            <>
              <MasterTab subTab={masterSubTab} onSubTab={switchMasterSubTab} data={menu} toast={toast.show} confirm={confirm} />
              <div className="mt-8 pt-5 border-t flex justify-end">
                <button onClick={logout} className="text-xs font-semibold text-[#766E68] bg-[#F1EBE5] hover:bg-[#EFE9E3] px-4 py-2.5 rounded-xl">🔒 Keluar akun</button>
              </div>
            </>
          )}
        </div>

        <Toasts printStatus={printer.status} toast={toast.message} />
      </div>
    </>
  );
}
