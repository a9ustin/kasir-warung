'use client';
import { useState } from 'react';
import { priceDelta, rp } from '../lib/format';
import type { SoVariant } from '../lib/self-order';
import type { MenuItem, VariantGroup, VariantOption } from '../types';
import { lineKey, type CartLine } from './cart';

export type VariantSet = { group: VariantGroup; opts: VariantOption[] }[];

/** Lembar detail menu. Kalau pelanggan boleh memesan, ada pilihan varian, jumlah, bungkus, dan catatan. */
export default function ItemSheet({ item, variants, canOrder, forcePickup, hint, onAdd, onClose }: {
  item: MenuItem; variants: VariantSet; canOrder: boolean; forcePickup: boolean; hint?: string;
  onAdd: (l: CartLine) => void; onClose: () => void;
}) {
  const [picks, setPicks] = useState<Record<string, VariantOption[]>>({});
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');
  const [takeaway, setTakeaway] = useState(forcePickup);
  const sold = !!item.is_sold_out;
  const chosen = Object.values(picks).flat();
  const unit = Math.max(item.price + chosen.reduce((s, o) => s + o.price_add, 0), 0);
  const missing = variants.filter(v => v.group.is_required && !picks[v.group.id]?.length).map(v => v.group.name);

  const toggle = (g: VariantGroup, o: VariantOption) => {
    if (!canOrder || sold || o.is_sold_out) return;
    setPicks(p => {
      const cur = p[g.id] ?? [];
      const has = cur.some(x => x.id === o.id);
      let next: VariantOption[];
      if (g.is_multi) next = has ? cur.filter(x => x.id !== o.id) : [...cur, o];
      else next = has ? (g.is_required ? cur : []) : [o]; // pilih 1: ganti; opsional boleh dibatalkan
      const n = { ...p }; if (next.length) n[g.id] = next; else delete n[g.id];
      return n;
    });
  };

  const add = () => {
    if (missing.length) return;
    const vs: SoVariant[] = variants.flatMap(v => (picks[v.group.id] ?? []).map(o => ({
      group_id: v.group.id, group_name: v.group.name, option_name: o.option_name, price_add: o.price_add,
    })));
    const tk = forcePickup || takeaway;
    onAdd({ key: lineKey(item.id, vs, tk, note), menu_id: item.id, name: item.name, qty, note: note.trim(), takeaway: tk, variants: vs, unit });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center" onClick={onClose}>
      <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="relative">
          <div className="w-full aspect-[4/3] bg-orange-50 flex items-center justify-center text-6xl overflow-hidden sm:rounded-t-3xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {item.image_url ? <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" /> : '🍽️'}
          </div>
          <button onClick={onClose} aria-label="Tutup" className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 text-gray-600 text-xl font-black shadow">×</button>
        </div>
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-black text-xl leading-snug">{item.name}</h3>
            <p className="font-black text-lg text-orange-600 whitespace-nowrap">{rp(item.price)}</p>
          </div>
          {sold && <p className="mt-2 inline-block text-xs font-black bg-red-500 text-white px-3 py-1 rounded-full">Sedang habis</p>}
          {item.description && <p className="text-sm text-gray-600 font-medium mt-2 leading-relaxed">{item.description}</p>}

          {variants.map(({ group, opts }) => (
            <div key={group.id} className="mt-4">
              <p className="text-[11px] font-black text-gray-400 uppercase tracking-wider mb-1.5">
                {group.name}{group.is_required ? ' · wajib pilih' : ' · boleh dikosongkan'}{group.is_multi ? ' · boleh lebih dari 1' : ''}
              </p>
              <div className="flex flex-wrap gap-2">
                {opts.map(o => {
                  const on = !!picks[group.id]?.some(x => x.id === o.id);
                  return (
                    <button key={o.id} type="button" disabled={!canOrder || sold || !!o.is_sold_out} onClick={() => toggle(group, o)} role={group.is_multi ? 'checkbox' : 'radio'} aria-checked={on}
                      className={`text-xs font-bold border-2 rounded-xl px-3 py-2 transition ${o.is_sold_out ? 'bg-gray-100 border-gray-100 text-gray-400 line-through' : on ? 'bg-orange-600 border-orange-600 text-white' : 'bg-gray-50 border-gray-200 text-gray-800'} ${!canOrder ? 'cursor-default' : 'active:scale-95'}`}>
                      {o.option_name}{' '}
                      {o.is_sold_out ? <span className="no-underline text-[10px] font-black text-red-500 inline-block" style={{ textDecoration: 'none' }}>habis</span> : o.price_add !== 0 && <span className={on ? 'text-orange-100' : o.price_add > 0 ? 'text-orange-600' : 'text-green-600'}>{priceDelta(o.price_add)}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {canOrder && !sold ? (
            <>
              {!forcePickup && (
                <div className="mt-4 grid grid-cols-2 gap-2 bg-gray-100 p-1 rounded-2xl">
                  {[['Makan di sini', false], ['Bungkus', true]].map(([label, v]) => (
                    <button key={String(label)} type="button" onClick={() => setTakeaway(v as boolean)}
                      className={`py-2 rounded-xl text-xs font-black ${takeaway === v ? 'bg-white shadow text-orange-600' : 'text-gray-500'}`}>{label as string}</button>
                  ))}
                </div>
              )}
              <input value={note} onChange={e => setNote(e.target.value)} maxLength={100} placeholder="Catatan (misal: tanpa bawang)"
                className="mt-3 w-full bg-gray-50 border-2 border-gray-200 focus:border-orange-500 rounded-2xl px-3.5 py-2.5 text-sm font-bold text-gray-900 outline-none placeholder:text-gray-400" />
              <div className="mt-4 flex items-center gap-3">
                <div className="flex items-center bg-gray-100 rounded-2xl">
                  <button type="button" onClick={() => setQty(q => Math.max(1, q - 1))} className="w-10 h-11 text-xl font-black text-gray-700">−</button>
                  <span className="w-8 text-center font-black">{qty}</span>
                  <button type="button" onClick={() => setQty(q => Math.min(20, q + 1))} className="w-10 h-11 text-xl font-black text-gray-700">+</button>
                </div>
                <button type="button" onClick={add} disabled={missing.length > 0}
                  className="flex-1 bg-orange-600 disabled:bg-gray-300 text-white font-black py-3 rounded-2xl active:scale-95">
                  {missing.length ? `Pilih ${missing[0]} dulu` : `Tambah · ${rp(unit * qty)}`}
                </button>
              </div>
            </>
          ) : (
            hint && !sold && <p className="mt-5 text-xs font-bold text-gray-500 bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-center">{hint}</p>
          )}
        </div>
      </div>
    </div>
  );
}
