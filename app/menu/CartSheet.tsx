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
  const input = 'w-full bg-[#FBF8F5] border-2 border-[#EEE7E0] focus:border-[#E3B3AD] rounded-2xl px-3.5 py-2.5 text-sm font-medium text-[#3B3633] outline-none placeholder:text-[#9A918A]';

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
        <div className="px-5 pt-5 pb-3 flex items-center justify-between border-b border-[#F0EAE3]">
          <div>
            <h2 className="font-semibold text-xl">{adding ? 'Tambah pesanan' : 'Keranjang'}</h2>
            <p className="text-xs font-medium text-[#9A918A]">{isKasirTable ? 'Pesan di kasir' : `Meja: ${tableLabel}`}</p>
            {!adding && (
              <label className="flex items-center gap-1.5 mt-0.5">
                <span className="text-xs font-medium text-[#9A918A]">Nama:</span>
                <input value={name} onChange={e => setName(e.target.value)} maxLength={40} placeholder="Boleh dikosongkan"
                  className="min-w-0 w-44 bg-transparent border-b border-dashed border-[#E3DBD3] focus:border-[#E3B3AD] text-xs font-semibold text-[#3B3633] outline-none placeholder:text-[#C9C1B9] placeholder:font-medium py-0.5" />
              </label>
            )}
          </div>
          <button onClick={onClose} className="text-[#9A918A] text-3xl leading-none">×</button>
        </div>

        <div className="overflow-y-auto px-5 py-4 space-y-4">
          {isKasirTable && !adding && (
            <div className="grid grid-cols-2 gap-2 bg-[#F1EBE5] p-1 rounded-2xl">
              {([['DINE', 'Dine In'], ['PICKUP', 'Pick Up (bungkus)']] as const).map(([v, label]) => (
                <button key={v} type="button" onClick={() => setService(v)}
                  className={`py-2 rounded-xl text-xs font-semibold ${service === v ? 'bg-white shadow text-[#94474A]' : 'text-[#766E68]'}`}>{label}</button>
              ))}
            </div>
          )}

          {lines.length === 0 && <p className="text-center text-sm font-medium text-[#9A918A] py-6">Keranjang masih kosong.</p>}
          <div className="space-y-3">
            {lines.map(l => (
              <div key={l.key} className="border border-[#F0EAE3] rounded-2xl p-3">
                <div className="flex justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm leading-snug">{l.name}</p>
                    {itemVariantText(l) && <p className="text-xs font-medium text-[#766E68]">{itemVariantText(l)}</p>}
                    {l.note && <p className="text-xs font-normal text-[#9A918A]">“{l.note}”</p>}
                    {l.custom && <p className="text-[11px] font-semibold text-[#6F5410]">di luar menu · harga ditentukan kasir</p>}
                  </div>
                  <p className="font-semibold text-sm text-[#94474A] whitespace-nowrap">{l.unit == null ? 'harga menyusul' : rp(l.unit * l.qty)}</p>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  {!pickup ? (
                    <button type="button" onClick={() => upd(l.key, { takeaway: !l.takeaway })}
                      className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${l.takeaway ? 'bg-[#E0EAF5] text-[#33567D]' : 'bg-[#F1EBE5] text-[#5C5450]'}`}>
                      {l.takeaway ? '🥡 Bungkus' : '🍽️ Makan di sini'}
                    </button>
                  ) : <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#E0EAF5] text-[#33567D]">🥡 Bungkus</span>}
                  <div className="flex items-center bg-[#F1EBE5] rounded-xl">
                    <button type="button" onClick={() => bump(l.key, -1)} className="w-9 h-9 font-semibold text-[#5C5450]">{l.qty === 1 ? '🗑' : '−'}</button>
                    <span className="w-7 text-center font-semibold text-sm">{l.qty}</span>
                    <button type="button" onClick={() => bump(l.key, 1)} className="w-9 h-9 font-semibold text-[#5C5450]">+</button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-[#FDF6DE] border border-[#F3E7B8] rounded-2xl p-3">
            <p className="text-xs font-semibold text-[#6F5410] mb-2">➕ Pesan di luar menu</p>
            <div className="flex gap-2">
              <input value={cName} onChange={e => setCName(e.target.value)} maxLength={60} placeholder="Mau pesan apa?" className={input} />
              <input type="number" min={1} max={20} value={cQty} onChange={e => setCQty(Math.min(20, Math.max(1, Number(e.target.value) || 1)))} className={`${input} !w-16 text-center`} />
            </div>
            <button type="button" onClick={addCustom} disabled={!cName.trim()} className="mt-2 w-full text-xs font-semibold bg-[#F3DFA2] disabled:bg-[#EFE9E3] disabled:text-[#9A918A] text-[#6F5410] py-2 rounded-xl">Tambahkan ke keranjang</button>
            <p className="text-[11px] font-normal text-[#766E68] mt-1.5">Harganya nanti diisi kasir.</p>
          </div>

        </div>

        <div className="px-5 pb-5 pt-3 border-t border-[#F0EAE3]">
          {error && <p className="text-xs font-medium text-[#94474A] bg-[#F8ECEA] border border-[#F0D5D1] rounded-xl px-3 py-2 mb-2">{error}</p>}
          <div className="flex items-baseline justify-between mb-2">
            <span className="text-xs font-medium text-[#766E68]">{count} item</span>
            <span className="font-semibold text-lg">{rp(total)}{hasCustom && <span className="text-xs text-[#6F5410]"> + menyusul</span>}</span>
          </div>
          <button type="button" onClick={onSubmit} disabled={busy || lines.length === 0}
            className="w-full bg-[#F0C9C4] disabled:bg-[#EFE9E3] disabled:text-[#9A918A] text-[#4A2020] font-semibold py-3.5 rounded-2xl active:scale-95">
            {busy ? 'Mengirim...' : adding ? 'Kirim tambahan' : 'Kirim pesanan'}
          </button>
          <p className="text-[11px] text-[#9A918A] font-normal text-center mt-2">Pesanan dikonfirmasi kasir dulu. Bayar di kasir ya.</p>
        </div>
      </div>
    </div>
  );
}
