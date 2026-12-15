'use client';
import { useEffect, useState } from 'react';
import type { CardKind } from '../lib/cards';
import { renderPreviews } from '../lib/cards';
import { SHOP } from '../lib/shop';

export default function CardSheet({ open, onClose, onPrint, autoReview, onAutoReview }: {
  open: boolean; onClose: () => void; onPrint: (k: CardKind) => void;
  autoReview: boolean; onAutoReview: (on: boolean) => void;
}) {
  const [previews, setPreviews] = useState<{ contact: string; review: string } | null>(null);
  const missingLinks = !SHOP.gofoodUrl || !SHOP.shopeefoodUrl;

  useEffect(() => {
    if (!open) return;
    let alive = true;
    renderPreviews().then(p => { if (alive) setPreviews(p); }).catch(console.error);
    return () => { alive = false; };
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] bg-black/50 flex items-end sm:items-center justify-center" onClick={onClose}>
      <div className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="px-5 pt-5 pb-3 flex justify-between items-center border-b border-gray-100">
          <h2 className="font-black text-xl">🎴 Cetak <span className="text-orange-600">Kartu</span></h2>
          <button onClick={onClose} className="text-gray-400 text-3xl leading-none">×</button>
        </div>

        <div className="p-5 space-y-5">
          {missingLinks && (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold rounded-2xl p-3">
              Link {!SHOP.gofoodUrl && 'GoFood'}{!SHOP.gofoodUrl && !SHOP.shopeefoodUrl && ' & '}{!SHOP.shopeefoodUrl && 'ShopeeFood'} belum diisi di <code>app/lib/shop.ts</code>, jadi QR-nya belum muncul di kartu ulasan.
            </div>
          )}

          <div>
            <p className="text-xs font-black text-gray-500 uppercase tracking-wider mb-2">Kartu kontak</p>
            {previews ? <img src={previews.contact} alt="Kartu kontak" className="w-full rounded-xl border border-gray-200" /> : <div className="h-32 bg-gray-50 rounded-xl animate-pulse" />}
            <p className="text-[11px] text-gray-400 mt-1.5">Tercetak memanjang. Sobek lalu putar kertas, jadi seukuran kartu nama.</p>
            <button onClick={() => onPrint('contact')} className="mt-2 w-full bg-orange-600 text-white font-black py-3 rounded-2xl text-sm active:scale-95">🖨️ Cetak kartu kontak</button>
          </div>

          <div>
            <p className="text-xs font-black text-gray-500 uppercase tracking-wider mb-2">Kartu ulasan</p>
            {previews ? <img src={previews.review} alt="Kartu ulasan" className="w-48 mx-auto rounded-xl border border-gray-200" /> : <div className="h-48 w-32 mx-auto bg-gray-50 rounded-xl animate-pulse" />}
            <button onClick={() => onPrint('review')} className="mt-3 w-full bg-orange-600 text-white font-black py-3 rounded-2xl text-sm active:scale-95">🖨️ Cetak kartu ulasan</button>
          </div>

          <button onClick={() => onPrint('both')} className="w-full bg-gray-900 text-white font-black py-3 rounded-2xl text-sm active:scale-95">Cetak keduanya</button>

          <label className="flex items-start gap-3 bg-gray-50 border border-gray-200 rounded-2xl p-4 cursor-pointer">
            <input type="checkbox" checked={autoReview} onChange={e => onAutoReview(e.target.checked)} className="w-5 h-5 mt-0.5 accent-orange-600" />
            <span>
              <span className="block text-sm font-black text-gray-800">Cetak kartu ulasan otomatis di bawah nota</span>
              <span className="block text-[11px] text-gray-500 mt-0.5">Setiap kali kamu menekan 🖨️ untuk nota, kartu ulasan ikut tercetak sebagai potongan terpisah. Diingat di HP ini.</span>
            </span>
          </label>
        </div>
      </div>
    </div>
  );
}
