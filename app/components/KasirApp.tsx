'use client';
import { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { useCart } from '../hooks/useCart';
import { useConfirm } from '../hooks/useConfirm';
import { useMenuData } from '../hooks/useMenuData';
import { useOrders } from '../hooks/useOrders';
import { usePrint } from '../hooks/usePrint';
import { useToast } from '../hooks/useToast';
import { rememberAddress } from '../lib/delivery';
import { rp, unitPrice, variantLabel } from '../lib/format';
import { dpOf, remainderOf } from '../lib/payment';
import { fmtPickup } from '../lib/schedule';
import { orderToPrintData, toPrintItems } from '../lib/receipt';
import type { MasterSubTab, Order, Tab } from '../types';
import CardSheet from './CardSheet';
import ConfirmDialog from './ConfirmDialog';
import ScheduleBanner from './ScheduleBanner';
import KasirTab from './kasir/KasirTab';
import MasterTab from './master/MasterTab';
import Navbar from './Navbar';
import RekapTab from './rekap/RekapTab';
import Toasts from './Toasts';
import TrackerTab from './tracker/TrackerTab';

const TABS: Tab[] = ['KASIR', 'TRACKER', 'REKAP', 'MASTER'];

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
    const payload = {
      customer_name: cart.customerName,
      order_note: cart.orderNote,
      items: cart.cleanItems(),
      total: cart.total,
      status: 'To Do',
      payment_method: cart.effectivePayment,
      ...cart.dpPayload(),
      ...cart.pickupPayload(),
      ...cart.deliveryPayload(),
    };
    const { error } = cart.editingOrderId
      ? await supabase.from('orders').update(payload).eq('id', cart.editingOrderId)
      : await supabase.from('orders').insert([payload]);
    if (error) { console.error(error); return toast.show('Gagal proses!'); }
    if (cart.isDelivery) rememberAddress(cart.deliveryAddress);
    cart.clear(); switchTab('TRACKER'); toast.show('Dikirim ke dapur! 🍳');
  };

  // ── Print ──
  const printCart = () => {
    if (!cart.customerName || cart.items.length === 0) return toast.show('Keranjang kosong!');
    printer.print({
      created_at: new Date().toISOString(),
      customer_name: cart.customerName,
      payment_method: cart.effectivePayment,
      pickup_at: cart.pickupAt,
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
  const cancelOrder = (id: string) => confirm('Batalkan pesanan ini?', async () => {
    await orders.deleteOrder(id); toast.show('Dibatalkan ❌');
  });
  const toggleItem = async (orderId: string, idx: number) => {
    if (!(await orders.toggleItemDone(orderId, idx))) toast.show('Gagal update ❌');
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
    const antar = o.is_delivery ? `*Diantar${o.delivery_address ? ` ke: ${o.delivery_address}` : ''}*\n` : '';
    const waktu = o.pickup_at ? `*${o.is_delivery ? 'Antar' : 'Ambil'}: ${fmtPickup(o.pickup_at)}*\n` : '';
    const ambil = antar || waktu ? `${antar}${waktu}\n` : '';
    const feeText = fee > 0 ? `\nOngkir: ${rp(fee)}` : '';
    navigator.clipboard.writeText(`${ambil}${lines}${feeText}\n\n*Total: ${rp(o.total)}*${dpText}\n\n*Terima Kasih!* 🙏`);
    toast.show('Disalin!');
  };

  if (!mounted) return null;
  return (
    <>
      <ConfirmDialog dialog={dialog} onClose={close} />
      <CardSheet open={cardsOpen} onClose={() => setCardsOpen(false)} onPrint={printer.printCard}
        autoReview={printer.autoReview} onAutoReview={printer.setAutoReview} />

      <div className="min-h-screen bg-[#FAF9F6] text-gray-900 font-sans pb-10">
        <Navbar activeTab={activeTab} onSwitch={switchTab} onOpenCards={() => setCardsOpen(true)} />

        <div className="w-full px-4 md:px-8 max-w-7xl mx-auto">
          {(activeTab === 'KASIR' || activeTab === 'TRACKER') && <ScheduleBanner orders={orders.orders} />}

          {activeTab === 'KASIR' && (
            <KasirTab menu={menu} cart={cart} onSubmit={submitOrder} onPrint={printCart} toast={toast.show} />
          )}

          {activeTab === 'TRACKER' && (
            <TrackerTab orders={orders.orders}
              onPrint={printOrder} onEdit={editOrder} onDelete={cancelOrder}
              onStatus={orders.updateStatus} onPayment={orders.updatePayment}
              onToggleItem={toggleItem} onCopy={copyWA} />
          )}

          {activeTab === 'REKAP' && <RekapTab orders={orders.orders} onPrint={o => printOrder(o)} />}

          {activeTab === 'MASTER' && (
            <MasterTab subTab={masterSubTab} onSubTab={switchMasterSubTab} data={menu} toast={toast.show} confirm={confirm} />
          )}
        </div>

        <Toasts printStatus={printer.status} toast={toast.message} />
      </div>
    </>
  );
}
