'use client';
import { useState } from 'react';
import { rp } from '../lib/format';
import { estimate, itemVariantText, type CartLine } from './cart';

/** Keranjang pelanggan: ubah jumlah, bungkus/makan di sini, tambah pesanan di luar menu, lalu kirim. */
export default function CartSheet({ lines, setLines, tableLabel, isKasirTable, service, setService, adding, name, setName, busy, error, onSubmit, onClose }: {
  lines: CartLine[]; setLines: (fn: (p: CartLine[]) => CartLine[]) => void;
  tableLabel: string; isKasirTable: boolean; service: 'DINE' | 'PICKUP'; setService: (s: 'DINE' | 'PICKUP') => void;
  adding: boolean; name: string; setName: (s: string) => void;
  busy: boolean; error: string; onSubmit: () => void; onClose: () => void;
}) {
  const [cName, setCName] = useState('');
  const [cQty, setCQty] = useState(1);
  const { total, hasCustom, count } = estimate(lines);
  const pickup = service === 'PICKUP';
  const input = 'w-full bg-gray-50 border-2 border-gray-200 focus:border-orange-500 rounded-2xl px-3.5 py-2.5 text-sm font-bold text-gray-900 outline-none placeholder:text-gray-400';

  const upd = (key: string, patch: Partial<CartLine>) => setLines(p => p.map(l => l.key === key ? { ...l, ...patch } : l));
  const bump = (key: string, d: number) => setLines(p => p.flatMap(l => l.key !== key ? [l] : l.qty + d <= 0 ? [] : [{ ...l, qty: Math.min(20, l.qty + d) }]));
  const addCustom = () => {
    const n = cName.trim();
    if (!n) return;
    setLines(p => [...p, { key: `custom-${Date.now()}`, name: n, custom: true, qty: cQty, note: '', takeaway: pickup, variants: [], unit: null }]);
    setCName(''); setCQty(1);
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/50 flex items-end sm:items-center justify-center" onClick={onClose}>
      <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="px-5 pt-5 pb-3 flex items-center justify-between border-b border-gray-100">
          <div>
            <h2 className="font-black text-xl">{adding ? 'Tambah pesanan' : 'Keranjang'}</h2>
            <p className="text-xs font-bold text-gray-400">{isKasirTable ? 'Pesan di kasir' : `Meja: ${tableLabel}`}</p>
            {!adding && (
              <label className="flex items-center gap-1.5 mt-0.5">
                <span className="text-xs font-bold text-gray-400">Nama:</span>
                <input value={name} onChange={e => setName(e.target.value)} maxLength={40} placeholder="Boleh dikosongkan"
                  className="min-w-0 w-44 bg-transparent border-b border-dashed border-gray-300 focus:border-orange-500 text-xs font-black text-gray-900 outline-none placeholder:text-gray-300 placeholder:font-bold py-0.5" />
              </label>
            )}
          </div>
          <button onClick={onClose} className="text-gray-400 text-3xl leading-none">×</button>
        </div>

        <div className="overflow-y-auto px-5 py-4 space-y-4">
          {isKasirTable && !adding && (
            <div className="grid grid-cols-2 gap-2 bg-gray-100 p-1 rounded-2xl">
              {([['DINE', 'Dine In'], ['PICKUP', 'Pick Up (bungkus)']] as const).map(([v, label]) => (
                <button key={v} type="button" onClick={() => setService(v)}
                  className={`py-2 rounded-xl text-xs font-black ${service === v ? 'bg-white shadow text-orange-600' : 'text-gray-500'}`}>{label}</button>
              ))}
            </div>
          )}

          {lines.length === 0 && <p className="text-center text-sm font-bold text-gray-400 py-6">Keranjang masih kosong.</p>}
          <div className="space-y-3">
            {lines.map(l => (
              <div key={l.key} className="border border-gray-100 rounded-2xl p-3">
                <div className="flex justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-black text-sm leading-snug">{l.name}</p>
                    {itemVariantText(l) && <p className="text-xs font-bold text-gray-500">{itemVariantText(l)}</p>}
                    {l.note && <p className="text-xs font-medium text-gray-400">“{l.note}”</p>}
                    {l.custom && <p className="text-[11px] font-black text-amber-600">di luar menu · harga ditentukan kasir</p>}
                  </div>
                  <p className="font-black text-sm text-orange-600 whitespace-nowrap">{l.unit == null ? 'harga menyusul' : rp(l.unit * l.qty)}</p>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  {!pickup ? (
                    <button type="button" onClick={() => upd(l.key, { takeaway: !l.takeaway })}
                      className={`text-[11px] font-black px-2.5 py-1 rounded-full ${l.takeaway ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'}`}>
                      {l.takeaway ? '🥡 Bungkus' : '🍽️ Makan di sini'}
                    </button>
                  ) : <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-blue-100 text-blue-700">🥡 Bungkus</span>}
                  <div className="flex items-center bg-gray-100 rounded-xl">
                    <button type="button" onClick={() => bump(l.key, -1)} className="w-9 h-9 font-black text-gray-700">{l.qty === 1 ? '🗑' : '−'}</button>
                    <span className="w-7 text-center font-black text-sm">{l.qty}</span>
                    <button type="button" onClick={() => bump(l.key, 1)} className="w-9 h-9 font-black text-gray-700">+</button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-amber-50/60 border border-amber-100 rounded-2xl p-3">
            <p className="text-xs font-black text-amber-700 mb-2">➕ Pesan di luar menu</p>
            <div className="flex gap-2">
              <input value={cName} onChange={e => setCName(e.target.value)} maxLength={60} placeholder="Mau pesan apa?" className={input} />
              <input type="number" min={1} max={20} value={cQty} onChange={e => setCQty(Math.min(20, Math.max(1, Number(e.target.value) || 1)))} className={`${input} !w-16 text-center`} />
            </div>
            <button type="button" onClick={addCustom} disabled={!cName.trim()} className="mt-2 w-full text-xs font-black bg-amber-500 disabled:bg-gray-300 text-white py-2 rounded-xl">Tambahkan ke keranjang</button>
            <p className="text-[11px] font-medium text-gray-500 mt-1.5">Harganya nanti diisi kasir.</p>
          </div>

        </div>

        <div className="px-5 pb-5 pt-3 border-t border-gray-100">
          {error && <p className="text-xs font-bold text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2 mb-2">{error}</p>}
          <div className="flex items-baseline justify-between mb-2">
            <span className="text-xs font-bold text-gray-500">{count} item</span>
            <span className="font-black text-lg">{rp(total)}{hasCustom && <span className="text-xs text-amber-600"> + menyusul</span>}</span>
          </div>
          <button type="button" onClick={onSubmit} disabled={busy || lines.length === 0}
            className="w-full bg-orange-600 disabled:bg-gray-300 text-white font-black py-3.5 rounded-2xl active:scale-95">
            {busy ? 'Mengirim...' : adding ? 'Kirim tambahan' : 'Kirim pesanan'}
          </button>
          <p className="text-[11px] text-gray-400 font-medium text-center mt-2">Pesanan dikonfirmasi kasir dulu. Bayar di kasir ya.</p>
        </div>
      </div>
    </div>
  );
}
