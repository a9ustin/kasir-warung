'use client';
import { useState } from 'react';
import { rp, unitPrice, variantLabel } from '../../lib/format';
import { dpOf, remainderOf } from '../../lib/payment';
import { fmtPickup, relativeLabel } from '../../lib/schedule';
import { PAID_METHODS, type Order, type PaymentMethod } from '../../types';

export default function OrderCard({ order: o, now, onPrint, onEdit, onDelete, onStatus, onPayment, onToggleItem, onCopy }: {
  order: Order;
  now: Date;
  onPrint: (o: Order, cashGiven: string) => void;
  onEdit: (o: Order) => void;
  onDelete: (id: string) => void;
  onStatus: (id: string, s: Order['status']) => void;
  onPayment: (id: string, p: PaymentMethod) => void;
  onToggleItem: (orderId: string, idx: number) => void;
  onCopy: (o: Order) => void;
}) {
  const [cashGiven, setCashGiven] = useState('');
  const dp = dpOf(o);
  const sisa = remainderOf(o);       // yang masih harus dibayar di luar DP
  const isDP = o.payment_method === 'DP';
  const given = parseInt(cashGiven) || 0;
  const fee = o.is_delivery ? Number(o.delivery_fee) || 0 : 0;

  return (
    <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 mb-4 shadow-sm">
      <div className="flex justify-between items-start mb-2">
        <p className="font-black text-lg">{o.queue_no ? <span className="text-orange-600">#{o.queue_no} </span> : null}{o.customer_name}</p>
        <div className="flex flex-col gap-1.5 items-end">
          <div className="flex gap-1.5">
            <button onClick={() => onPrint(o, cashGiven)} className="text-[11px] bg-blue-100 text-blue-700 px-2 py-1 rounded-lg font-black">🖨️</button>
            <button onClick={() => onEdit(o)} className="text-[11px] bg-yellow-400 text-white px-2 py-1 rounded-lg font-bold">Edit</button>
            <button onClick={() => onDelete(o.id)} className="text-[11px] bg-red-500 text-white px-2 py-1 rounded-lg font-bold">Batal</button>
          </div>
          <button onClick={() => onCopy(o)} className="text-[10px] bg-green-100 text-green-700 px-2 py-1 rounded-lg font-black border border-green-200">📋 WA</button>
        </div>
      </div>

      {o.is_dine_in && (
        <div className="mb-3 px-3 py-2 rounded-xl border border-green-200 bg-green-50 text-green-800 text-xs font-black">🍽️ Dine In</div>
      )}
      {o.is_delivery && (
        <div className="mb-3 px-3 py-2 rounded-xl border border-teal-200 bg-teal-50 text-teal-800">
          <p className="text-xs font-black">🛵 Diantar{o.delivery_address ? ` ke ${o.delivery_address}` : ''}</p>
          <p className="text-[10px] font-bold text-teal-600">{fee > 0 ? `Ongkir ${rp(fee)}` : 'Ongkir gratis'}</p>
        </div>
      )}

      {o.pickup_at && (() => {
        const r = relativeLabel(o.pickup_at, now);
        return (
          <div className={`mb-3 px-3 py-2 rounded-xl border text-xs font-black ${r.urgent ? 'bg-red-50 text-red-600 border-red-200' : 'bg-indigo-50 text-indigo-700 border-indigo-200'}`}>
            📅 {o.is_delivery ? 'Antar' : 'Ambil'} {fmtPickup(o.pickup_at)} · {r.text}
          </div>
        );
      })()}

      <select value={o.payment_method} onChange={e => onPayment(o.id, e.target.value as PaymentMethod)}
        className={`text-[10px] font-bold p-1.5 rounded-lg border mb-3 outline-none ${o.payment_method === 'Belum Bayar' ? 'bg-red-50 text-red-600 border-red-200' : isDP ? 'bg-yellow-50 text-yellow-700 border-yellow-300' : 'bg-green-50 text-green-700 border-green-200'}`}>
        <option value="Belum Bayar">Belum Lunas</option>
        {(isDP || dp > 0) && <option value="DP">DP (belum lunas)</option>}
        <option value="Cash">Lunas (Cash)</option>
        <option value="QRIS Mandiri">Lunas (QRIS Mandiri)</option>
        <option value="QRIS Gopay">Lunas (QRIS Gopay)</option>
      </select>

      {/* Ringkasan DP */}
      {dp > 0 && (
        <div className={`mb-3 p-3 rounded-xl border ${isDP ? 'bg-yellow-50 border-yellow-200' : 'bg-green-50 border-green-200'}`}>
          <div className="flex justify-between text-[11px] font-bold text-gray-600">
            <span>DP ({o.dp_method ?? 'Cash'})</span><span>{rp(dp)}</span>
          </div>
          <div className="flex justify-between text-sm font-black mt-0.5">
            <span className={isDP ? 'text-yellow-700' : 'text-green-700'}>{isDP ? 'Sisa bayar' : 'Sisa (dilunasi)'}</span>
            <span className={isDP ? 'text-yellow-700' : 'text-green-700'}>{rp(sisa)}</span>
          </div>
          {isDP && (
            <div className="mt-2">
              <p className="text-[10px] font-bold text-yellow-700 mb-1">Lunasi sekarang via:</p>
              <div className="flex gap-1.5">
                {PAID_METHODS.map(m => (
                  <button key={m} onClick={() => onPayment(o.id, m)} className="flex-1 py-1.5 bg-white border border-yellow-300 rounded-lg text-[10px] font-black text-yellow-800">
                    {m === 'Cash' ? '💵 Cash' : m === 'QRIS Mandiri' ? '📱 Mandiri' : '📱 Gopay'}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {o.payment_method === 'Cash' && (
        <div className="mb-3 p-3 bg-orange-50 rounded-xl border border-orange-100">
          <p className="text-[10px] font-bold text-orange-800 mb-1">Kalkulator Kembalian{dp > 0 ? ` (sisa ${rp(sisa)})` : ''}</p>
          <input type="number" placeholder="Nominal uang..." value={cashGiven} onChange={e => setCashGiven(e.target.value)} className="w-full p-2 rounded-lg text-xs font-bold border border-orange-200 outline-none mb-1.5" />
          <div className="flex gap-1 mb-1.5">
            {[{ l: 'Pas', v: sisa.toString() }, { l: '50rb', v: '50000' }, { l: '100rb', v: '100000' }].map(b => (
              <button key={b.l} onClick={() => setCashGiven(b.v)} className="px-2 py-1 bg-white border border-orange-200 rounded text-[10px] font-black text-orange-700">{b.l}</button>
            ))}
          </div>
          {given > 0 && (
            <div className="flex justify-between bg-white p-2 rounded border border-orange-100">
              <span className="text-[10px] font-bold text-orange-400">Kembali:</span>
              <span className="text-sm font-black text-orange-600">{rp(Math.max(0, given - sisa))}</span>
            </div>
          )}
        </div>
      )}

      <div className="space-y-1.5 mb-4 bg-white p-3 rounded-xl border border-gray-100">
        {o.items.map((it, i) => (
          <div key={i} className="flex items-start gap-2 cursor-pointer" onClick={() => onToggleItem(o.id, i)}>
            <input type="checkbox" checked={it.isDone} readOnly className="mt-1 w-4 h-4 rounded pointer-events-none" />
            <div className="flex-1">
              <div className="flex justify-between">
                <p className={`text-sm font-bold ${it.isDone ? 'line-through text-gray-400' : ''}`}>{it.qty}x {it.name}</p>
                <span className="text-gray-400 text-[11px]">{rp(Number(it.qty) * unitPrice(it))}</span>
              </div>
              {it.selectedVariants?.length > 0 && <p className="text-[10px] text-orange-500 font-semibold">{variantLabel(it.selectedVariants)}</p>}
              <div className="flex gap-1.5 mt-0.5">
                <span className={`text-[9px] font-bold px-1.5 rounded ${it.orderType === 'Take Away' ? 'bg-orange-100 text-orange-600' : 'bg-green-100 text-green-600'}`}>{it.orderType}</span>
                {it.note && <span className="text-[10px] text-red-400 italic">- {it.note}</span>}
              </div>
            </div>
          </div>
        ))}
      </div>

      {fee > 0 && (
        <div className="flex justify-between text-[11px] font-bold text-teal-600 border-t pt-2">
          <span>🛵 Ongkir</span><span>{rp(fee)}</span>
        </div>
      )}
      <div className={`flex justify-between items-center ${fee > 0 ? 'pt-1' : 'border-t pt-3'} mb-3`}>
        <span className="text-xs font-black text-gray-400 uppercase">Total</span>
        <span className="text-base font-black text-orange-600">{rp(o.total)}</span>
      </div>
      {(o.status === 'To Do' || o.status === 'In Progress') && (
        <button onClick={() => onStatus(o.id, 'Done')} className="w-full bg-green-600 text-white py-2.5 rounded-xl font-black text-xs">Siap Saji ✅</button>
      )}
    </div>
  );
}
