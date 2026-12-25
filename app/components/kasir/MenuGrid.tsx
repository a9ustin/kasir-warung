'use client';
import { useState } from 'react';
import ModernInput from '../ModernInput';
import type { MenuItem, MenuVariantGroup } from '../../types';
import { byMenuOrder, orderedCategories } from '../../lib/order';

export default function MenuGrid({ menuList, menuVariantGroups, onPick, onSoldOut }: {
  menuList: MenuItem[]; menuVariantGroups: MenuVariantGroup[]; onPick: (m: MenuItem) => void; onSoldOut: () => void;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  const catOrder = orderedCategories(menuList);
  const categories = ['All', ...catOrder];
  const filtered = menuList.filter(m =>
    (activeCategory === 'All' || m.category === activeCategory) &&
    m.name.toLowerCase().includes(searchQuery.toLowerCase()))
    .sort((a, b) => catOrder.indexOf(a.category) - catOrder.indexOf(b.category) || byMenuOrder(a, b));

  return (
    <div className="xl:col-span-8">
      <div className="mb-4"><ModernInput type="text" placeholder="🔍 Cari menu..." className="bg-white" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} /></div>
      <div className="flex gap-2 overflow-x-auto pb-3 mb-4 hide-scrollbar">
        {categories.map(c => (
          <button key={c} onClick={() => setActiveCategory(c)} className={`px-4 py-1.5 rounded-full font-medium whitespace-nowrap border text-sm transition-all ${activeCategory === c ? 'bg-[#F0C9C4] border-[#E3B3AD] text-[#4A2020]' : 'bg-white border-[#EEE7E0] text-[#5C5450]'}`}>{c}</button>
        ))}
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-4 xl:grid-cols-5 gap-2">
        {filtered.map(m => {
          const hasVariants = menuVariantGroups.some(mvg => mvg.menu_id === m.id);
          return (
            <button key={m.id} onClick={() => m.is_sold_out ? onSoldOut() : onPick(m)} className={`p-3 rounded-2xl border text-left transition-all group relative flex flex-col justify-between ${m.is_sold_out ? 'bg-[#F1EBE5] border-[#F0EAE3] opacity-60' : 'bg-white border-[#F0EAE3] hover:border-[#E3B3AD] active:scale-95'}`}>
              {m.is_sold_out && <span className="absolute top-1.5 right-1.5 text-[8px] font-semibold bg-[#F8ECEA] text-[#94474A] px-1.5 py-0.5 rounded-full">HABIS</span>}
              <p className={`font-medium text-xs leading-snug ${m.is_sold_out ? 'text-[#766E68] line-through pr-8' : 'text-[#3B3633]'}`}>{m.name}</p>
              <div className="flex items-center justify-between mt-2 gap-1">
                <p className="text-xs text-[#94474A] whitespace-nowrap">Rp {m.price.toLocaleString('id-ID')}</p>
                {hasVariants && <span className="text-[8px] font-medium bg-[#E0EAF5] text-[#33567D] px-1 py-0.5 rounded-full shrink-0">var</span>}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
