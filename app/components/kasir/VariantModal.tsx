'use client';
import { useState } from 'react';
import { makeCartKey, priceDelta } from '../../lib/format';
import type { CartItem, MenuItem, OrderType, SelectedVariant, VariantGroup, VariantOption } from '../../types';

export default function VariantModal({ menu, defaultOrderType, groups, options, menuGroupIds, onAdd, onClose }: {
  menu: MenuItem; defaultOrderType: OrderType; groups: VariantGroup[]; options: VariantOption[];
  menuGroupIds: string[]; onAdd: (item: CartItem) => void; onClose: () => void;
}) {
  const [orderType, setOrderType] = useState<OrderType>(defaultOrderType);
  const [selected, setSelected] = useState<SelectedVariant[]>([]);
  const [note, setNote] = useState('');
  const [qty, setQty] = useState(1);
  const activeGroups = groups.filter(g => menuGroupIds.includes(g.id))
    .sort((a, b) => Number(!!b.is_required) - Number(!!a.is_required)); // wajib dulu, opsional (ekstra) di bawah
  const toggle = (group: VariantGroup, opt: VariantOption) => {
    const exists = selected.find(s => s.group_id === group.id && s.option_name === opt.option_name);
    const mine = { group_id: group.id, group_name: group.name, option_name: opt.option_name, price_add: opt.price_add };
    if (exists) setSelected(selected.filter(s => !(s.group_id === group.id && s.option_name === opt.option_name)));
    else if (group.is_multi) setSelected([...selected, mine]);
    else setSelected([...selected.filter(s => s.group_id !== group.id), mine]); // pilih 1: ganti pilihan lama
  };
  const extraTotal = selected.reduce((s, v) => s + v.price_add, 0);
  const finalPrice = menu.price + extraTotal;
  const requiredGroups = activeGroups.filter(g => g.is_required);
  const allRequiredFilled = requiredGroups.every(g => selected.some(s => s.group_id === g.id));
  const missingRequired = requiredGroups.filter(g => !selected.some(s => s.group_id === g.id)).map(g => g.name);
  const handleAdd = () => {
    if (!allRequiredFilled) return;
    onAdd({ cartKey: makeCartKey(menu.id, orderType, selected), id: menu.id, name: menu.name, price: menu.price, category: menu.category, qty, note, isDone: false, orderType, selectedVariants: selected, finalPrice });
    onClose();
  };
  return (
    <div className="fixed inset-0 z-[80] bg-black/50 flex items-end justify-center" onClick={onClose}>
      <div className="bg-white w-full max-w-lg rounded-t-3xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex justify-center pt-3 pb-1"><div className="w-10 h-1 bg-gray-300 rounded-full" /></div>
        <div className="px-5 pt-2 pb-4 border-b border-gray-100">
          <div className="flex justify-between items-start">
            <div><h2 className="font-black text-xl text-gray-900">{menu.name}</h2>
              <p className="text-orange-600 font-bold text-lg mt-0.5">Rp {menu.price.toLocaleString('id-ID')}</p></div>
            <button onClick={onClose} className="text-gray-400 text-3xl leading-none">×</button>
          </div>
        </div>
        <div className="px-5 py-4 border-b border-gray-100">
          <p className="text-xs font-black text-gray-500 uppercase tracking-wider mb-3">Jenis Pesanan</p>
          <div className="flex gap-3">
            {(['Take Away', 'Dine In'] as const).map(t => (
              <button key={t} onClick={() => setOrderType(t)} className={`flex-1 py-2.5 rounded-2xl font-bold text-sm border-2 transition-all ${orderType === t ? 'bg-orange-600 border-orange-600 text-white' : 'border-gray-200 text-gray-600'}`}>
                {t === 'Take Away' ? '🛍 Bungkus' : '🍽 Makan Sini'}
              </button>
            ))}
          </div>
        </div>
        {activeGroups.map(group => (
          <div key={group.id} className="px-5 py-4 border-b border-gray-100">
            <div className="flex items-center gap-2 mb-3">
              <p className="text-xs font-black text-gray-700 uppercase tracking-wider">{group.name}</p>
              {group.is_required && <span className="text-[10px] font-bold bg-red-100 text-red-600 px-2 py-0.5 rounded-full">Wajib</span>}
              <span className="text-[10px] font-bold bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">{group.is_multi ? 'Boleh pilih lebih dari 1' : 'Pilih 1'}</span>
            </div>
            <div className="flex flex-col gap-2">
              {options.filter(o => o.group_id === group.id).map(opt => {
                const isSelected = selected.some(s => s.group_id === group.id && s.option_name === opt.option_name);
                return (
                  <button key={opt.id} disabled={!!opt.is_sold_out} onClick={() => toggle(group, opt)} className={`flex justify-between items-center p-3.5 rounded-2xl border-2 transition-all text-left ${opt.is_sold_out ? 'opacity-50 cursor-not-allowed border-gray-100 bg-gray-50' : ''} ${isSelected ? 'border-orange-600 bg-orange-50' : 'border-gray-100 bg-gray-50'}`}>
                    <div className="flex items-center gap-3">
                      {group.is_multi ? (
                        <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 ${isSelected ? 'bg-orange-600 border-orange-600' : 'border-gray-300 bg-white'}`}>
                          {isSelected && <span className="text-white text-xs font-black">✓</span>}
                        </div>
                      ) : (
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${isSelected ? 'border-orange-600 bg-white' : 'border-gray-300 bg-white'}`}>
                          {isSelected && <span className="w-2.5 h-2.5 rounded-full bg-orange-600" />}
                        </div>
                      )}
                      <span className={`font-semibold text-sm ${isSelected ? 'text-orange-700' : 'text-gray-700'}`}>{opt.option_name}</span>
                    </div>
                    {opt.is_sold_out ? <span className="text-[10px] font-black bg-red-500 text-white px-2 py-0.5 rounded-full">HABIS</span> : <span className={`text-xs font-bold ${opt.price_add > 0 ? 'text-orange-600' : opt.price_add < 0 ? 'text-green-600' : 'text-gray-400'}`}>
                      {priceDelta(opt.price_add)}
                    </span>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <div className="px-5 py-4 border-b border-gray-100">
          <p className="text-xs font-black text-gray-900 uppercase tracking-wider mb-2">Catatan (Opsional)</p>
          <input placeholder="Contoh: jangan pedas..." value={note} onChange={e => setNote(e.target.value)} className="w-full bg-white border-2 border-gray-200 p-3 rounded-2xl text-sm text-gray-900 outline-none focus:border-orange-600" />
        </div>
        <div className="px-5 py-4 pb-8">
          <div className="flex gap-3 items-center">
            <div className="flex items-center gap-2 bg-gray-100 rounded-2xl px-2 py-2 shrink-0">
              <button onClick={() => setQty(q => Math.max(1, q - 1))} className="w-8 h-8 rounded-xl bg-white shadow-sm font-black text-gray-600 hover:text-orange-600 flex items-center justify-center text-lg">−</button>
              <span className="w-8 text-center font-black text-base text-gray-900">{qty}</span>
              <button onClick={() => setQty(q => q + 1)} className="w-8 h-8 rounded-xl bg-orange-600 text-white font-black flex items-center justify-center text-lg shadow-sm hover:bg-orange-700">+</button>
            </div>
            <button onClick={handleAdd} disabled={!allRequiredFilled} className={`flex-1 py-4 rounded-2xl font-black text-sm transition-all ${allRequiredFilled ? 'bg-orange-600 text-white shadow-lg active:scale-95' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}>
              {allRequiredFilled ? `Keranjang · Rp ${(finalPrice * qty).toLocaleString('id-ID')}` : `Pilih ${missingRequired.join(', ')} dulu`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
