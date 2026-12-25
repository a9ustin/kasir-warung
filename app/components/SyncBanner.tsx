'use client';
import { rp } from '../lib/format';
import type { Pending } from '../lib/outbox';

export default function SyncBanner({ online, pending, onFlush }: { online: boolean; pending: Pending[]; onFlush: () => void }) {
  if (online && pending.length === 0) return null;
  const err = pending.find(p => p.lastError);
  return (
    <div className="sticky top-[61px] z-30 px-4 md:px-8 max-w-7xl mx-auto pt-3 space-y-2">
      {!online && (
        <div className="px-4 py-2.5 rounded-2xl bg-[#3B3633] text-white text-xs font-medium">
          📡 Offline. Kasir tetap bisa dipakai: pesanan baru disimpan di HP dan terkirim otomatis begitu internet kembali. Nota tetap bisa dicetak.
        </div>
      )}
      {pending.length > 0 && (
        <div className="px-4 py-3 rounded-2xl bg-[#FDF6DE] border border-[#EBD38A] text-[#6F5410] text-xs font-medium flex items-start gap-3">
          <div className="flex-1">
            <p className="font-semibold">⏳ {pending.length} pesanan menunggu terkirim</p>
            <p className="font-semibold mt-0.5">{pending.map(p => `${p.name} (${rp(p.total)})`).join(' · ')}</p>
            {err && <p className="text-[#94474A] mt-1">Gagal terkirim: {err.lastError}. Pesanan tetap aman di HP ini.</p>}
          </div>
          {online && <button onClick={onFlush} className="shrink-0 bg-[#F3DFA2] text-[#6F5410] font-semibold px-3 py-2 rounded-xl">Kirim sekarang</button>}
        </div>
      )}
    </div>
  );
}
