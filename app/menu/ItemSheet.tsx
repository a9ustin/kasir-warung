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
          <div className="w-full aspect-[4/3] bg-[#F6E6E3] flex items-center justify-center text-6xl overflow-hidden sm:rounded-t-3xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {item.image_url ? <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" /> : '🍽️'}
          </div>
          <button onClick={onClose} aria-label="Tutup" className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 text-[#5C5450] text-xl font-semibold shadow">×</button>
        </div>
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-semibold text-xl leading-snug">{item.name}</h3>
            <p className="font-semibold text-lg text-[#94474A] whitespace-nowrap">{rp(item.price)}</p>
          </div>
          {sold && <p className="mt-2 inline-block text-xs font-semibold bg-[#EFE9E3] text-[#5C5450] px-3 py-1 rounded-full">Sedang habis</p>}
          {item.description && <p className="text-sm text-[#5C5450] font-normal mt-2 leading-relaxed">{item.description}</p>}

          {variants.map(({ group, opts }) => (
            <div key={group.id} className="mt-4">
              <p className="text-[11px] font-semibold text-[#9A918A] uppercase tracking-wider mb-1.5">
                {group.name}{group.is_required ? ' · wajib pilih' : ' · boleh dikosongkan'}{group.is_multi ? ' · boleh lebih dari 1' : ''}
              </p>
              <div className="flex flex-wrap gap-2">
                {opts.map(o => {
                  const on = !!picks[group.id]?.some(x => x.id === o.id);
                  const gone = !!o.is_sold_out;
                  const mark = group.is_multi ? (
                    <span className={`w-4 h-4 rounded-[5px] flex items-center justify-center shrink-0 ${on ? 'bg-[#94474A]' : 'border-[1.5px] border-[#CFC5BC]'}`}>
                      {on && <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>}
                    </span>
                  ) : (
                    <span className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 border-[1.5px] ${on ? 'border-[#94474A]' : 'border-[#CFC5BC]'}`}>
                      {on && <span className="w-2 h-2 rounded-full bg-[#94474A]" />}
                    </span>
                  );
                  return (
                    <button key={o.id} type="button" disabled={!canOrder || sold || gone} onClick={() => toggle(group, o)} role={group.is_multi ? 'checkbox' : 'radio'} aria-checked={on}
                      className={`flex items-center gap-2 text-[13.5px] border rounded-[14px] px-3.5 py-2.5 transition ${gone ? 'bg-[#F6F1EC] border-[#F0EAE3] text-[#9A918A]' : on ? 'bg-[#F8E3E0] border-[#E9B8B3] text-[#4A2020] font-medium' : 'bg-white border-[#EEE7E0] text-[#3B3633]'} ${!canOrder ? 'cursor-default' : 'active:scale-95'}`}>
                      {mark}
                      <span className={gone ? 'line-through' : ''}>{o.option_name}</span>
                      {gone ? <span className="text-[11px] text-[#9A918A]">habis</span> : o.price_add !== 0 && <span className="text-[#94474A] font-medium">{priceDelta(o.price_add)}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {canOrder && !sold ? (
            <>
              {!forcePickup && (
                <div className="mt-4 grid grid-cols-2 gap-2 bg-[#F1EBE5] p-1 rounded-2xl">
                  {[['Makan di sini', false], ['Bungkus', true]].map(([label, v]) => (
                    <button key={String(label)} type="button" onClick={() => setTakeaway(v as boolean)}
                      className={`py-2 rounded-xl text-xs font-semibold ${takeaway === v ? 'bg-white shadow text-[#94474A]' : 'text-[#766E68]'}`}>{label as string}</button>
                  ))}
                </div>
              )}
              <input value={note} onChange={e => setNote(e.target.value)} maxLength={100} placeholder="Catatan (misal: tanpa bawang)"
                className="mt-3 w-full bg-[#FBF8F5] border-2 border-[#EEE7E0] focus:border-[#E3B3AD] rounded-2xl px-3.5 py-2.5 text-sm font-medium text-[#3B3633] outline-none placeholder:text-[#9A918A]" />
              <div className="mt-4 flex items-center gap-3">
                <div className="flex items-center bg-[#F1EBE5] rounded-2xl">
                  <button type="button" onClick={() => setQty(q => Math.max(1, q - 1))} className="w-10 h-11 text-xl font-semibold text-[#5C5450]">−</button>
                  <span className="w-8 text-center font-semibold">{qty}</span>
                  <button type="button" onClick={() => setQty(q => Math.min(20, q + 1))} className="w-10 h-11 text-xl font-semibold text-[#5C5450]">+</button>
                </div>
                <button type="button" onClick={add} disabled={missing.length > 0}
                  className="flex-1 bg-[#F0C9C4] disabled:bg-[#EFE9E3] disabled:text-[#9A918A] text-[#4A2020] font-semibold py-3 rounded-2xl active:scale-95">
                  {missing.length ? `Pilih ${missing[0]} dulu` : `Tambah · ${rp(unit * qty)}`}
                </button>
              </div>
            </>
          ) : (
            hint && !sold && <p className="mt-5 text-xs font-medium text-[#766E68] bg-[#FBF8F5] border border-[#EEE7E0] rounded-2xl px-4 py-3 text-center">{hint}</p>
          )}
        </div>
      </div>
    </div>
  );
}
