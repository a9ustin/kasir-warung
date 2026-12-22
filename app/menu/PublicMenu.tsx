'use client';
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabase';
import { priceDelta, rp } from '../lib/format';
import { HOURS, SHOP } from '../lib/shop';
import type { MenuItem, MenuVariantGroup, VariantGroup, VariantOption } from '../types';

const CATEGORY_ORDER = ['Nasi', 'Ala Carte', 'Snack', 'Minuman', 'Tambahan', 'Rokok', 'Sembako'];

/** Menit sejak tengah malam, waktu Jakarta. */
function jakartaMinutes() {
  const parts = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Jakarta' }).formatToParts(new Date());
  const get = (t: string) => Number(parts.find(p => p.type === t)?.value ?? 0) % 24;
  return get('hour') * 60 + get('minute');
}
const jam = (h: number) => `${String(h).padStart(2, '0')}.00`;
const slug = (s: string) => 'cat-' + s.toLowerCase().replace(/[^a-z0-9]+/g, '-');

function Thumb({ item, size }: { item: MenuItem; size: number }) {
  return (
    <div className="shrink-0 rounded-2xl bg-orange-50 border border-orange-100 overflow-hidden flex items-center justify-center text-2xl" style={{ width: size, height: size }}>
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

  const open = minutes !== null && minutes >= HOURS.open * 60 && minutes < HOURS.close * 60;
  const variantsOf = (m: MenuItem) =>
    links.filter(l => l.menu_id === m.id)
      .map(l => groups.find(g => g.id === l.group_id))
      .filter(Boolean)
      .map(g => ({ group: g as VariantGroup, opts: options.filter(o => o.group_id === g!.id) }))
      .filter(x => x.opts.length > 0);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-gray-900 pb-16">
      <header className="bg-white border-b border-gray-100 px-4 pt-6 pb-4">
        <div className="max-w-2xl mx-auto flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon-192.png" alt="" width={60} height={60} className="rounded-2xl shrink-0" />
          <div className="min-w-0">
            <h1 className="font-black text-xl tracking-tight">{SHOP.name}</h1>
            <p className="text-xs text-gray-500 font-medium">{SHOP.addressLines.join(', ')}</p>
            {minutes !== null && (
              <p className={`inline-block mt-1.5 text-[11px] font-black px-2.5 py-0.5 rounded-full ${open ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                {open ? `Buka · sampai ${jam(HOURS.close)}` : `Tutup · buka ${jam(HOURS.open)}–${jam(HOURS.close)}`}
              </p>
            )}
          </div>
        </div>
      </header>

      <div className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur border-b border-gray-100 px-4 py-3">
        <div className="max-w-2xl mx-auto">
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="🔍 Cari menu..."
            className="w-full bg-white border-2 border-gray-200 focus:border-orange-500 rounded-2xl px-4 py-2.5 text-sm font-bold text-gray-900 outline-none placeholder:text-gray-400" />
          {sections.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pt-2.5 hide-scrollbar">
              {sections.map(s => (
                <a key={s.cat} href={`#${slug(s.cat)}`} className="px-3.5 py-1.5 rounded-full text-xs font-black whitespace-nowrap bg-white border-2 border-gray-200 text-gray-600">{s.cat}</a>
              ))}
            </div>
          )}
        </div>
      </div>

      <main className="max-w-2xl mx-auto px-4">
        {state === 'loading' && <p className="text-center text-sm font-bold text-gray-400 py-16">Memuat menu...</p>}
        {state === 'error' && <p className="text-center text-sm font-bold text-red-500 py-16">Menu belum bisa dimuat. Coba muat ulang halaman.</p>}
        {state === 'ok' && sections.length === 0 && <p className="text-center text-sm font-bold text-gray-400 py-16">Menu tidak ditemukan.</p>}

        {sections.map(s => (
          <section key={s.cat} id={slug(s.cat)} className="pt-6 scroll-mt-32">
            <h2 className="font-black text-lg mb-3">{s.cat}</h2>
            <div className="space-y-2.5">
              {s.items.map(m => {
                const sold = !!m.is_sold_out;
                const hasVariants = variantsOf(m).length > 0;
                return (
                  <button key={m.id} onClick={() => setSelected(m)} className={`w-full text-left bg-white rounded-2xl border border-gray-100 p-3 flex gap-3.5 shadow-sm active:scale-[0.99] transition ${sold ? 'opacity-55' : ''}`}>
                    <Thumb item={m} size={88} />
                    <div className="flex-1 min-w-0 flex flex-col">
                      <p className={`font-black text-[15px] leading-snug ${sold ? 'line-through text-gray-500' : ''}`}>{m.name}</p>
                      {m.description && <p className="text-xs text-gray-500 font-medium mt-0.5 line-clamp-2">{m.description}</p>}
                      <div className="mt-auto pt-1.5 flex items-center gap-2 flex-wrap">
                        <span className="font-black text-sm text-orange-600">{rp(m.price)}</span>
                        {sold && <span className="text-[10px] font-black bg-red-500 text-white px-2 py-0.5 rounded-full">HABIS</span>}
                        {hasVariants && !sold && <span className="text-[10px] font-bold bg-blue-100 text-blue-600 px-2 py-0.5 rounded-full">ada pilihan</span>}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ))}

        {state === 'ok' && (
          <footer className="text-center text-xs text-gray-400 font-medium pt-10">
            <p>Harga bisa berubah sewaktu-waktu.</p>
            <p className="mt-1">{SHOP.name} · {SHOP.phoneDisplay}</p>
          </footer>
        )}
      </main>

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center" onClick={() => setSelected(null)}>
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="relative">
              <div className="w-full aspect-[4/3] bg-orange-50 flex items-center justify-center text-6xl overflow-hidden sm:rounded-t-3xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {selected.image_url ? <img src={selected.image_url} alt={selected.name} className="w-full h-full object-cover" /> : '🍽️'}
              </div>
              <button onClick={() => setSelected(null)} aria-label="Tutup" className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 text-gray-600 text-xl font-black shadow">×</button>
            </div>
            <div className="p-5">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-black text-xl leading-snug">{selected.name}</h3>
                <p className="font-black text-lg text-orange-600 whitespace-nowrap">{rp(selected.price)}</p>
              </div>
              {selected.is_sold_out && <p className="mt-2 inline-block text-xs font-black bg-red-500 text-white px-3 py-1 rounded-full">Sedang habis</p>}
              {selected.description && <p className="text-sm text-gray-600 font-medium mt-2 leading-relaxed">{selected.description}</p>}

              {variantsOf(selected).map(({ group, opts }) => (
                <div key={group.id} className="mt-4">
                  <p className="text-[11px] font-black text-gray-400 uppercase tracking-wider mb-1.5">{group.name}{group.is_required ? ' · pilih salah satu' : ''}</p>
                  <div className="flex flex-wrap gap-2">
                    {opts.map(o => (
                      <span key={o.id} className="text-xs font-bold bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5">
                        {o.option_name} <span className={o.price_add > 0 ? 'text-orange-600' : o.price_add < 0 ? 'text-green-600' : 'text-gray-400'}>{o.price_add !== 0 && priceDelta(o.price_add)}</span>
                      </span>
                    ))}
                  </div>
                </div>
              ))}

              <a href={`https://wa.me/${SHOP.phoneIntl}?text=${encodeURIComponent(`Halo ${SHOP.name}, saya mau pesan: ${selected.name}`)}`} target="_blank" rel="noreferrer"
                className="mt-6 block text-center bg-green-600 text-white font-black py-3.5 rounded-2xl active:scale-95">
                Pesan lewat WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
