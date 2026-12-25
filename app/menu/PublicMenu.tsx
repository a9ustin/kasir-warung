'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../supabase';
import { priceDelta, rp } from '../lib/format';
import { HOURS, SHOP } from '../lib/shop';
import {
  detectTableCode, dotTime, fetchSoState, fetchStatus, fetchTableByCode, fetchTableState, forgetTableCode, loadActive, tableFromLabel, placeOrder, saveActive,
  type ActiveOrder, type CartPayloadItem, type SoState, type TableDef,
} from '../lib/self-order';
import type { MenuItem, MenuVariantGroup, VariantGroup, VariantOption } from '../types';
import { estimate, loadCart, saveCart, type CartLine } from './cart';
import CartSheet from './CartSheet';
import ItemSheet from './ItemSheet';
import StatusSheet from './StatusSheet';

const CATEGORY_ORDER = ['Nasi', 'Ala Carte', 'Snack', 'Minuman', 'Tambahan', 'Rokok', 'Sembako'];

/** Menit sejak tengah malam, waktu Jakarta. */
function jakartaMinutes() {
  const parts = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Jakarta' }).formatToParts(new Date());
  const get = (t: string) => Number(parts.find(p => p.type === t)?.value ?? 0) % 24;
  return get('hour') * 60 + get('minute');
}
const slug = (s: string) => 'cat-' + s.toLowerCase().replace(/[^a-z0-9]+/g, '-');

