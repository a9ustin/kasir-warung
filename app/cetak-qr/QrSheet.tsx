'use client';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { MENU_URL, SHOP } from '../lib/shop';
import { TABLES } from '../lib/self-order';

const SIZES = {
  9: { label: '9 kartu per lembar A4 (6,5 × 9 cm)', w: 65, h: 90, cols: 3, qr: 45 },
  4: { label: '4 kartu per lembar A4 (9 × 13 cm)', w: 95, h: 135, cols: 2, qr: 68 },
} as const;

/** Halaman cetak QR meja: satu kartu per meja (Kursi 1–3, Lesehan 1–5) + satu kartu Kasir. */
export default function QrSheet() {
  const [per, setPer] = useState<9 | 4>(9);
  const [qrs, setQrs] = useState<Record<string, string>>({});
  const base = MENU_URL.replace(/\/$/, '');
  const sz = SIZES[per];

  useEffect(() => {
    let alive = true;
    (async () => {
      const out: Record<string, string> = {};
      for (const t of TABLES) out[t.code] = await QRCode.toDataURL(`${base}/?meja=${t.code}`, { errorCorrectionLevel: 'M', margin: 1, width: 700 });
      if (alive) setQrs(out);
    })().catch(console.error);
    return () => { alive = false; };
  }, [base]);

  return (
    <div className="min-h-screen bg-gray-100 print:bg-white text-gray-900">
      <style>{`@media print { .no-print { display: none !important; } body { background: #fff !important; } @page { size: A4; margin: 6mm; } .sheet { box-shadow: none !important; padding: 0 !important; } }`}</style>

      <div className="no-print max-w-3xl mx-auto p-5 space-y-3">
        <h1 className="font-black text-2xl">🖨️ Cetak QR <span className="text-orange-600">Meja</span></h1>
        <p className="text-sm font-bold text-gray-500">Cetak di kertas A4, gunting mengikuti garis putus-putus, lalu laminating. Saat mencetak, pilih skala <b>100%</b> (jangan &quot;fit to page&quot;).</p>
        <div className="flex flex-wrap gap-2 items-center">
          {([9, 4] as const).map(n => (
            <button key={n} onClick={() => setPer(n)} className={`text-xs font-black px-3.5 py-2 rounded-xl ${per === n ? 'bg-orange-600 text-white' : 'bg-white border text-gray-600'}`}>{SIZES[n].label}</button>
          ))}
          <button onClick={() => window.print()} className="ml-auto bg-gray-900 text-white font-black text-sm px-5 py-2.5 rounded-xl active:scale-95">Cetak</button>
        </div>
        <p className="text-[11px] font-medium text-gray-400">Alamat di QR: {base}/?meja=… Kalau alamat menu berubah, ubah <code>MENU_URL</code> di <code>app/lib/shop.ts</code> lalu cetak ulang.</p>
      </div>

      <div className="sheet mx-auto bg-white shadow p-[6mm]" style={{ width: '210mm' }}>
        <div className="grid" style={{ gridTemplateColumns: `repeat(${sz.cols}, ${sz.w}mm)`, gap: 0, justifyContent: 'center' }}>
          {TABLES.map(t => (
            <div key={t.code} className="flex flex-col items-center justify-between text-center"
              style={{ width: `${sz.w}mm`, height: `${sz.h}mm`, border: '0.3mm dashed #9ca3af', padding: '4mm', breakInside: 'avoid', pageBreakInside: 'avoid' }}>
              <div className="flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/icons/icon-192.png" alt="" style={{ width: per === 9 ? '8mm' : '11mm', height: per === 9 ? '8mm' : '11mm', borderRadius: '2mm' }} />
                <span className="font-black leading-tight" style={{ fontSize: per === 9 ? '3.6mm' : '5mm' }}>{SHOP.name}</span>
              </div>
              <div className="font-black leading-none" style={{ fontSize: per === 9 ? '9mm' : '13mm' }}>{t.label}</div>
              {qrs[t.code]
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={qrs[t.code]} alt={`QR ${t.label}`} style={{ width: `${sz.qr}mm`, height: `${sz.qr}mm`, imageRendering: 'pixelated' }} />
                : <div style={{ width: `${sz.qr}mm`, height: `${sz.qr}mm` }} className="bg-gray-100 animate-pulse" />}
              <div className="font-bold leading-snug" style={{ fontSize: per === 9 ? '3.1mm' : '4.4mm' }}>
                Scan untuk lihat menu<br />&amp; pesan
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
