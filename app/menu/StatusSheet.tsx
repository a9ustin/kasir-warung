'use client';
import { useEffect, useRef, useState } from 'react';
import { rp } from '../lib/format';
import { fetchStatus, type Phase, type SoItem, type SoStatus } from '../lib/self-order';
import { itemVariantText } from './cart';

const TITLES: Record<Phase, { icon: string; title: string; sub: string; tone: string }> = {
  pending: { icon: '⏳', title: 'Menunggu konfirmasi kasir', sub: 'Pesananmu sudah terkirim. Tunggu sebentar ya.', tone: 'bg-[#FDF6DE] border-[#F3E7B8] text-[#6F5410]' },
  queued: { icon: '✅', title: 'Pesanan diterima', sub: 'Segera dimasak.', tone: 'bg-[#E1EEE2] border-[#CFE3D1] text-[#2E5E3E]' },
  cooking: { icon: '🍳', title: 'Sedang dimasak', sub: 'Mohon ditunggu ya.', tone: 'bg-[#F6E6E3] border-[#EBCFCB] text-[#6E3436]' },
  ready: { icon: '🛎️', title: 'Pesanan siap!', sub: '', tone: 'bg-[#E1EEE2] border-[#CFE3D1] text-[#2E5E3E]' },
  done: { icon: '🙏', title: 'Terima kasih!', sub: 'Pesanan selesai. Sampai jumpa lagi.', tone: 'bg-[#FBF8F5] border-[#EEE7E0] text-[#5C5450]' },
  rejected: { icon: '❌', title: 'Pesanan tidak bisa diproses', sub: 'Silakan tanya langsung ke kasir.', tone: 'bg-[#F8ECEA] border-[#F0D5D1] text-[#94474A]' },
  gone: { icon: '❔', title: 'Pesanan tidak ditemukan', sub: '', tone: 'bg-[#FBF8F5] border-[#EEE7E0] text-[#5C5450]' },
};

function Line({ it }: { it: SoItem }) {
  const v = itemVariantText(it);
  const gone = !!it.rejected;
  return (
    <div className="flex justify-between gap-3 py-2 border-b border-[#F6F1EC] last:border-0">
      <div className="min-w-0">
        <p className={`text-sm font-semibold leading-snug ${gone ? 'line-through text-[#9A918A]' : ''}`}>{it.qty}× {it.name}</p>
        <p className="text-[11px] font-medium text-[#9A918A]">
          {[v, it.takeaway ? '🥡 bungkus' : '', it.note ? `“${it.note}”` : ''].filter(Boolean).join(' · ')}
        </p>
        {gone && <p className="text-[11px] font-semibold text-[#94474A]">tidak tersedia</p>}
      </div>
      <p className={`text-sm font-semibold whitespace-nowrap ${gone ? 'line-through text-[#C9C1B9]' : 'text-[#5C5450]'}`}>
        {it.unit == null ? (gone ? '' : 'harga menyusul') : rp(it.unit * it.qty)}
      </p>
    </div>
  );
}

