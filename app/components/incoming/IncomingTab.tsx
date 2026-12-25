'use client';
import { useState } from 'react';
import { rp } from '../../lib/format';
import { initEdits, sumItems, unpricedCustom, applyEdits, type ItemEdit } from '../../lib/incoming';
import type { Incoming } from '../../lib/self-order';
import type { TablesApi } from '../../hooks/useTables';
import type { IncomingApi } from '../../hooks/useIncoming';
import type { Order } from '../../types';

const ago = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  return m < 1 ? 'baru saja' : m < 60 ? `${m} mnt lalu` : `${Math.floor(m / 60)} jam lalu`;
};
const vtext = (v?: { option_name: string }[]) => (v ?? []).map(x => x.option_name).join(', ');

function IncomingCard({ inc, onAccept, onReject, onBlock, busy }: {
  inc: Incoming; busy: boolean;
  onAccept: (edits: ItemEdit[]) => void; onReject: (items: Incoming['items']) => void; onBlock: () => void;
}) {
  const [edits, setEdits] = useState<ItemEdit[]>(() => initEdits(inc.items));
  const set = (i: number, p: Partial<ItemEdit>) => setEdits(e => e.map((x, j) => j === i ? { ...x, ...p } : x));
  const edited = applyEdits(inc.items, edits);
  const total = sumItems(edited);
  const missing = unpricedCustom(edited).length;
  const allRejected = edits.every(e => e.rejected);
  const isAdd = !!inc.add_to;

  return (
    <div className={`rounded-3xl border p-4 bg-white ${isAdd ? 'border-[#9DB8DA]' : 'border-[#E3B3AD]'}`}>
      <div className="flex items-start justify-between gap-2 mb-2">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-lg">{inc.table_code}</span>
            {isAdd && <span className="text-[10px] font-semibold bg-[#E0EAF5] text-[#33567D] px-2 py-0.5 rounded-full">➕ TAMBAHAN</span>}
            {inc.table_code === 'Kasir' && <span className="text-[10px] font-semibold bg-[#F1EBE5] text-[#5C5450] px-2 py-0.5 rounded-full">{inc.service === 'PICKUP' ? 'Pick Up' : 'Dine In'}</span>}
          </div>
          {inc.customer_name && <p className="text-xs font-medium text-[#766E68]">{inc.customer_name}</p>}
        </div>
        <span className="text-[11px] font-medium text-[#9A918A] whitespace-nowrap">{ago(inc.created_at)}</span>
      </div>
      {inc.note && <p className="text-xs font-medium text-[#6F5410] bg-[#FDF6DE] border border-[#F3E7B8] rounded-xl px-3 py-2 mb-2">📝 {inc.note}</p>}

      <div className="divide-y divide-[#F6F1EC]">
        {inc.items.map((it, i) => {
          const e = edits[i];
          const needPrice = !!it.custom && !e.rejected && !(e.unit && e.unit > 0);
          return (
            <div key={i} className={`py-2.5 ${e.rejected ? 'opacity-50' : ''}`}>
              <div className="flex justify-between gap-2">
                <div className="min-w-0">
                  <p className={`text-sm font-semibold leading-snug ${e.rejected ? 'line-through' : ''}`}>{it.name}{it.custom && <span className="ml-1 text-[10px] font-semibold text-[#6F5410]">DI LUAR MENU</span>}</p>
                  <p className="text-[11px] font-medium text-[#766E68]">{[vtext(it.variants), it.takeaway ? '🥡 bungkus' : '🍽️ di sini', it.note ? `“${it.note}”` : ''].filter(Boolean).join(' · ')}</p>
                </div>
                <button onClick={() => set(i, { rejected: !e.rejected })}
                  className={`shrink-0 self-start text-[11px] font-semibold px-2.5 py-1 rounded-lg ${e.rejected ? 'bg-[#F1EBE5] text-[#5C5450]' : 'bg-[#F8ECEA] text-[#94474A]'}`}>
                  {e.rejected ? '↩ Batal' : 'Tolak item'}
                </button>
              </div>
              {!e.rejected && (
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="flex items-center bg-[#F1EBE5] rounded-xl">
                    <button onClick={() => set(i, { qty: Math.max(1, e.qty - 1) })} className="w-8 h-8 font-semibold text-[#5C5450]">−</button>
                    <span className="w-6 text-center font-semibold text-sm">{e.qty}</span>
                    <button onClick={() => set(i, { qty: Math.min(99, e.qty + 1) })} className="w-8 h-8 font-semibold text-[#5C5450]">+</button>
                  </div>
                  <span className="text-xs font-medium text-[#9A918A]">×</span>
                  <input type="number" inputMode="numeric" value={e.unit ?? ''} placeholder={needPrice ? 'isi harga' : 'harga'}
                    onChange={ev => set(i, { unit: ev.target.value === '' ? null : Math.max(0, Number(ev.target.value)) })}
                    className={`w-28 rounded-xl px-2.5 py-1.5 text-sm font-semibold outline-none border ${needPrice ? 'border-[#EBD38A] bg-[#FDF6DE]' : 'border-[#EEE7E0] bg-[#FBF8F5] focus:border-[#E3B3AD]'}`} />
                  <span className="text-xs font-semibold text-[#5C5450] ml-auto">{rp((e.unit ?? 0) * e.qty)}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex items-baseline justify-between mt-2 mb-3">
        <span className="text-xs font-medium text-[#766E68]">Total</span>
        <span className="font-semibold text-xl">{rp(total)}</span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <button disabled={busy} onClick={() => onReject(inc.items)} className="col-span-1 bg-[#F8ECEA] text-[#94474A] font-semibold py-3 rounded-2xl text-sm active:scale-95 disabled:opacity-50">Tolak semua</button>
        <button disabled={busy || allRejected || missing > 0} onClick={() => onAccept(edits)}
          className="col-span-2 bg-[#E1EEE2] disabled:bg-[#EFE9E3] text-[#2E5E3E] font-semibold py-3 rounded-2xl text-sm active:scale-95">
          {allRejected ? 'Semua item ditolak' : missing > 0 ? `Isi ${missing} harga dulu` : '✅ Terima'}
        </button>
      </div>
      <button disabled={busy} onClick={onBlock} className="mt-2 w-full text-[11px] font-semibold text-[#9A918A] hover:text-[#94474A] py-1.5">🚫 Tolak &amp; blokir HP ini (pesanan iseng)</button>
    </div>
  );
}

/** Atur meja: tambah, ganti nama, sembunyikan, hapus. QR meja baru bisa dicetak di halaman Cetak QR. */
function TableManager({ tables, busyLabels, onNotify, onConfirm }: {
  tables: TablesApi; busyLabels: Set<string>; onNotify: (m: string) => void; onConfirm: (msg: string, fn: () => void) => void;
}) {
  const [newName, setNewName] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const fail = () => onNotify('Gagal. Cek koneksi internet.');
  const add = async () => {
    const err = await tables.add(newName);
    if (err) return onNotify(err);
    onNotify(`Meja "${newName.trim()}" ditambahkan ✅ Cetak QR-nya di halaman Cetak QR`); setNewName('');
  };
  const saveRename = async (code: string) => {
    const err = await tables.rename(code, draft);
    if (err) return onNotify(err);
    onNotify('Nama meja diganti ✅'); setEditing(null);
  };
  return (
    <details className="bg-white rounded-3xl border p-4">
      <summary className="font-semibold cursor-pointer">🪑 Atur meja ({tables.active.length} aktif)</summary>
      <div className="mt-3 space-y-3">
        {tables.missing && <p className="text-xs font-medium text-[#94474A] bg-[#F8ECEA] rounded-xl px-3 py-2">Daftar meja belum aktif. Jalankan SQL &quot;pesan sendiri&quot; terbaru di Supabase dulu.</p>}
        <p className="text-xs font-medium text-[#9A918A]">Meja yang disembunyikan atau dihapus tidak bisa dipakai memesan (QR-nya jadi &quot;meja tidak dikenal&quot;). QR lama tetap berlaku walau nama meja diganti.</p>
        <div className="divide-y divide-[#F6F1EC]">
          {tables.all.map(t => {
            const used = busyLabels.has(t.label);
            return (
              <div key={t.code} className={`py-2 flex items-center gap-2 ${t.active ? '' : 'opacity-50'}`}>
                {editing === t.code ? (
                  <>
                    <input value={draft} onChange={e => setDraft(e.target.value)} maxLength={24} autoFocus className="flex-1 min-w-0 border rounded-xl px-3 py-1.5 text-sm font-medium" />
                    <button onClick={() => saveRename(t.code)} className="shrink-0 text-xs font-semibold bg-[#E1EEE2] text-[#2E5E3E] px-3 py-2 rounded-xl">Simpan</button>
                    <button onClick={() => setEditing(null)} className="shrink-0 text-xs font-semibold bg-[#F1EBE5] text-[#5C5450] px-3 py-2 rounded-xl">Batal</button>
                  </>
                ) : (
                  <>
                    <p className="flex-1 min-w-0 truncate font-semibold text-sm">{t.label}{!t.active && <span className="ml-1.5 text-[10px] font-semibold text-[#9A918A]">DISEMBUNYIKAN</span>}{used && <span className="ml-1.5 text-[10px] font-semibold text-[#94474A]">DIPAKAI</span>}</p>
                    <button onClick={() => { setEditing(t.code); setDraft(t.label); }} className="shrink-0 text-xs font-semibold bg-[#F1EBE5] text-[#5C5450] px-2.5 py-1.5 rounded-lg">Ganti nama</button>
                    <button onClick={async () => { if (!(await tables.setActive(t.code, !t.active))) fail(); }} className="shrink-0 text-xs font-semibold bg-[#F1EBE5] text-[#5C5450] px-2.5 py-1.5 rounded-lg">{t.active ? 'Sembunyikan' : 'Tampilkan'}</button>
                    <button disabled={used} onClick={() => onConfirm(`Hapus meja "${t.label}"? QR-nya tidak akan berfungsi lagi.`, async () => { if (!(await tables.remove(t.code))) fail(); else onNotify('Meja dihapus'); })}
                      className="shrink-0 text-xs font-semibold bg-[#F8ECEA] text-[#94474A] px-2.5 py-1.5 rounded-lg disabled:opacity-40">Hapus</button>
                  </>
                )}
              </div>
            );
          })}
          {tables.ready && tables.all.length === 0 && !tables.missing && <p className="py-3 text-xs font-medium text-[#9A918A]">Belum ada meja. Tambahkan di bawah.</p>}
        </div>
        <div className="flex gap-2">
          <input value={newName} onChange={e => setNewName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') add(); }} maxLength={24} placeholder="Nama meja baru, mis. Teras 1"
            className="flex-1 min-w-0 border rounded-xl px-3 py-2.5 text-sm font-medium" />
          <button onClick={add} disabled={!newName.trim()} className="shrink-0 bg-[#F0C9C4] text-[#4A2020] font-semibold text-sm px-4 rounded-xl disabled:opacity-40 active:scale-95">+ Tambah</button>
        </div>
        <a href="/cetak-qr" className="inline-block text-xs font-semibold text-[#94474A] underline">🖨️ Buka halaman Cetak QR</a>
      </div>
    </details>
  );
}

export default function IncomingTab({ api, tables, onConfirm, orders, onAccept, onReject, onBlock, onUnblock, onFinish, onToggleStrict, onOpenTable, onOpenAll, onToggleKasir, onNotify }: {
  api: IncomingApi; tables: TablesApi; onConfirm: (msg: string, fn: () => void) => void; orders: Order[];
  onAccept: (inc: Incoming, edits: ItemEdit[]) => Promise<void>;
  onReject: (inc: Incoming) => Promise<void>;
  onBlock: (inc: Incoming) => void;
  onUnblock: (token: string) => void;
  onFinish: (tableCode: string, unpaid: boolean) => void;
  onToggleStrict: () => void;
  onOpenTable: (code: string, open: boolean) => void;
  onOpenAll: (open: boolean) => void;
  onToggleKasir: () => void;
  onNotify: (msg: string) => void;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const nowHM = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Jakarta' }).format(new Date()).replace(/^24/, '00');
  const closeAt = api.hours.closeToday ?? api.hours.close;
  const inHours = nowHM >= api.hours.open && nowHM < closeAt;
  const on = !api.manualOff && inHours;
  const [hOpen, setHOpen] = useState('');
  const [hClose, setHClose] = useState('');
  const [hToday, setHToday] = useState('');
  const dot = (t: string) => t.replace(':', '.');
  const saveHours = async () => {
    const o = hOpen || api.hours.open, c = hClose || api.hours.close;
    if (c <= o) return onNotify('Jam tutup harus setelah jam buka (maksimal 23.59).');
    onNotify((await api.saveHours(o, c)) ? 'Jam buka disimpan ✅' : 'Gagal menyimpan. Sudah jalankan SQL terbaru?');
    setHOpen(''); setHClose('');
  };
  const saveToday = async (reset: boolean) => {
    if (!reset && (!hToday || hToday <= api.hours.open)) return onNotify('Isi jam tutup hari ini dulu.');
    onNotify((await api.saveCloseToday(reset ? null : hToday)) ? (reset ? 'Kembali ke jam biasa' : 'Hari ini tutup lebih lambat ✅') : 'Gagal menyimpan.');
    setHToday('');
  };

  const mains = api.rows.filter(r => r.status === 'accepted' && !r.add_to && r.source === 'MEJA');
  const byTable = new Map<string, Incoming>();
  for (const m of mains) byTable.set(m.table_code, m); // yang terbaru menang
  const active = [...byTable.values()];

  const wrap = (id: string, fn: () => Promise<void>) => async () => { setBusyId(id); try { await fn(); } finally { setBusyId(null); } };

  return (
    <div className="pt-5 space-y-6">
      {!api.available && (
        <div className="bg-[#FDF6DE] border border-[#F3E7B8] text-[#6F5410] text-sm font-medium rounded-2xl p-4">
          Fitur pesan dari HP belum aktif. Jalankan <code>supabase-pesan-sendiri.sql</code> di Supabase (SQL Editor → Run), lalu muat ulang.
        </div>
      )}

      <div className="bg-white rounded-3xl border p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-semibold">Pesan dari HP pelanggan: <span className={on ? 'text-[#2E5E3E]' : 'text-[#766E68]'}>{on ? 'AKTIF' : 'MATI'}</span></p>
            <p className="text-xs font-medium text-[#9A918A]">
              {api.manualOff ? 'Dimatikan manual.' : inHours ? `Otomatis aktif ${dot(api.hours.open)}–${dot(closeAt)}${api.hours.closeToday ? ' (hari ini)' : ''}.` : `Di luar jam buka (${dot(api.hours.open)}–${dot(closeAt)}), otomatis mati.`}
            </p>
          </div>
          <button onClick={() => api.setManualOff(!api.manualOff)}
            className={`shrink-0 font-semibold text-sm px-4 py-2.5 rounded-2xl active:scale-95 ${api.manualOff ? 'bg-[#E1EEE2] text-[#2E5E3E]' : 'bg-[#F8ECEA] text-[#94474A]'}`}>
            {api.manualOff ? 'Nyalakan' : 'Matikan'}
          </button>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => { api.unlock(); setTimeout(api.beep, 150); }}
            className={`text-xs font-semibold px-3 py-2 rounded-xl ${api.soundReady ? 'bg-[#F1EBE5] text-[#5C5450]' : 'bg-[#FDF6DE] text-[#6F5410]'}`}>
            {api.soundReady ? '🔔 Tes bunyi' : '🔔 Ketuk untuk mengaktifkan bunyi'}
          </button>
          <a href="/cetak-qr" target="_blank" rel="noreferrer" className="text-xs font-semibold px-3 py-2 rounded-xl bg-[#F1EBE5] text-[#5C5450]">🖨️ Cetak QR meja</a>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-[#F0EAE3] pt-3">
          <div>
            <p className="font-semibold text-sm">QR di depan kasir: <span className={api.kasirOff ? 'text-[#766E68]' : 'text-[#2E5E3E]'}>{api.kasirOff ? 'MATI' : 'AKTIF'}</span></p>
            <p className="text-xs font-medium text-[#9A918A]">Khusus QR &quot;Kasir&quot; (Dine In / Pick Up). QR meja tidak terpengaruh.</p>
          </div>
          <button onClick={onToggleKasir} className={`shrink-0 font-semibold text-sm px-4 py-2.5 rounded-2xl active:scale-95 ${api.kasirOff ? 'bg-[#E1EEE2] text-[#2E5E3E]' : 'bg-[#F8ECEA] text-[#94474A]'}`}>{api.kasirOff ? 'Nyalakan' : 'Matikan'}</button>
        </div>
        <details className="rounded-2xl bg-[#FBF8F5] border border-[#F0EAE3] p-3">
          <summary className="text-xs font-semibold text-[#5C5450] cursor-pointer">⏰ Atur jam · sekarang {dot(api.hours.open)}–{dot(closeAt)}{api.hours.closeToday ? ' (hari ini)' : ''}</summary>
          <div className="mt-3 space-y-3">
            <div>
              <p className="text-[11px] font-semibold text-[#766E68] uppercase tracking-wider mb-1">Jam buka tetap</p>
              <div className="flex items-center gap-2 flex-wrap">
                <input type="time" value={hOpen || api.hours.open} onChange={e => setHOpen(e.target.value)} className="bg-white border border-[#EEE7E0] rounded-xl px-2.5 py-1.5 text-sm font-semibold" />
                <span className="text-xs font-medium text-[#9A918A]">sampai</span>
                <input type="time" value={hClose || api.hours.close} onChange={e => setHClose(e.target.value)} className="bg-white border border-[#EEE7E0] rounded-xl px-2.5 py-1.5 text-sm font-semibold" />
                <button onClick={saveHours} className="bg-[#3B3633] text-white text-xs font-semibold px-3.5 py-2 rounded-xl active:scale-95">Simpan</button>
              </div>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-[#766E68] uppercase tracking-wider mb-1">Hari ini tutup lebih lambat</p>
              <div className="flex items-center gap-2 flex-wrap">
                <input type="time" value={hToday || api.hours.closeToday || ''} onChange={e => setHToday(e.target.value)} className="bg-white border border-[#EEE7E0] rounded-xl px-2.5 py-1.5 text-sm font-semibold" />
                <button onClick={() => saveToday(false)} className="bg-[#F0C9C4] text-[#4A2020] text-xs font-semibold px-3.5 py-2 rounded-xl active:scale-95">Terapkan hari ini</button>
                {api.hours.closeToday && <button onClick={() => saveToday(true)} className="bg-[#F1EBE5] text-[#5C5450] text-xs font-semibold px-3.5 py-2 rounded-xl">Batalkan</button>}
              </div>
              <p className="text-[11px] text-[#9A918A] font-normal mt-1">Besok otomatis kembali ke jam tetap.</p>
            </div>
          </div>
        </details>
        <p className="text-[11px] text-[#9A918A] font-normal">Biarkan web kasir tetap terbuka di HP/laptop supaya bunyi pesanan masuk terdengar. Layar dijaga tetap menyala.</p>
      </div>

      <section>
        <h2 className="font-semibold text-lg mb-3">📥 Menunggu konfirmasi {api.pending.length > 0 && <span className="text-[#94474A]">({api.pending.length})</span>}</h2>
        {api.pending.length === 0 ? (
          <p className="text-sm font-medium text-[#9A918A] bg-white border border-dashed rounded-3xl py-10 text-center">Belum ada pesanan masuk.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {api.pending.map(inc => (
              <IncomingCard key={inc.id} inc={inc} busy={busyId === inc.id}
                onAccept={edits => wrap(inc.id, () => onAccept(inc, edits))()}
                onReject={() => wrap(inc.id, () => onReject(inc))()}
                onBlock={() => onBlock(inc)} />
            ))}
          </div>
        )}
      </section>

      <section className="bg-white rounded-3xl border p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-semibold">Meja harus dibuka kasir: <span className={api.strict ? 'text-[#94474A]' : 'text-[#766E68]'}>{api.strict ? 'HIDUP' : 'MATI'}</span></p>
            <p className="text-xs font-medium text-[#9A918A]">{api.strict ? 'Pelanggan baru bisa memesan di meja yang sudah kamu Buka. Meja tetap terbuka walau di-Selesai-kan, sampai kamu menekan Tutup.' : 'Normal: scan QR langsung bisa memesan. Nyalakan kalau ada pesanan iseng.'}</p>
          </div>
          <button onClick={onToggleStrict} className={`shrink-0 font-semibold text-sm px-4 py-2.5 rounded-2xl active:scale-95 ${api.strict ? 'bg-[#F1EBE5] text-[#5C5450]' : 'bg-[#F0C9C4] text-[#4A2020]'}`}>{api.strict ? 'Matikan' : 'Nyalakan'}</button>
        </div>
        {api.strict && (
          <div className="flex gap-2">
            <button onClick={() => onOpenAll(true)} className="flex-1 bg-[#E1EEE2] text-[#2E5E3E] font-semibold text-xs py-2.5 rounded-xl active:scale-95">Buka semua meja</button>
            <button onClick={() => onOpenAll(false)} className="flex-1 bg-[#F1EBE5] text-[#5C5450] font-semibold text-xs py-2.5 rounded-xl active:scale-95">Tutup semua</button>
          </div>
        )}
        {api.strict && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {tables.active.map(t => {
              const used = byTable.has(t.label);
              const isOpen = api.opened.includes(t.label);
              return (
                <div key={t.code} className="border rounded-2xl p-2.5 text-center">
                  <p className="font-semibold text-sm">{t.label}</p>
                  <p className={`text-[11px] font-semibold ${used ? 'text-[#94474A]' : isOpen ? 'text-[#2E5E3E]' : 'text-[#9A918A]'}`}>{used ? 'Dipakai' : isOpen ? 'Dibuka' : 'Tertutup'}</p>
                  {!used && <button onClick={() => onOpenTable(t.label, !isOpen)} className={`mt-1.5 w-full text-xs font-semibold py-1.5 rounded-xl ${isOpen ? 'bg-[#F1EBE5] text-[#5C5450]' : 'bg-[#E1EEE2] text-[#2E5E3E]'}`}>{isOpen ? 'Tutup' : 'Buka'}</button>}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {api.blocked.length > 0 && (
        <details className="bg-white rounded-3xl border p-4">
          <summary className="font-semibold cursor-pointer">🚫 HP yang diblokir ({api.blocked.length})</summary>
          <div className="mt-3 divide-y divide-[#F6F1EC]">
            {api.blocked.map(b => (
              <div key={b.client_token} className="py-2 flex items-center justify-between gap-3">
                <p className="text-xs font-medium text-[#5C5450] min-w-0 truncate">{b.note || 'HP tanpa catatan'}</p>
                <button onClick={() => onUnblock(b.client_token)} className="shrink-0 text-xs font-semibold bg-[#F1EBE5] text-[#5C5450] px-3 py-1.5 rounded-xl">Buka blokir</button>
              </div>
            ))}
          </div>
        </details>
      )}

      <TableManager tables={tables} busyLabels={new Set(byTable.keys())} onNotify={onNotify} onConfirm={onConfirm} />

      <section>
        <h2 className="font-semibold text-lg mb-3">🪑 Meja aktif</h2>
        {active.length === 0 ? (
          <p className="text-sm font-medium text-[#9A918A] bg-white border border-dashed rounded-3xl py-8 text-center">Tidak ada meja yang sedang dipakai lewat HP.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {active.map(m => {
              const o = orders.find(x => x.id === m.order_id);
              const unpaid = !o || o.payment_method === 'Belum Bayar' || o.payment_method === 'DP';
              const st = !o ? '' : o.cancelled_at ? 'Dibatalkan' : o.status === 'To Do' ? '🍳 Dimasak' : o.status === 'In Progress' ? '🍳 Dimasak' : '✅ Selesai dimasak';
              return (
                <div key={m.id} className="bg-white border rounded-2xl p-3.5">
                  <div className="flex items-baseline justify-between">
                    <p className="font-semibold">{m.table_code}</p>
                    <p className="text-[11px] font-medium text-[#9A918A]">{st}</p>
                  </div>
                  <p className="text-xs font-medium text-[#766E68] truncate">{m.customer_name || 'tanpa nama'}</p>
                  <p className="font-semibold text-lg mt-1">{o ? rp(o.total) : '—'}</p>
                  <p className={`text-[11px] font-semibold ${unpaid ? 'text-[#94474A]' : 'text-[#2E5E3E]'}`}>{o ? (unpaid ? (o.payment_method === 'DP' ? 'DP, belum lunas' : 'Belum bayar') : `Lunas · ${o.payment_method}`) : ''}</p>
                  <button onClick={() => onFinish(m.table_code, unpaid)} className="mt-2.5 w-full bg-[#3B3633] text-white font-semibold text-sm py-2.5 rounded-xl active:scale-95">Selesai (kosongkan meja)</button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
