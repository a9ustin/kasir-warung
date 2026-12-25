'use client';
import type { CartApi } from '../../hooks/useCart';
import { rp } from '../../lib/format';
import ModernInput from '../ModernInput';
import CartItemRow from './CartItemRow';
import CustomItemForm from './CustomItemForm';
import DeliveryBox from './DeliveryBox';
import PaymentBox from './PaymentBox';
import ScheduleBox from './ScheduleBox';

export default function CartPanel({ cart, queueNo, mobileOpen, onCloseMobile, onCancelEdit, onSubmit, onPrint, toast }: {
  cart: CartApi; queueNo: number; mobileOpen: boolean; onCloseMobile: () => void;
  onCancelEdit: () => void; onSubmit: () => void; onPrint: () => void; toast: (m: string) => void;
}) {
  const { items, subtotal, fee, total, dp, dpActive, dpLunas, change, remainder, editingOrderId } = cart;
  return (
    <div className={`xl:col-span-4 bg-white rounded-3xl border xl:sticky top-20 max-h-[calc(100vh-5rem)] overflow-y-auto ${mobileOpen ? 'fixed inset-0 z-[60] rounded-none max-h-screen' : 'hidden xl:block'}`}>
      <div className="p-5">
        <div className="flex justify-between items-center mb-4 border-b pb-3">
          <h2 className="font-semibold text-lg">Check <span className="text-[#94474A]">Order</span> <span className="ml-1 text-xs font-semibold bg-[#F6E6E3] text-[#94474A] px-2 py-0.5 rounded-full align-middle">#{queueNo}</span></h2>
          <div className="flex gap-2">
            {editingOrderId && <span className="text-xs bg-[#F6E6E3] text-[#94474A] px-2 py-1 rounded-full">Edit Mode</span>}
            {mobileOpen && <button onClick={onCloseMobile} className="text-[#766E68] font-medium text-sm bg-[#F1EBE5] px-3 py-1.5 rounded-xl">✕</button>}
          </div>
        </div>
        <ModernInput placeholder="Nama Pelanggan" className="mb-2 text-sm" value={cart.customerName} onChange={e => cart.setCustomerName(e.target.value)} />
        <ModernInput placeholder="Catatan (Meja, dll)" className="mb-3 text-sm" value={cart.orderNote} onChange={e => cart.setOrderNote(e.target.value)} />
        <DeliveryBox cart={cart} />
        {!cart.isDineIn && <ScheduleBox cart={cart} />}

        <div className="flex flex-col gap-2 mb-4 max-h-[35vh] overflow-y-auto pr-1">
          {items.length === 0 && <p className="text-center text-[#9A918A] py-8 border border-dashed rounded-2xl text-sm">Keranjang kosong</p>}
          {items.map((item, idx) => (
            <CartItemRow key={item.cartKey} item={item}
              onDelta={d => cart.changeQty(idx, d)}
              onQtyChange={v => cart.setQty(idx, v)}
              onQtyBlur={() => cart.normalizeQty(idx)}
              onEdit={patch => { cart.editItem(idx, patch); toast('Item diubah ✏️'); }} />
          ))}
        </div>

        <CustomItemForm
          onAdd={(n, p, t) => { cart.addCustom(n, p, t); toast('Masuk keranjang!'); }}
          onInvalid={() => toast('Isi data dadakan!')} />

        <PaymentBox cart={cart} />

        <div className="border-t pt-4">
          {fee > 0 && (
            <div className="mb-3 space-y-1 text-sm">
              <div className="flex justify-between text-[#766E68] font-medium"><span>Subtotal</span><span>{rp(subtotal)}</span></div>
              <div className="flex justify-between text-[#33567D] font-medium"><span>🛵 Ongkir</span><span>+ {rp(fee)}</span></div>
            </div>
          )}
          {dpActive && (
            <div className="mb-3 space-y-1 text-sm">
              <div className="flex justify-between text-[#766E68] font-medium"><span>Total</span><span>{rp(total)}</span></div>
              <div className="flex justify-between text-[#2E5E3E] font-medium"><span>DP ({cart.dpMethod})</span><span>− {rp(dp)}</span></div>
            </div>
          )}
          {dpLunas && (
            <div className="mb-3 space-y-1 text-sm">
              <div className="flex justify-between text-[#766E68] font-medium"><span>Total</span><span>{rp(total)}</span></div>
              <div className="flex justify-between text-[#2E5E3E] font-medium"><span>Uang diterima ({cart.dpMethod})</span><span>{rp(dp)}</span></div>
            </div>
          )}
          <div className="flex justify-between items-center mb-4">
            <span className="text-sm text-[#766E68] font-medium">{dpLunas ? 'Kembalian' : dpActive ? 'Sisa Bayar' : 'Total'}</span>
            <span className={`text-2xl font-semibold ${dpLunas ? 'text-[#2E5E3E]' : 'text-[#94474A]'}`}>{rp(dpLunas ? change : remainder)}</span>
          </div>
          <div className="flex gap-2">
            {editingOrderId && <button onClick={onCancelEdit} className="bg-[#F1EBE5] text-[#766E68] font-medium px-3 rounded-2xl text-sm">Batal</button>}
            <button onClick={onPrint} className="bg-[#E0EAF5] text-[#33567D] font-semibold px-3 rounded-2xl text-xl">🖨️</button>
            <button onClick={onSubmit} className="flex-1 bg-[#F0C9C4] text-[#4A2020] font-semibold py-3.5 rounded-2xl shadow-lg active:scale-95 text-sm">
              {editingOrderId ? 'Update Pesanan 🔄' : 'Kirim ke Dapur ✅'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
