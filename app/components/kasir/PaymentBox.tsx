'use client';
import type { CartApi } from '../../hooks/useCart';
import { rp } from '../../lib/format';
import { PAID_METHODS, type PaymentMethod } from '../../types';

export default function PaymentBox({ cart }: { cart: CartApi }) {
  const {
    paymentMethod, setPaymentMethod, cashGiven, setCashGiven,
    dpAmount, setDpAmount, dpMethod, setDpMethod, total, dp, remainder, dpActive, dpLunas, change,
  } = cart;

  // Bagian DP tampil saat metode "DP", atau saat order lama yang sudah ada DP-nya dilunasi.
  const showDp = paymentMethod === 'DP' || (paymentMethod !== 'Belum Bayar' && dp > 0);
  const given = parseInt(cashGiven) || 0;

  const dpQuick = [
    { label: '30%', val: Math.round(total * 0.3) },
    { label: '50%', val: Math.round(total * 0.5) },
    { label: '100rb', val: 100000 },
  ];

  return (
    <div className="bg-orange-50 p-3.5 rounded-2xl mb-4 border border-orange-100">
      <div className="flex justify-between items-center mb-2">
        <span className="text-xs font-bold text-orange-800">Metode Bayar</span>
        <select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value as PaymentMethod)} className="text-xs font-bold p-1.5 rounded-lg border-2 border-orange-200 outline-none bg-white">
          <option value="Belum Bayar">⏳ Nanti</option>
          <option value="DP">💸 DP (Uang Muka)</option>
          <option value="Cash">💵 Cash</option>
          <option value="QRIS Mandiri">📱 Mandiri</option>
          <option value="QRIS Gopay">📱 Gopay</option>
        </select>
      </div>

      {showDp && (
        <div className="pt-2 border-t border-orange-200 border-dashed">
          <p className="text-[10px] font-black text-orange-600 uppercase tracking-wider mb-1.5">
            {paymentMethod === 'DP' ? '💸 Uang Muka (DP)' : '💸 DP yang sudah dibayar'}
          </p>
          <input type="number" inputMode="numeric" placeholder="Nominal DP..." value={dpAmount} onChange={e => setDpAmount(e.target.value)} className={`w-full p-2.5 rounded-xl text-sm font-bold border-2 outline-none mb-2 ${dpLunas ? 'border-green-300 bg-green-50' : 'border-orange-200'}`} />
          <div className="flex gap-1.5 mb-2">
            {dpQuick.map(b => (
              <button key={b.label} onClick={() => setDpAmount(String(b.val))} className="flex-1 py-1.5 bg-white border border-orange-200 rounded-lg text-xs font-black text-orange-700">{b.label}</button>
            ))}
          </div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10px] font-bold text-orange-800 shrink-0">DP via</span>
            <select value={dpMethod} onChange={e => setDpMethod(e.target.value as typeof dpMethod)} className="flex-1 text-xs font-bold p-1.5 rounded-lg border-2 border-orange-200 outline-none bg-white">
              {PAID_METHODS.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          {dpLunas && (
            <div className="bg-white p-2.5 rounded-xl border border-green-200 mb-1">
              <div className="flex justify-between">
                <span className="text-[10px] font-black text-green-500 uppercase self-center">Kembalian</span>
                <span className="text-lg font-black text-green-600">{rp(change)}</span>
              </div>
              <p className="text-[10px] font-bold text-green-600 mt-1">Uang ≥ total, otomatis dicatat LUNAS via {dpMethod}.</p>
            </div>
          )}
          {dpActive && (
            <div className="flex justify-between bg-white p-2.5 rounded-xl border border-orange-100 mb-1">
              <span className="text-[10px] font-black text-orange-400 uppercase self-center">Sisa Bayar</span>
              <span className="text-lg font-black text-orange-600">{rp(total - dp)}</span>
            </div>
          )}
        </div>
      )}

      {paymentMethod === 'Cash' && (
        <div className={`pt-2 border-t border-orange-200 border-dashed ${showDp ? 'mt-2' : ''}`}>
          <input type="number" inputMode="numeric" placeholder={dp > 0 ? 'Uang untuk pelunasan...' : 'Nominal uang...'} value={cashGiven} onChange={e => setCashGiven(e.target.value)} className="w-full p-2.5 rounded-xl text-sm font-bold border-2 border-orange-200 outline-none mb-2" />
          <div className="flex gap-1.5">
            {[{ label: 'Pas', val: remainder.toString() }, { label: '50rb', val: '50000' }, { label: '100rb', val: '100000' }].map(b => (
              <button key={b.label} onClick={() => setCashGiven(b.val)} className="flex-1 py-1.5 bg-white border border-orange-200 rounded-lg text-xs font-black text-orange-700">{b.label}</button>
            ))}
          </div>
          {given > 0 && (
            <div className="mt-2 text-right bg-white p-2.5 rounded-xl border border-orange-100">
              <p className="text-[10px] font-black text-orange-400 uppercase">Kembalian</p>
              <p className="text-lg font-black text-orange-600">{rp(Math.max(0, given - remainder))}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
