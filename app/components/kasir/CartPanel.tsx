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
    <div className={`xl:col-span-4 bg-white rounded-3xl border shadow-sm xl:sticky top-20 max-h-[calc(100vh-5rem)] overflow-y-auto ${mobileOpen ? 'fixed inset-0 z-[60] rounded-none max-h-screen' : 'hidden xl:block'}`}>
      <div className="p-5">
        <div className="flex justify-between items-center mb-4 border-b pb-3">
          <h2 className="font-black text-lg">Check <span className="text-orange-600">Order</span> <span className="ml-1 text-xs font-black bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full align-middle">#{queueNo}</span></h2>
          <div className="flex gap-2">
            {editingOrderId && <span className="text-xs bg-orange-100 text-orange-700 px-2 py-1 rounded-full">Edit Mode</span>}
            {mobileOpen && <button onClick={onCloseMobile} className="text-gray-500 font-bold text-sm bg-gray-100 px-3 py-1.5 rounded-xl">✕</button>}
          </div>
        </div>
        <ModernInput placeholder="Nama Pelanggan" className="mb-2 text-sm" value={cart.customerName} onChange={e => cart.setCustomerName(e.target.value)} />
        <ModernInput placeholder="Catatan (Meja, dll)" className="mb-3 text-sm" value={cart.orderNote} onChange={e => cart.setOrderNote(e.target.value)} />
        <DeliveryBox cart={cart} />
        {!cart.isDineIn && <ScheduleBox cart={cart} />}

        <div className="flex flex-col gap-2 mb-4 max-h-[35vh] overflow-y-auto pr-1">
          {items.length === 0 && <p className="text-center text-gray-400 py-8 border-2 border-dashed rounded-2xl text-sm">Keranjang kosong</p>}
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
              <div className="flex justify-between text-gray-500 font-bold"><span>Subtotal</span><span>{rp(subtotal)}</span></div>
              <div className="flex justify-between text-teal-600 font-bold"><span>🛵 Ongkir</span><span>+ {rp(fee)}</span></div>
            </div>
          )}
          {dpActive && (
            <div className="mb-3 space-y-1 text-sm">
              <div className="flex justify-between text-gray-500 font-bold"><span>Total</span><span>{rp(total)}</span></div>
              <div className="flex justify-between text-green-600 font-bold"><span>DP ({cart.dpMethod})</span><span>− {rp(dp)}</span></div>
            </div>
          )}
          {dpLunas && (
            <div className="mb-3 space-y-1 text-sm">
              <div className="flex justify-between text-gray-500 font-bold"><span>Total</span><span>{rp(total)}</span></div>
              <div className="flex justify-between text-green-600 font-bold"><span>Uang diterima ({cart.dpMethod})</span><span>{rp(dp)}</span></div>
            </div>
          )}
          <div className="flex justify-between items-center mb-4">
            <span className="text-sm text-gray-500 font-bold">{dpLunas ? 'Kembalian' : dpActive ? 'Sisa Bayar' : 'Total'}</span>
            <span className={`text-2xl font-black ${dpLunas ? 'text-green-600' : 'text-orange-600'}`}>{rp(dpLunas ? change : remainder)}</span>
          </div>
          <div className="flex gap-2">
            {editingOrderId && <button onClick={onCancelEdit} className="bg-gray-100 text-gray-500 font-bold px-3 rounded-2xl text-sm">Batal</button>}
            <button onClick={onPrint} className="bg-blue-100 text-blue-700 font-black px-3 rounded-2xl text-xl">🖨️</button>
            <button onClick={onSubmit} className="flex-1 bg-orange-600 text-white font-black py-3.5 rounded-2xl shadow-lg active:scale-95 text-sm">
              {editingOrderId ? 'Update Pesanan 🔄' : 'Kirim ke Dapur ✅'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
