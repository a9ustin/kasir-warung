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
        <div className="flex justify-center pt-3 pb-1"><div className="w-10 h-1 bg-[#E6DFD8] rounded-full" /></div>
        <div className="px-5 pt-2 pb-4 border-b border-[#F0EAE3]">
          <div className="flex justify-between items-start">
            <div><h2 className="font-semibold text-xl text-[#3B3633]">{menu.name}</h2>
              <p className="text-[#94474A] font-medium text-lg mt-0.5">Rp {menu.price.toLocaleString('id-ID')}</p></div>
            <button onClick={onClose} className="text-[#9A918A] text-3xl leading-none">×</button>
          </div>
        </div>
        <div className="px-5 py-4 border-b border-[#F0EAE3]">
          <p className="text-xs font-semibold text-[#766E68] uppercase tracking-wider mb-3">Jenis Pesanan</p>
          <div className="flex gap-3">
            {(['Take Away', 'Dine In'] as const).map(t => (
              <button key={t} onClick={() => setOrderType(t)} className={`flex-1 py-2.5 rounded-2xl font-medium text-sm border transition-all ${orderType === t ? 'bg-[#F0C9C4] border-[#E3B3AD] text-[#4A2020]' : 'border-[#EEE7E0] text-[#5C5450]'}`}>
                {t === 'Take Away' ? '🛍 Bungkus' : '🍽 Makan Sini'}
              </button>
            ))}
          </div>
        </div>
        {activeGroups.map(group => (
          <div key={group.id} className="px-5 py-4 border-b border-[#F0EAE3]">
            <div className="flex items-center gap-2 mb-3">
              <p className="text-xs font-semibold text-[#5C5450] uppercase tracking-wider">{group.name}</p>
              {group.is_required && <span className="text-[10px] font-medium bg-[#F8ECEA] text-[#94474A] px-2 py-0.5 rounded-full">Wajib</span>}
              <span className="text-[10px] font-medium bg-[#F1EBE5] text-[#766E68] px-2 py-0.5 rounded-full">{group.is_multi ? 'Boleh pilih lebih dari 1' : 'Pilih 1'}</span>
            </div>
            <div className="flex flex-col gap-2">
              {options.filter(o => o.group_id === group.id).map(opt => {
                const isSelected = selected.some(s => s.group_id === group.id && s.option_name === opt.option_name);
                return (
                  <button key={opt.id} disabled={!!opt.is_sold_out} onClick={() => toggle(group, opt)} className={`flex justify-between items-center p-3.5 rounded-2xl border transition-all text-left ${opt.is_sold_out ? 'opacity-50 cursor-not-allowed border-[#F0EAE3] bg-[#FBF8F5]' : ''} ${isSelected ? 'border-[#E3B3AD] bg-[#F6E6E3]' : 'border-[#F0EAE3] bg-[#FBF8F5]'}`}>
                    <div className="flex items-center gap-3">
                      {group.is_multi ? (
                        <div className={`w-4 h-4 rounded-[5px] flex items-center justify-center shrink-0 ${isSelected ? 'bg-[#94474A]' : 'border-[1.5px] border-[#CFC5BC] bg-white'}`}>
                          {isSelected && <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5L20 7" /></svg>}
                        </div>
                      ) : (
                        <div className={`w-4 h-4 rounded-full border-[1.5px] flex items-center justify-center shrink-0 bg-white ${isSelected ? 'border-[#94474A]' : 'border-[#CFC5BC]'}`}>
                          {isSelected && <span className="w-2 h-2 rounded-full bg-[#94474A]" />}
                        </div>
                      )}
                      <span className={`font-semibold text-sm ${isSelected ? 'text-[#94474A]' : 'text-[#5C5450]'}`}>{opt.option_name}</span>
                    </div>
                    {opt.is_sold_out ? <span className="text-[10px] font-semibold bg-[#F8ECEA] text-[#94474A] px-2 py-0.5 rounded-full">HABIS</span> : <span className={`text-xs font-medium ${opt.price_add > 0 ? 'text-[#94474A]' : opt.price_add < 0 ? 'text-[#2E5E3E]' : 'text-[#9A918A]'}`}>
                      {priceDelta(opt.price_add)}
                    </span>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <div className="px-5 py-4 border-b border-[#F0EAE3]">
          <p className="text-xs font-semibold text-[#3B3633] uppercase tracking-wider mb-2">Catatan (Opsional)</p>
          <input placeholder="Contoh: jangan pedas..." value={note} onChange={e => setNote(e.target.value)} className="w-full bg-white border border-[#EEE7E0] p-3 rounded-2xl text-sm text-[#3B3633] outline-none focus:border-[#E3B3AD]" />
        </div>
        <div className="px-5 py-4 pb-8">
          <div className="flex gap-3 items-center">
            <div className="flex items-center gap-2 bg-[#F1EBE5] rounded-2xl px-2 py-2 shrink-0">
              <button onClick={() => setQty(q => Math.max(1, q - 1))} className="w-8 h-8 rounded-xl bg-white font-semibold text-[#5C5450] hover:text-[#94474A] flex items-center justify-center text-lg">−</button>
              <span className="w-8 text-center font-semibold text-base text-[#3B3633]">{qty}</span>
              <button onClick={() => setQty(q => q + 1)} className="w-8 h-8 rounded-xl bg-[#F0C9C4] text-[#4A2020] font-semibold flex items-center justify-center text-lg hover:bg-[#F0C9C4]">+</button>
            </div>
            <button onClick={handleAdd} disabled={!allRequiredFilled} className={`flex-1 py-4 rounded-2xl font-semibold text-sm transition-all ${allRequiredFilled ? 'bg-[#F0C9C4] text-[#4A2020] active:scale-95' : 'bg-[#EFE9E3] text-[#9A918A] cursor-not-allowed'}`}>
              {allRequiredFilled ? `Keranjang · Rp ${(finalPrice * qty).toLocaleString('id-ID')}` : `Pilih ${missingRequired.join(', ')} dulu`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
