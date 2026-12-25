'use client';
import { useState } from 'react';
import type { CartApi } from '../../hooks/useCart';
import type { MenuData } from '../../hooks/useMenuData';
import { rp } from '../../lib/format';
import type { MenuItem } from '../../types';
import CartPanel from './CartPanel';
import MenuGrid from './MenuGrid';
import VariantModal from './VariantModal';

export default function KasirTab({ menu, cart, queueNo, onSubmit, onPrint, toast }: {
  menu: MenuData; cart: CartApi; queueNo: number; onSubmit: () => void; onPrint: () => void; toast: (m: string) => void;
}) {
  const [variantModal, setVariantModal] = useState<MenuItem | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      {variantModal && (
        <VariantModal menu={variantModal} defaultOrderType={cart.defaultOrderType} groups={menu.variantGroups} options={menu.variantOptions}
          menuGroupIds={menu.menuVariantGroups.filter(mvg => mvg.menu_id === variantModal.id).map(mvg => mvg.group_id)}
          onAdd={item => { cart.addItem(item); toast('Masuk keranjang! 🛒'); }}
          onClose={() => setVariantModal(null)} />
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start pb-28 xl:pb-6 pt-5">
        <MenuGrid menuList={menu.menuList} menuVariantGroups={menu.menuVariantGroups} onPick={setVariantModal} onSoldOut={() => toast('Menu ini sedang habis')} />

        <CartPanel cart={cart} queueNo={queueNo} mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)}
          onCancelEdit={() => { cart.clear(); setMobileOpen(false); }}
          onSubmit={onSubmit} onPrint={onPrint} toast={toast} />

        {!mobileOpen && (
          <div className="fixed bottom-0 left-0 right-0 bg-white p-4 border-t shadow-[0_-4px_20px_rgba(0,0,0,0.08)] z-50 xl:hidden flex justify-between items-center">
            <div>
              <p className="text-xs text-[#766E68] font-medium">{cart.items.reduce((a, c) => a + (Number(c.qty) || 0), 0)} item</p>
              <p className="text-lg font-semibold text-[#94474A]">{rp(cart.remainder)}</p>
            </div>
            <button onClick={() => setMobileOpen(true)} className="bg-[#F0C9C4] text-[#4A2020] font-semibold px-5 py-3 rounded-2xl shadow-lg text-sm">🛒 Buka Kasir</button>
          </div>
        )}
      </div>
    </>
  );
}
