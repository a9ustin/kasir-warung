'use client';
import { useEffect, useState } from 'react';
import type { CardKind } from '../lib/cards';
import { renderPreviews } from '../lib/cards';
import { SHOP } from '../lib/shop';

export default function CardSheet({ open, onClose, onPrint, autoReview, onAutoReview, density, onDensity }: {
  open: boolean; onClose: () => void; onPrint: (k: CardKind) => void;
  autoReview: boolean; onAutoReview: (on: boolean) => void;
  density: 0 | 1 | 2; onDensity: (v: 0 | 1 | 2) => void;
}) {
  const [previews, setPreviews] = useState<{ contact: string; review: string; maps: string } | null>(null);
  const missing = [!SHOP.gofoodUrl && 'GoFood', !SHOP.shopeefoodUrl && 'ShopeeFood', !SHOP.gmapsUrl && 'Google Maps'].filter(Boolean) as string[];

  useEffect(() => {
    if (!open) return;
    let alive = true;
    renderPreviews().then(p => { if (alive) setPreviews(p); }).catch(console.error);
    return () => { alive = false; };
  }, [open]);

  if (!open) return null;
  const skeleton = <div className="h-48 w-32 mx-auto bg-[#FBF8F5] rounded-xl animate-pulse" />;
  const btn = 'mt-3 w-full bg-[#F0C9C4] text-[#4A2020] font-semibold py-3 rounded-2xl text-sm active:scale-95';
  return (
    <div className="fixed inset-0 z-[90] bg-black/50 flex items-end sm:items-center justify-center" onClick={onClose}>
      <div className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="px-5 pt-5 pb-3 flex justify-between items-center border-b border-[#F0EAE3]">
          <h2 className="font-semibold text-xl">🎴 Cetak <span className="text-[#94474A]">Kartu</span></h2>
          <button onClick={onClose} className="text-[#9A918A] text-3xl leading-none">×</button>
        </div>

        <div className="p-5 space-y-5">
          {missing.length > 0 && (
            <div className="bg-[#FDF6DE] border border-[#F3E7B8] text-[#6F5410] text-xs font-medium rounded-2xl p-3">
              Link {missing.join(' & ')} belum diisi di <code>app/lib/shop.ts</code>, jadi QR-nya belum muncul.
            </div>
          )}

          <div>
            <p className="text-xs font-semibold text-[#766E68] uppercase tracking-wider mb-2">Kartu kontak</p>
            {previews ? <img src={previews.contact} alt="Kartu kontak" className="w-full rounded-xl border border-[#EEE7E0]" /> : <div className="h-32 bg-[#FBF8F5] rounded-xl animate-pulse" />}
            <p className="text-[11px] text-[#9A918A] mt-1.5">Tercetak memanjang. Sobek lalu putar kertas, jadi seukuran kartu nama.</p>
            <button onClick={() => onPrint('contact')} className={btn.replace('mt-3', 'mt-2')}>🖨️ Cetak kartu kontak</button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-xs font-semibold text-[#766E68] uppercase tracking-wider mb-2">Ulasan Google Maps</p>
              {previews ? <img src={previews.maps} alt="Kartu ulasan Google Maps" className="w-full rounded-xl border border-[#EEE7E0]" /> : skeleton}
              <p className="text-[10px] text-[#9A918A] mt-1">Pembeli langsung</p>
              <button onClick={() => onPrint('maps')} className={btn.replace('mt-3', 'mt-1.5')}>🖨️ Cetak</button>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#766E68] uppercase tracking-wider mb-2">Ulasan GoFood & Shopee</p>
              {previews ? <img src={previews.review} alt="Kartu ulasan GoFood dan ShopeeFood" className="w-full rounded-xl border border-[#EEE7E0]" /> : skeleton}
              <p className="text-[10px] text-[#9A918A] mt-1">Pesanan ojol</p>
              <button onClick={() => onPrint('review')} className={btn.replace('mt-3', 'mt-1.5')}>🖨️ Cetak</button>
            </div>
          </div>

          <button onClick={() => onPrint('both')} className="w-full bg-[#3B3633] text-white font-semibold py-3 rounded-2xl text-sm active:scale-95">Cetak kontak + ulasan GoFood & Shopee</button>

          <label className="flex items-start gap-3 bg-[#FBF8F5] border border-[#EEE7E0] rounded-2xl p-4 cursor-pointer">
            <input type="checkbox" checked={autoReview} onChange={e => onAutoReview(e.target.checked)} className="w-5 h-5 mt-0.5 accent-[#94474A]" />
            <span>
              <span className="block text-sm font-semibold text-[#3B3633]">Cetak kartu Google Maps otomatis di bawah nota</span>
              <span className="block text-[11px] text-[#766E68] mt-0.5">Setiap kali kamu menekan 🖨️ untuk nota, kartu ulasan Google Maps ikut tercetak sebagai potongan terpisah. Cocok untuk pembeli langsung. Diingat di HP ini.</span>
            </span>
          </label>

          <div className="bg-[#FBF8F5] border border-[#EEE7E0] rounded-2xl p-4">
            <p className="text-sm font-semibold text-[#3B3633]">Kepekatan cetak</p>
            <p className="text-[11px] text-[#766E68] mt-0.5 mb-2.5">Kalau hasil cetak pucat (misalnya kertas murah), naikkan. Coba cetak kartu di atas untuk melihat hasilnya. Kalau muncul huruf aneh atau tidak ada bedanya, kembalikan ke Normal. Diingat di HP ini.</p>
            <div className="grid grid-cols-3 gap-2">
              {([[0, 'Normal'], [1, 'Pekat'], [2, 'Sangat pekat']] as const).map(([v, label]) => (
                <button key={v} onClick={() => onDensity(v)} className={`py-2.5 rounded-xl text-xs font-semibold border ${density === v ? 'bg-[#F0C9C4] border-[#E3B3AD] text-[#4A2020]' : 'bg-white border-[#EEE7E0] text-[#5C5450]'}`}>{label}</button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
