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
    <div className="bg-[#FBF8F5] p-4 rounded-2xl border border-[#F0EAE3] mb-4">
      <div className="flex justify-between items-start mb-2">
        <p className="font-semibold text-lg">{o.queue_no ? <span className="text-[#94474A]">#{o.queue_no} </span> : null}{o.customer_name}</p>
        <div className="flex flex-col gap-1.5 items-end">
          <div className="flex gap-1.5">
            <button onClick={() => onPrint(o, cashGiven)} className="text-[11px] bg-[#E0EAF5] text-[#33567D] px-2 py-1 rounded-lg font-semibold">🖨️</button>
            <button onClick={() => onEdit(o)} className="text-[11px] bg-[#FDF6DE] text-[#6F5410] px-2 py-1 rounded-lg font-medium">Edit</button>
            <button onClick={() => onDelete(o.id)} className="text-[11px] bg-[#F8ECEA] text-[#94474A] px-2 py-1 rounded-lg font-medium">Batal</button>
          </div>
          <button onClick={() => onCopy(o)} className="text-[10px] bg-[#E1EEE2] text-[#2E5E3E] px-2 py-1 rounded-lg font-semibold border border-[#CFE3D1]">📋 WA</button>
        </div>
      </div>

      {o.is_dine_in && (
        <div className="mb-3 px-3 py-2 rounded-xl border border-[#CFE3D1] bg-[#E1EEE2] text-[#2E5E3E] text-xs font-semibold">🍽️ Dine In</div>
      )}
      {o.is_delivery && (
        <div className="mb-3 px-3 py-2 rounded-xl border border-[#C9D9EE] bg-[#E0EAF5] text-[#33567D]">
          <p className="text-xs font-semibold">🛵 Diantar{o.delivery_address ? ` ke ${o.delivery_address}` : ''}</p>
          <p className="text-[10px] font-medium text-[#33567D]">{fee > 0 ? `Ongkir ${rp(fee)}` : 'Ongkir gratis'}</p>
        </div>
      )}

      {o.pickup_at && (() => {
        const r = relativeLabel(o.pickup_at, now);
        return (
          <div className={`mb-3 px-3 py-2 rounded-xl border text-xs font-semibold ${r.urgent ? 'bg-[#F8ECEA] text-[#94474A] border-[#F0D5D1]' : 'bg-[#E0EAF5] text-[#33567D] border-[#C9D9EE]'}`}>
            📅 {o.is_delivery ? 'Antar' : 'Ambil'} {fmtPickup(o.pickup_at)} · {r.text}
          </div>
        );
      })()}

      <select value={o.payment_method} onChange={e => onPayment(o.id, e.target.value as PaymentMethod)}
        className={`text-[10px] font-medium p-1.5 rounded-lg border mb-3 outline-none ${o.payment_method === 'Belum Bayar' ? 'bg-[#F8ECEA] text-[#94474A] border-[#F0D5D1]' : isDP ? 'bg-[#FDF6DE] text-[#6F5410] border-[#EBD38A]' : 'bg-[#E1EEE2] text-[#2E5E3E] border-[#CFE3D1]'}`}>
        <option value="Belum Bayar">Belum Lunas</option>
        {(isDP || dp > 0) && <option value="DP">DP (belum lunas)</option>}
        <option value="Cash">Lunas (Cash)</option>
        <option value="QRIS Mandiri">Lunas (QRIS Mandiri)</option>
        <option value="QRIS Gopay">Lunas (QRIS Gopay)</option>
      </select>

      {/* Ringkasan DP */}
      {dp > 0 && (
        <div className={`mb-3 p-3 rounded-xl border ${isDP ? 'bg-[#FDF6DE] border-[#F3E7B8]' : 'bg-[#E1EEE2] border-[#CFE3D1]'}`}>
          <div className="flex justify-between text-[11px] font-medium text-[#5C5450]">
            <span>DP ({o.dp_method ?? 'Cash'})</span><span>{rp(dp)}</span>
          </div>
          <div className="flex justify-between text-sm font-semibold mt-0.5">
            <span className={isDP ? 'text-[#6F5410]' : 'text-[#2E5E3E]'}>{isDP ? 'Sisa bayar' : 'Sisa (dilunasi)'}</span>
            <span className={isDP ? 'text-[#6F5410]' : 'text-[#2E5E3E]'}>{rp(sisa)}</span>
          </div>
          {isDP && (
            <div className="mt-2">
              <p className="text-[10px] font-medium text-[#6F5410] mb-1">Lunasi sekarang via:</p>
              <div className="flex gap-1.5">
                {PAID_METHODS.map(m => (
                  <button key={m} onClick={() => onPayment(o.id, m)} className="flex-1 py-1.5 bg-white border border-[#EBD38A] rounded-lg text-[10px] font-semibold text-[#6F5410]">
                    {m === 'Cash' ? '💵 Cash' : m === 'QRIS Mandiri' ? '📱 Mandiri' : '📱 Gopay'}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {o.payment_method === 'Cash' && (
        <div className="mb-3 p-3 bg-[#F6E6E3] rounded-xl border border-[#EBCFCB]">
          <p className="text-[10px] font-medium text-[#94474A] mb-1">Kalkulator Kembalian{dp > 0 ? ` (sisa ${rp(sisa)})` : ''}</p>
          <input type="number" placeholder="Nominal uang..." value={cashGiven} onChange={e => setCashGiven(e.target.value)} className="w-full p-2 rounded-lg text-xs font-medium border border-[#EBCFCB] outline-none mb-1.5" />
          <div className="flex gap-1 mb-1.5">
            {[{ l: 'Pas', v: sisa.toString() }, { l: '50rb', v: '50000' }, { l: '100rb', v: '100000' }].map(b => (
              <button key={b.l} onClick={() => setCashGiven(b.v)} className="px-2 py-1 bg-white border border-[#EBCFCB] rounded text-[10px] font-semibold text-[#94474A]">{b.l}</button>
            ))}
          </div>
          {given > 0 && (
            <div className="flex justify-between bg-white p-2 rounded border border-[#EBCFCB]">
              <span className="text-[10px] font-medium text-[#94474A]">Kembali:</span>
              <span className="text-sm font-semibold text-[#94474A]">{rp(Math.max(0, given - sisa))}</span>
            </div>
          )}
        </div>
      )}

      <div className="space-y-1.5 mb-4 bg-white p-3 rounded-xl border border-[#F0EAE3]">
        {o.items.map((it, i) => (
          <div key={i} className="flex items-start gap-2 cursor-pointer" onClick={() => onToggleItem(o.id, i)}>
            <input type="checkbox" checked={it.isDone} readOnly className="mt-1 w-4 h-4 rounded pointer-events-none" />
            <div className="flex-1">
              <div className="flex justify-between">
                <p className={`text-sm font-medium ${it.isDone ? 'line-through text-[#9A918A]' : ''}`}>{it.qty}x {it.name}</p>
                <span className="text-[#9A918A] text-[11px]">{rp(Number(it.qty) * unitPrice(it))}</span>
              </div>
              {it.selectedVariants?.length > 0 && <p className="text-[10px] text-[#94474A] font-semibold">{variantLabel(it.selectedVariants)}</p>}
              <div className="flex gap-1.5 mt-0.5">
                <span className={`text-[9px] font-medium px-1.5 rounded ${it.orderType === 'Take Away' ? 'bg-[#F6E6E3] text-[#94474A]' : 'bg-[#E1EEE2] text-[#2E5E3E]'}`}>{it.orderType}</span>
                {it.note && <span className="text-[10px] text-[#94474A] italic">- {it.note}</span>}
              </div>
            </div>
          </div>
        ))}
      </div>

      {fee > 0 && (
        <div className="flex justify-between text-[11px] font-medium text-[#33567D] border-t pt-2">
          <span>🛵 Ongkir</span><span>{rp(fee)}</span>
        </div>
      )}
      <div className={`flex justify-between items-center ${fee > 0 ? 'pt-1' : 'border-t pt-3'} mb-3`}>
        <span className="text-xs font-semibold text-[#9A918A] uppercase">Total</span>
        <span className="text-base font-semibold text-[#94474A]">{rp(o.total)}</span>
      </div>
      {(o.status === 'To Do' || o.status === 'In Progress') && (
        <button onClick={() => onStatus(o.id, 'Done')} className="w-full bg-[#E1EEE2] text-[#2E5E3E] py-2.5 rounded-xl font-semibold text-xs">Siap Saji ✅</button>
      )}
    </div>
  );
}
