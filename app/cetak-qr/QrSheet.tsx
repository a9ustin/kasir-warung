'use client';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { MENU_URL, SHOP } from '../lib/shop';
import { KASIR_TABLE } from '../lib/self-order';
import { useTables } from '../hooks/useTables';

const SIZES = {
  9: { label: '9 kartu per lembar A4 (6,5 × 9 cm)', w: 65, h: 90, cols: 3, qr: 45 },
  4: { label: '4 kartu per lembar A4 (9 × 13 cm)', w: 95, h: 135, cols: 2, qr: 68 },
} as const;

/** Halaman cetak QR meja: satu kartu per meja aktif + satu kartu Kasir. */
export default function QrSheet() {
  const [per, setPer] = useState<9 | 4>(9);
  const [qrs, setQrs] = useState<Record<string, string>>({});
  const tablesApi = useTables();
  const TABLES = [...tablesApi.active, KASIR_TABLE];
  const codesKey = TABLES.map(t => t.code).join('|');
  const [skip, setSkip] = useState<Set<string>>(new Set()); // meja yang tidak dicetak
  const shown = TABLES.filter(t => !skip.has(t.code));
  const toggle = (code: string) => setSkip(p => { const n = new Set(p); n.has(code) ? n.delete(code) : n.add(code); return n; });
  const base = MENU_URL.replace(/\/$/, '');
  const sz = SIZES[per];

  useEffect(() => {
    let alive = true;
    (async () => {
      const out: Record<string, string> = {};
      for (const code of codesKey.split('|').filter(Boolean)) out[code] = await QRCode.toDataURL(`${base}/?meja=${code}`, { errorCorrectionLevel: 'M', margin: 1, width: 700 });
      if (alive) setQrs(out);
    })().catch(console.error);
    return () => { alive = false; };
  }, [base, codesKey]);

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
        <div className="bg-white border rounded-2xl p-3">
          <p className="text-xs font-black text-gray-600 mb-2">Meja yang dicetak ({shown.length} dari {TABLES.length}). Hilangkan centang untuk melewati, misalnya saat hanya mencetak meja baru.</p>
          <div className="flex flex-wrap gap-2">
            {TABLES.map(t => (
              <label key={t.code} className={`flex items-center gap-1.5 text-xs font-black px-3 py-1.5 rounded-xl border cursor-pointer ${skip.has(t.code) ? 'bg-gray-50 text-gray-400' : 'bg-orange-50 border-orange-200 text-orange-700'}`}>
                <input type="checkbox" checked={!skip.has(t.code)} onChange={() => toggle(t.code)} />{t.label}
              </label>
            ))}
          </div>
          <div className="flex gap-2 mt-2">
            <button onClick={() => setSkip(new Set())} className="text-[11px] font-black text-gray-600 underline">Pilih semua</button>
            <button onClick={() => setSkip(new Set(TABLES.map(t => t.code)))} className="text-[11px] font-black text-gray-600 underline">Kosongkan</button>
          </div>
          {tablesApi.missing && <p className="text-[11px] font-bold text-red-600 mt-2">Daftar meja belum aktif (SQL belum dijalankan), jadi hanya kartu Kasir yang tampil.</p>}
        </div>
        <p className="text-[11px] font-medium text-gray-400">Alamat di QR: {base}/?meja=… Kalau alamat menu berubah, ubah <code>MENU_URL</code> di <code>app/lib/shop.ts</code> lalu cetak ulang.</p>
      </div>

      <div className="sheet mx-auto bg-white shadow p-[6mm]" style={{ width: '210mm' }}>
        <div className="grid" style={{ gridTemplateColumns: `repeat(${sz.cols}, ${sz.w}mm)`, gap: 0, justifyContent: 'center' }}>
          {shown.map(t => (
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