/** Layar status pesanan: diperbarui otomatis tiap beberapa detik. */
export default function StatusSheet({ id, onClose, onAddMore, onFinish }: {
  id: string; onClose: () => void; onAddMore: () => void; onFinish: () => void;
}) {
  const [st, setSt] = useState<SoStatus | null>(null);
  const [failed, setFailed] = useState(false);
  const finish = useRef(onFinish); finish.current = onFinish;

  useEffect(() => {
    let alive = true;
    const tick = async () => {
      if (document.hidden) return;
      const s = await fetchStatus(id);
      if (!alive) return;
      if (!s) return setFailed(true);
      setFailed(false); setSt(s);
      if (s.phase === 'gone') finish.current();
    };
    tick();
    const t = setInterval(tick, 5000);
    const vis = () => { if (!document.hidden) tick(); };
    document.addEventListener('visibilitychange', vis);
    return () => { alive = false; clearInterval(t); document.removeEventListener('visibilitychange', vis); };
  }, [id]);

  const phase: Phase = st?.phase ?? 'pending';
  const meta = TITLES[phase];
  const isKasir = st?.source === 'KASIR';
  const sub = phase === 'ready'
    ? (isKasir ? 'Silakan ambil di kasir.' : 'Segera diantar ke mejamu.')
    : meta.sub;
  const canAdd = !isKasir && (phase === 'queued' || phase === 'cooking' || phase === 'ready');
  const ended = phase === 'done' || phase === 'rejected' || (isKasir && phase === 'ready');
  const items = (st?.items ?? []).slice().sort((a, b) => Number(!!a.rejected) - Number(!!b.rejected));
  const total = st?.total ?? 0;
  const waiting = (st?.adds ?? []).filter(a => a.status === 'pending').length;
  const refused = (st?.adds ?? []).filter(a => a.status === 'rejected').length;

  return (
    <div className="fixed inset-0 z-[70] bg-black/50 flex items-end sm:items-center justify-center" onClick={onClose}>
      <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="px-5 pt-5 pb-3 flex items-center justify-between border-b border-[#F0EAE3]">
          <h2 className="font-semibold text-xl">Status pesanan</h2>
          <button onClick={onClose} className="text-[#9A918A] text-3xl leading-none">×</button>
        </div>
        <div className="p-5 space-y-4">
          {!st && !failed && <p className="text-center text-sm font-medium text-[#9A918A] py-8">Memuat...</p>}
          {failed && !st && <p className="text-center text-sm font-medium text-[#94474A] py-8">Belum bisa memuat status. Coba lagi sebentar.</p>}
          {st && (
            <>
              <div className={`rounded-2xl border p-4 ${meta.tone}`}>
                <p className="font-semibold text-lg">{meta.icon} {meta.title}</p>
                {sub && <p className="text-sm font-medium mt-0.5">{sub}</p>}
                <p className="text-xs font-medium mt-2 opacity-80">
                  {st.table === 'Kasir' ? 'Pesan di kasir' : `Meja: ${st.table}`}
                  {st.queue_no ? ` · No. antrean #${st.queue_no}` : ''}
                </p>
              </div>

              <div>{items.map((it, i) => <Line key={i} it={it} />)}</div>

              <div className="flex items-baseline justify-between">
                <span className="text-sm font-medium text-[#766E68]">Total</span>
                <span className="font-semibold text-xl">{rp(total)}{st.has_custom && phase === 'pending' && <span className="text-xs text-[#6F5410]"> + menyusul</span>}</span>
              </div>
              {!!st.dp_amount && st.dp_amount > 0 && <p className="text-xs font-medium text-[#2E5E3E]">Sudah dibayar {rp(st.dp_amount)}</p>}
              {waiting > 0 && <p className="text-xs font-semibold text-[#6F5410] bg-[#FDF6DE] border border-[#F3E7B8] rounded-xl px-3 py-2">⏳ Tambahan pesanan menunggu konfirmasi kasir ({waiting})</p>}
              {refused > 0 && <p className="text-xs font-semibold text-[#94474A] bg-[#F8ECEA] border border-[#F0D5D1] rounded-xl px-3 py-2">Tambahan pesanan tidak bisa diproses ({refused}). Tanya kasir ya.</p>}
              <p className="text-[11px] font-normal text-[#9A918A] text-center">Pembayaran dilakukan di kasir.</p>

              <div className="space-y-2">
                {canAdd && <button onClick={onAddMore} className="w-full bg-[#F0C9C4] text-[#4A2020] font-semibold py-3.5 rounded-2xl active:scale-95">➕ Tambah pesanan</button>}
                {ended && <button onClick={onFinish} className="w-full bg-[#F0C9C4] text-[#4A2020] font-semibold py-3.5 rounded-2xl active:scale-95">{phase === 'rejected' ? 'Tutup' : 'Selesai · pesan lagi'}</button>}
                <button onClick={onClose} className="w-full bg-[#F1EBE5] text-[#5C5450] font-semibold py-3 rounded-2xl">Lihat menu</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