function Thumb({ item, size }: { item: MenuItem; size: number }) {
  return (
    <div className="shrink-0 rounded-2xl bg-[#F6E6E3] border border-[#F0EAE3] overflow-hidden flex items-center justify-center text-2xl" style={{ width: size, height: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {item.image_url ? <img src={item.image_url} alt={item.name} loading="lazy" className="w-full h-full object-cover" /> : '🍽️'}
    </div>
  );
}

export default function PublicMenu() {
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [groups, setGroups] = useState<VariantGroup[]>([]);
  const [options, setOptions] = useState<VariantOption[]>([]);
  const [links, setLinks] = useState<MenuVariantGroup[]>([]);
  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<MenuItem | null>(null);
  const [minutes, setMinutes] = useState<number | null>(null);

  // ── pesan sendiri ──
  const [table, setTable] = useState<TableDef | null>(null);
  const [badTable, setBadTable] = useState(false);
  const [so, setSo] = useState<SoState | null>(null);
  const [lines, setLinesState] = useState<CartLine[]>([]);
  const [active, setActive] = useState<ActiveOrder | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [addTo, setAddTo] = useState<string | null>(null);
  const [service, setService] = useState<'DINE' | 'PICKUP'>('DINE');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [toast, setToast] = useState('');
  const reloadSo = useRef<() => void>(() => {});
  const finishActiveRef = useRef<() => void>(() => {});

  const setLines = (fn: (p: CartLine[]) => CartLine[]) => setLinesState(p => { const n = fn(p); saveCart(n); return n; });

  useEffect(() => {
    // meja dari alamat; kalau tidak ada, pakai meja dari pesanan yang masih berjalan (pelanggan duduk lama)
    const act = loadActive();
    setLinesState(loadCart()); setActive(act);
    const code = detectTableCode();
    if (!code) { setTable(tableFromLabel(act?.table)); return; }
    let alive = true;
    fetchTableByCode(code).then(t => {
      if (!alive) return;
      if (t) setTable(t);
      else { forgetTableCode(); setBadTable(true); setTable(tableFromLabel(act?.table)); } // meja dihapus/disembunyikan
    });
    return () => { alive = false; };
  }, []);

  // pesanan lama yang sudah Selesai di kasir (atau sudah tidak ada) dilepas otomatis, supaya scan berikutnya mulai dari awal
  useEffect(() => {
    if (!active) return;
    let alive = true;
    const check = () => fetchStatus(active.id).then(r => {
      if (alive && r && (r.phase === 'done' || r.phase === 'gone')) finishActiveRef.current();
    });
    check();
    const t = setInterval(() => { if (!document.hidden) check(); }, 60000);
    const vis = () => { if (!document.hidden) check(); };
    document.addEventListener('visibilitychange', vis);
    return () => { alive = false; clearInterval(t); document.removeEventListener('visibilitychange', vis); };
  }, [active]);

  // status buka/tutup dari server (jam otomatis + tombol OFF kasir)
  useEffect(() => {
    let alive = true;
    const load = () => (table ? fetchTableState(table.label) : fetchSoState()).then(r => { if (alive) setSo(r); });
    reloadSo.current = load;
    load();
    const t = setInterval(() => { if (!document.hidden) load(); }, 60000);
    const vis = () => { if (!document.hidden) load(); };
    document.addEventListener('visibilitychange', vis);
    return () => { alive = false; clearInterval(t); document.removeEventListener('visibilitychange', vis); };
  }, [table]);

  useEffect(() => {
    setMinutes(jakartaMinutes());
    const t = setInterval(() => setMinutes(jakartaMinutes()), 60000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    (async () => {
      const [m, g, o, l] = await Promise.all([
        supabase.from('menus').select('*'),
        supabase.from('variant_groups').select('*'),
        supabase.from('variant_options').select('*'),
        supabase.from('menu_variant_groups').select('*'),
      ]);
      if (m.error || !m.data) { console.error(m.error); return setState('error'); }
      setMenus(m.data.filter((x: MenuItem) => x.is_visible !== false));
      setGroups(g.data ?? []); setOptions(o.data ?? []); setLinks(l.data ?? []);
      setState('ok');
    })();
  }, []);

  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = menus.filter(m => !q || m.name.toLowerCase().includes(q) || (m.description ?? '').toLowerCase().includes(q));
    const byCat = new Map<string, MenuItem[]>();
    for (const m of list) byCat.set(m.category, [...(byCat.get(m.category) ?? []), m]);
    const rank = (c: string) => { const i = CATEGORY_ORDER.indexOf(c); return i === -1 ? 99 : i; };
    return [...byCat.entries()]
      .sort((a, b) => rank(a[0]) - rank(b[0]) || a[0].localeCompare(b[0]))
      .map(([cat, items]) => ({
        cat,
        items: items.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.name.localeCompare(b.name, 'id')),
      }));
  }, [menus, query]);

  const openFromClock = minutes !== null && minutes >= HOURS.open * 60 && minutes < HOURS.close * 60;
  const open = so?.in_hours ?? openFromClock;
  const openT = dotTime(so?.open_time ?? `${String(HOURS.open).padStart(2, '0')}:00`);
  const closeT = dotTime(so?.close_time ?? `${String(HOURS.close).padStart(2, '0')}:00`);
  const isKasirTable = table?.code === 'kasir';
  const tState = so?.table_state ?? 'free';
  const canOrder = !!table && so?.open === true && !so?.blocked && (tState === 'free' || tState === 'mine');
  /** Alasan tidak bisa memesan (null = bisa, atau belum tahu). */
  const blockMsg = !table || !so ? null
    : so.blocked ? 'HP ini tidak bisa memesan lewat web. Silakan pesan langsung ke kasir 🙏'
    : !so.open ? (so.manual_off ? 'Pesan dari HP sedang dimatikan. Silakan pesan langsung ke kasir 🙏' : `Pesan dari HP dibuka ${dotTime(so.open_time ?? '07:00')}–${dotTime(so.close_time ?? '19:00')}. Silakan pesan ke kasir 🙏`)
    : tState === 'busy' ? 'Meja ini sedang dipakai pemesan lain. Kamu tetap bisa melihat menu 🙂'
    : tState === 'closed' ? (isKasirTable ? 'Pesan lewat QR kasir sedang dimatikan. Silakan pesan langsung ke kasir 🙏' : 'Meja ini belum dibuka. Panggil kasir untuk membuka meja ya 🙏')
    : null;
  const forcePickup = addTo ? false : isKasirTable && service === 'PICKUP';
  const cart = estimate(lines);

  const finishActive = () => { saveActive(null); setActive(null); setStatusOpen(false); setAddTo(null); reloadSo.current(); };
  finishActiveRef.current = finishActive;
  const showToast = (m: string) => { setToast(m); setTimeout(() => setToast(''), 2200); };

  const addLine = (l: CartLine) => {
    setLines(p => {
      const i = p.findIndex(x => x.key === l.key);
      return i === -1 ? [...p, l] : p.map((x, j) => j === i ? { ...x, qty: Math.min(20, x.qty + l.qty) } : x);
    });
    setSelected(null);
    showToast(`${l.name} masuk keranjang`);
  };

  const submit = async () => {
    if (!table || lines.length === 0 || busy) return;
    setBusy(true); setOrderError('');
    const items: CartPayloadItem[] = lines.map(l => l.custom
      ? { custom: true, name: l.name, qty: l.qty, note: l.note, takeaway: l.takeaway }
      : { menu_id: l.menu_id!, qty: l.qty, note: l.note, takeaway: l.takeaway, variants: l.variants.map(v => ({ group_id: v.group_id, option_name: v.option_name })) });
    const res = await placeOrder({
      table: table.label, service: isKasirTable ? service : 'DINE', name: addTo ? '' : name, note: '', items, addTo,
    });
    setBusy(false);
    if (res.error || !res.id) { reloadSo.current(); return setOrderError(res.error ?? 'Gagal mengirim pesanan.'); }
    if (!addTo) { const a = { id: res.id, table: table.label, at: Date.now() }; saveActive(a); setActive(a); }
    setAddTo(null); setName(''); setLines(() => []); setCartOpen(false); setStatusOpen(true);
    reloadSo.current();
  };
  const variantsOf = (m: MenuItem) =>
    links.filter(l => l.menu_id === m.id)
      .map(l => groups.find(g => g.id === l.group_id))
      .filter(Boolean)
      .map(g => ({ group: g as VariantGroup, opts: options.filter(o => o.group_id === g!.id) }))
      .filter(x => x.opts.length > 0)
      .sort((a, b) => Number(!!b.group.is_required) - Number(!!a.group.is_required)); // wajib dulu, opsional (ekstra) di bawah; urutan lain tetap

  return (
    <div className="min-h-screen bg-[#FBF8F5] text-[#3B3633] pb-28" style={{ fontFamily: "var(--font-nunito), system-ui, sans-serif" }}>
      <header className="bg-white border-b border-[#F0EAE3] px-4 pt-6 pb-4">
        <div className="max-w-2xl mx-auto flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon-192.png" alt="" width={60} height={60} className="rounded-2xl shrink-0" />
          <div className="min-w-0">
            <h1 className="font-semibold text-xl tracking-tight">{SHOP.name}</h1>
            <p className="text-xs text-[#766E68] font-normal">{SHOP.addressLines.join(', ')}</p>
            {(minutes !== null || so) && (
              <p className={`inline-block mt-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${open ? 'bg-[#E1EEE2] text-[#2E5E3E]' : 'bg-[#F1EBE5] text-[#766E68]'}`}>
                {open ? `Buka · sampai ${closeT}` : `Tutup · buka ${openT}–${closeT}`}
              </p>
            )}
          </div>
        </div>
      </header>

      {table ? (
        <div className={`px-4 py-2.5 text-center text-xs font-semibold ${canOrder ? 'bg-[#F0C9C4] text-[#4A2020]' : 'bg-[#EFE9E3] text-[#5C5450]'}`}>
          {so === null ? `${isKasirTable ? 'Pesan di kasir' : `Meja ${table.label}`}...`
            : canOrder ? (isKasirTable ? '🛒 Pesan di kasir: pilih menu lalu kirim' : `🍽️ ${table.label} · pilih menu lalu kirim pesanan`)
            : blockMsg}
        </div>
      ) : (
        <p className="px-4 py-2 text-center text-[11px] font-medium text-[#766E68] bg-[#F1EBE5]">
          {badTable ? 'Meja ini tidak dikenal atau sedang tidak dipakai. Kamu tetap bisa melihat menu. Untuk memesan, scan QR di meja lain atau tanya kasir ya 🙏' : 'Mau pesan lewat HP? Scan QR yang ada di meja atau di kasir ya.'}
        </p>
      )}
      {active && !statusOpen && (
        <button onClick={() => setStatusOpen(true)} className="w-full px-4 py-2.5 text-center text-xs font-semibold bg-[#E1EEE2] text-[#2E5E3E]">
          🔔 Lihat status pesananmu ({active.table})
        </button>
      )}

      <div className="sticky top-0 z-20 bg-[#FBF8F5]/95 backdrop-blur border-b border-[#F0EAE3] px-4 py-3">
        <div className="max-w-2xl mx-auto">
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="🔍 Cari menu..."
            className="w-full bg-white border-2 border-[#EEE7E0] focus:border-[#E3B3AD] rounded-2xl px-4 py-2.5 text-sm font-medium text-[#3B3633] outline-none placeholder:text-[#9A918A]" />
          {sections.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pt-2.5 hide-scrollbar">
              {sections.map(s => (
                <a key={s.cat} href={`#${slug(s.cat)}`} className="px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap bg-white border-2 border-[#EEE7E0] text-[#5C5450]">{s.cat}</a>
              ))}
            </div>
          )}
        </div>
      </div>

      <main className="max-w-2xl mx-auto px-4">
        {state === 'loading' && <p className="text-center text-sm font-medium text-[#9A918A] py-16">Memuat menu...</p>}
        {state === 'error' && <p className="text-center text-sm font-medium text-[#94474A] py-16">Menu belum bisa dimuat. Coba muat ulang halaman.</p>}
        {state === 'ok' && sections.length === 0 && <p className="text-center text-sm font-medium text-[#9A918A] py-16">Menu tidak ditemukan.</p>}

        {sections.map(s => (
          <section key={s.cat} id={slug(s.cat)} className="pt-6 scroll-mt-32">
            <h2 className="font-semibold text-lg mb-3">{s.cat}</h2>
            <div className="space-y-2.5">
              {s.items.map(m => {
                const sold = !!m.is_sold_out;
                const hasVariants = variantsOf(m).length > 0;
                return (
                  <button key={m.id} onClick={() => setSelected(m)} className={`w-full text-left bg-white rounded-2xl border border-[#F0EAE3] p-3 flex gap-3.5 active:scale-[0.99] transition ${sold ? 'opacity-55' : ''}`}>
                    <Thumb item={m} size={88} />
                    <div className="flex-1 min-w-0 flex flex-col">
                      <p className={`font-semibold text-[15px] leading-snug ${sold ? 'line-through text-[#766E68]' : ''}`}>{m.name}</p>
                      {m.description && <p className="text-xs text-[#766E68] font-normal mt-0.5 line-clamp-2">{m.description}</p>}
                      <div className="mt-auto pt-1.5 flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm text-[#94474A]">{rp(m.price)}</span>
                        {sold && <span className="text-[10px] font-semibold bg-[#EFE9E3] text-[#5C5450] px-2 py-0.5 rounded-full">HABIS</span>}
                        {hasVariants && !sold && <span className="text-[10px] font-medium bg-[#E0EAF5] text-[#33567D] px-2 py-0.5 rounded-full">ada pilihan</span>}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ))}

        {state === 'ok' && (
          <footer className="text-center text-xs text-[#9A918A] font-normal pt-10">
            <p>Harga bisa berubah sewaktu-waktu.</p>
            <p className="mt-1">{SHOP.name} · {SHOP.phoneDisplay}</p>
          </footer>
        )}
      </main>

      {selected && (
        <ItemSheet item={selected} variants={variantsOf(selected)} canOrder={canOrder} forcePickup={forcePickup}
          hint={!table ? 'Scan QR di meja atau kasir untuk memesan lewat HP.' : blockMsg ?? undefined}
          onAdd={addLine} onClose={() => setSelected(null)} />
      )}

      {cartOpen && table && (
        <CartSheet lines={lines} setLines={setLines} tableLabel={table.label} isKasirTable={isKasirTable}
          service={service} setService={setService} adding={!!addTo}
          name={name} setName={setName}
          busy={busy} error={orderError} onSubmit={submit} onClose={() => setCartOpen(false)} />
      )}

      {statusOpen && active && (
        <StatusSheet id={active.id} onClose={() => setStatusOpen(false)} onFinish={finishActive}
          onAddMore={() => { setAddTo(active.id); setStatusOpen(false); setCartOpen(true); setOrderError(''); }} />
      )}

      {canOrder && !cartOpen && !statusOpen && !selected && (lines.length > 0 || addTo) && (
        <button onClick={() => { setOrderError(''); setCartOpen(true); }}
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-md bg-[#F0C9C4] text-[#4A2020] rounded-2xl shadow-md px-5 py-3.5 flex items-center justify-between active:scale-95">
          <span className="font-semibold text-sm">🛒 {cart.count} item{addTo ? ' (tambahan)' : ''}</span>
          <span className="font-semibold text-sm">{rp(cart.total)}{cart.hasCustom ? ' + menyusul' : ''} · Lihat</span>
        </button>
      )}
      {toast && !cartOpen && !statusOpen && <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[45] bg-[#3B3633] text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg">{toast}</div>}
    </div>
  );
}
