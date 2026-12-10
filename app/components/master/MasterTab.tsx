'use client';
import type { ConfirmFn } from '../../hooks/useConfirm';
import type { MenuData } from '../../hooks/useMenuData';
import type { ToastFn } from '../../hooks/useToast';
import type { MasterSubTab } from '../../types';
import MenuManager from './MenuManager';
import VariantManager from './VariantManager';

export default function MasterTab({ subTab, onSubTab, data, toast, confirm }: {
  subTab: MasterSubTab; onSubTab: (t: MasterSubTab) => void; data: MenuData; toast: ToastFn; confirm: ConfirmFn;
}) {
  return (
    <div className="pt-5">
      <div className="flex gap-2 mb-6 bg-gray-100 p-1 rounded-2xl w-fit">
        {(['MENU', 'VARIAN'] as const).map(t => (
          <button key={t} onClick={() => onSubTab(t)} className={`px-5 py-2.5 rounded-xl font-black text-sm transition-all ${subTab === t ? 'bg-white text-orange-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
            {t === 'MENU' ? '🍽 Menu Utama' : '🎛 Kategori Varian'}
          </button>
        ))}
      </div>
      {subTab === 'MENU'
        ? <MenuManager data={data} toast={toast} confirm={confirm} />
        : <VariantManager data={data} toast={toast} confirm={confirm} />}
    </div>
  );
}
