'use client';
import { useState } from 'react';
import { rp } from '../../lib/format';
import type { CartItem } from '../../types';

export default function CartItemRow({ item, onDelta, onQtyChange, onQtyBlur, onEdit }: {
  item: CartItem;
  onDelta: (d: number) => void;
  onQtyChange: (v: string) => void;
  onQtyBlur: () => void;
  onEdit: (patch: { name: string; price: number; note: string }) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(item.name);
  const [price, setPrice] = useState(String(item.finalPrice));
  const [note, setNote] = useState(item.note ?? '');

  const startEdit = () => { setName(item.name); setPrice(String(item.finalPrice)); setNote(item.note ?? ''); setEditing(true); };
  const priceNum = parseInt(price);
  const valid = name.trim().length > 0 && !isNaN(priceNum) && priceNum >= 0;
  const save = () => {
    if (!valid) return;
    onEdit({ name: name.trim(), price: priceNum, note: note.trim() });
    setEditing(false);
  };

  return (
    <div className="bg-[#FBF8F5] p-3.5 rounded-2xl border border-[#F0EAE3]">
      <div className="flex justify-between items-start gap-2">
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm leading-snug">
            {item.name}
            {item.isEdited && <span className="ml-1.5 text-[9px] font-medium bg-[#FDF6DE] text-[#6F5410] px-1.5 py-0.5 rounded-full align-middle">diubah</span>}
          </p>
          {item.selectedVariants.length > 0 && <p className="text-xs text-[#94474A] font-semibold mt-0.5">{item.selectedVariants.map(v => v.option_name).join(', ')}</p>}
          <p className="text-xs text-[#9A918A] mt-0.5">{item.orderType} · {rp(item.finalPrice)} × {Number(item.qty) || 1} = {rp(item.finalPrice * (Number(item.qty) || 1))}</p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button onClick={() => (editing ? setEditing(false) : startEdit())} title="Edit nama / harga" className={`w-8 h-8 rounded-xl border text-sm flex items-center justify-center ${editing ? 'bg-[#FDF6DE] border-[#EBD38A]' : 'bg-white border-[#EEE7E0]'}`}>✏️</button>
          <div className="flex items-center gap-1 bg-white border border-[#EEE7E0] rounded-xl px-1 py-1">
            <button onClick={() => onDelta(-1)} className="text-[#766E68] hover:text-[#94474A] font-semibold w-6 h-6 flex items-center justify-center">−</button>
            <input type="number" value={item.qty} onChange={e => onQtyChange(e.target.value)} onBlur={onQtyBlur} className="w-7 text-center text-sm font-medium bg-transparent outline-none" />
            <button onClick={() => onDelta(1)} className="text-[#766E68] hover:text-[#94474A] font-semibold w-6 h-6 flex items-center justify-center">+</button>
          </div>
        </div>
      </div>

      {editing ? (
        <div className="mt-3 pt-3 border-t border-dashed border-[#EEE7E0] space-y-2">
          <div>
            <p className="text-[10px] font-medium text-[#766E68] uppercase mb-1">Nama</p>
            <input value={name} onChange={e => setName(e.target.value)} className="w-full bg-white border border-[#EEE7E0] focus:border-[#E3B3AD] rounded-xl p-2.5 text-sm font-medium outline-none" />
          </div>
          <div>
            <p className="text-[10px] font-medium text-[#766E68] uppercase mb-1">Harga satuan (Rp)</p>
            <input type="number" inputMode="numeric" value={price} onChange={e => setPrice(e.target.value)} className="w-full bg-white border border-[#EEE7E0] focus:border-[#E3B3AD] rounded-xl p-2.5 text-sm font-medium outline-none" />
          </div>
          <div>
            <p className="text-[10px] font-medium text-[#766E68] uppercase mb-1">Catatan</p>
            <input value={note} onChange={e => setNote(e.target.value)} placeholder="Opsional" className="w-full bg-white border border-[#EEE7E0] focus:border-[#E3B3AD] rounded-xl p-2.5 text-sm outline-none" />
          </div>
          <div className="flex gap-2 pt-1">
            <button onClick={() => setEditing(false)} className="flex-1 py-2 rounded-xl bg-[#E6DFD8] text-[#5C5450] font-medium text-xs">Batal</button>
            <button onClick={save} disabled={!valid} className={`flex-1 py-2 rounded-xl font-semibold text-xs ${valid ? 'bg-[#F0C9C4] text-[#4A2020]' : 'bg-[#EFE9E3] text-[#9A918A]'}`}>Simpan</button>
          </div>
        </div>
      ) : (
        item.note && <p className="text-xs text-[#94474A] mt-1 italic">📝 {item.note}</p>
      )}
    </div>
  );
}
