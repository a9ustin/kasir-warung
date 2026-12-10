'use client';
import { useState } from 'react';
import ModernInput from '../ModernInput';
import type { MenuItem, MenuVariantGroup } from '../../types';

export default function MenuGrid({ menuList, menuVariantGroups, onPick }: {
  menuList: MenuItem[]; menuVariantGroups: MenuVariantGroup[]; onPick: (m: MenuItem) => void;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  const categories = ['All', ...Array.from(new Set(menuList.map(m => m.category)))];
  const filtered = menuList.filter(m =>
    (activeCategory === 'All' || m.category === activeCategory) &&
    m.name.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="xl:col-span-8">
      <div className="mb-4"><ModernInput type="text" placeholder="🔍 Cari menu..." className="bg-white" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} /></div>
      <div className="flex gap-2 overflow-x-auto pb-3 mb-4 hide-scrollbar">
        {categories.map(c => (
          <button key={c} onClick={() => setActiveCategory(c)} className={`px-4 py-1.5 rounded-full font-bold whitespace-nowrap border-2 text-sm transition-all ${activeCategory === c ? 'bg-orange-600 border-orange-600 text-white' : 'bg-white border-gray-200 text-gray-600'}`}>{c}</button>
        ))}
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-4 xl:grid-cols-5 gap-2">
        {filtered.map(m => {
          const hasVariants = menuVariantGroups.some(mvg => mvg.menu_id === m.id);
          return (
            <button key={m.id} onClick={() => onPick(m)} className="bg-white p-3 rounded-2xl border-2 border-gray-100 text-left hover:border-orange-400 active:scale-95 transition-all group relative flex flex-col justify-between shadow-sm">
              <p className="font-bold text-xs leading-snug text-gray-800">{m.name}</p>
              <div className="flex items-center justify-between mt-2 gap-1">
                <p className="text-xs text-orange-600 whitespace-nowrap">Rp {m.price.toLocaleString('id-ID')}</p>
                {hasVariants && <span className="text-[8px] font-bold bg-blue-100 text-blue-500 px-1 py-0.5 rounded-full shrink-0">var</span>}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
