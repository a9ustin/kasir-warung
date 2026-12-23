'use client';
import { useState } from 'react';
import { supabase } from '../../supabase';
import type { MenuData } from '../../hooks/useMenuData';
import type { ConfirmFn } from '../../hooks/useConfirm';
import type { ToastFn } from '../../hooks/useToast';
import type { VariantGroup, VariantOption } from '../../types';
import ModernInput from '../ModernInput';
import { priceDelta } from '../../lib/format';

export default function VariantManager({ data, toast, confirm }: { data: MenuData; toast: ToastFn; confirm: ConfirmFn }) {
  const { menuList, variantGroups, setVariantGroups, variantOptions, setVariantOptions, menuVariantGroups, setMenuVariantGroups } = data;
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupRequired, setNewGroupRequired] = useState(false);
  const [newGroupMulti, setNewGroupMulti] = useState(false);
  const [expandedGroupId, setExpandedGroupId] = useState<string | null>(null);
  const [newOptName, setNewOptName] = useState('');
  const [newOptPrice, setNewOptPrice] = useState('');

  const addGroup = async () => {
    if (!newGroupName) return toast('Isi nama grup!');
    const { data: rows, error } = await supabase.from('variant_groups').insert([{ name: newGroupName, is_required: newGroupRequired, ...(newGroupMulti ? { is_multi: true } : {}) }]).select();
    if (!error && rows) { setVariantGroups([...variantGroups, rows[0]]); setNewGroupName(''); setNewGroupRequired(false); setNewGroupMulti(false); toast('Grup ditambah! ✅'); }
    else if (error) toast(newGroupMulti ? 'Gagal. Sudah jalankan SQL pesan sendiri terbaru?' : 'Gagal menambah grup.');
  };

  const toggleRequired = async (group: VariantGroup) => {
    const newVal = !group.is_required;
    setVariantGroups(prev => prev.map(g => g.id === group.id ? { ...g, is_required: newVal } : g));
    await supabase.from('variant_groups').update({ is_required: newVal }).eq('id', group.id);
    toast(newVal ? 'Dijadikan wajib ✅' : 'Dijadikan opsional ✅');
  };

  const toggleMulti = async (group: VariantGroup) => {
    const newVal = !group.is_multi;
    const { error } = await supabase.from('variant_groups').update({ is_multi: newVal }).eq('id', group.id);
    if (error) return toast('Gagal. Sudah jalankan SQL pesan sendiri terbaru?');
    setVariantGroups(prev => prev.map(g => g.id === group.id ? { ...g, is_multi: newVal } : g));
    toast(newVal ? 'Boleh pilih lebih dari 1 ✅' : 'Hanya boleh pilih 1 ✅');
  };

  const deleteGroup = (id: string) => confirm('Hapus grup varian ini?', async () => {
    await supabase.from('variant_groups').delete().eq('id', id);
    setVariantGroups(variantGroups.filter(g => g.id !== id));
    setVariantOptions(variantOptions.filter(o => o.group_id !== id));
    setMenuVariantGroups(menuVariantGroups.filter(mvg => mvg.group_id !== id));
    toast('Dihapus! 🗑️');
  });

  /** Tandai satu opsi (misal topping) habis / ada lagi. */
  const toggleOptionStock = async (opt: VariantOption) => {
    const sold = !opt.is_sold_out;
    const { error } = await supabase.from('variant_options').update({ is_sold_out: sold }).eq('id', opt.id);
    if (error) return toast('Gagal. Sudah jalankan SQL pesan sendiri terbaru?');
    setVariantOptions(prev => prev.map(o => o.id === opt.id ? { ...o, is_sold_out: sold } : o));
    toast(sold ? `${opt.option_name} ditandai HABIS` : `${opt.option_name} ada lagi ✅`);
  };

  const addOption = async (groupId: string) => {
    if (!newOptName) return toast('Isi nama opsi!');
    const { data: rows, error } = await supabase.from('variant_options').insert([{ group_id: groupId, option_name: newOptName, price_add: parseInt(newOptPrice) || 0 }]).select();
    if (!error && rows) { setVariantOptions([...variantOptions, rows[0]]); setNewOptName(''); setNewOptPrice(''); toast('Opsi ditambah!'); }
  };

  const deleteOption = async (id: string) => {
    await supabase.from('variant_options').delete().eq('id', id);
    setVariantOptions(variantOptions.filter(o => o.id !== id)); toast('Dihapus!');
  };

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-3xl border shadow-sm">
        <h3 className="font-black text-lg mb-1">Tambah Grup Varian Baru</h3>
        <p className="text-xs text-gray-500 mb-3">Contoh: &quot;Level Gula&quot;, &quot;Pilihan Es&quot;, &quot;Pilihan Sambal&quot;</p>
        <div className="flex gap-3 flex-wrap">
          <ModernInput placeholder="Nama Grup" value={newGroupName} onChange={e => setNewGroupName(e.target.value)} className="text-sm flex-1 min-w-[200px]" />
          <div className="flex items-center gap-2 bg-gray-50 border-2 border-gray-200 rounded-2xl px-4">
            <input type="checkbox" id="req-new" checked={newGroupRequired} onChange={e => setNewGroupRequired(e.target.checked)} className="w-4 h-4" />
            <label htmlFor="req-new" className="text-sm font-bold text-gray-600 cursor-pointer whitespace-nowrap">Wajib dipilih</label>
          </div>
          <div className="flex items-center gap-2 bg-gray-50 border-2 border-gray-200 rounded-2xl px-4">
            <input type="checkbox" id="multi-new" checked={newGroupMulti} onChange={e => setNewGroupMulti(e.target.checked)} className="w-4 h-4" />
            <label htmlFor="multi-new" className="text-sm font-bold text-gray-600 cursor-pointer whitespace-nowrap">Boleh pilih lebih dari 1</label>
          </div>
          <button onClick={addGroup} className="bg-orange-600 text-white font-black rounded-2xl px-6 py-3 text-sm shadow-md hover:bg-orange-700 active:scale-95">Buat Grup ✅</button>
        </div>
      </div>

      {variantGroups.length === 0 && (
        <div className="bg-white p-10 rounded-3xl border shadow-sm text-center text-gray-400">
          <p className="text-4xl mb-3">🎛</p><p className="font-bold">Belum ada grup varian</p>
        </div>
      )}

      {variantGroups.map(g => {
        const opts = variantOptions.filter(o => o.group_id === g.id);
        const linkedMenuCount = menuVariantGroups.filter(mvg => mvg.group_id === g.id).length;
        const isExpanded = expandedGroupId === g.id;
        return (
          <div key={g.id} className="bg-white rounded-3xl border shadow-sm overflow-hidden">
            <div className="p-5 flex justify-between items-start cursor-pointer hover:bg-gray-50" onClick={() => setExpandedGroupId(isExpanded ? null : g.id)}>
              <div>
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <h3 className="font-black text-lg">{g.name}</h3>
                  <button onClick={e => { e.stopPropagation(); toggleRequired(g); }}
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-full transition-all ${g.is_required ? 'bg-red-100 text-red-600 hover:bg-red-200' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
                    {g.is_required ? '🔴 Wajib (klik jadi opsional)' : '⚪ Opsional (klik jadi wajib)'}
                  </button>
                  <button onClick={e => { e.stopPropagation(); toggleMulti(g); }}
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-full transition-all ${g.is_multi ? 'bg-blue-100 text-blue-600 hover:bg-blue-200' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
                    {g.is_multi ? '☑️ Boleh pilih >1 (klik jadi pilih 1)' : '🔘 Pilih 1 saja (klik jadi boleh >1)'}
                  </button>
                </div>
                <p className="text-xs text-gray-500">
                  {opts.length > 0 ? opts.map(o => o.option_name).join(', ') : 'Belum ada opsi'} · <span className="text-blue-500 font-bold">{linkedMenuCount} menu terhubung</span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-gray-400">{isExpanded ? '▲' : '▼'}</span>
                <button onClick={e => { e.stopPropagation(); deleteGroup(g.id); }} className="bg-red-100 text-red-600 px-3 py-1.5 rounded-xl text-xs font-black hover:bg-red-200">🗑️</button>
              </div>
            </div>
            {isExpanded && (
              <div className="border-t border-gray-100 p-5">
                <div className="flex flex-wrap gap-2 mb-4">
                  {opts.map(opt => (
                    <div key={opt.id} className={`flex items-center gap-2 border rounded-xl px-3 py-2 ${opt.is_sold_out ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-200'}`}>
                      <span className={`font-semibold text-sm ${opt.is_sold_out ? 'text-gray-400 line-through' : 'text-gray-800'}`}>{opt.option_name}</span>
                      <span className={`font-bold text-xs ${opt.price_add > 0 ? 'text-orange-600' : opt.price_add < 0 ? 'text-green-600' : 'text-gray-400'}`}>{priceDelta(opt.price_add)}</span>
                      <button onClick={() => toggleOptionStock(opt)} className={`text-[10px] font-black px-2 py-1 rounded-full ${opt.is_sold_out ? 'bg-red-500 text-white' : 'bg-green-100 text-green-700'}`}>{opt.is_sold_out ? 'HABIS' : 'Ada'}</button>
                      <button onClick={() => deleteOption(opt.id)} className="text-red-400 hover:text-red-600 font-black ml-1">×</button>
                    </div>
                  ))}
                  {opts.length === 0 && <p className="text-xs text-gray-400 italic">Belum ada opsi.</p>}
                </div>
                <div className="flex gap-2 flex-wrap items-end bg-gray-50 p-4 rounded-2xl">
                  <div className="flex-1 min-w-[150px]">
                    <p className="text-[10px] font-bold text-gray-500 mb-1 uppercase">Nama Opsi</p>
                    <input placeholder="misal: Manis, Tawar..." value={newOptName} onChange={e => setNewOptName(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && addOption(g.id)}
                      className="w-full border-2 border-gray-200 rounded-xl p-2.5 text-sm font-bold outline-none focus:border-orange-400" />
                  </div>
                  <div className="w-28">
                    <p className="text-[10px] font-bold text-gray-500 mb-1 uppercase">+Harga (Rp)</p>
                    <input type="number" placeholder="0" value={newOptPrice} onChange={e => setNewOptPrice(e.target.value)} className="w-full border-2 border-gray-200 rounded-xl p-2.5 text-sm font-bold outline-none focus:border-orange-400" />
                  </div>
                  <button onClick={() => addOption(g.id)} className="bg-orange-600 text-white font-black px-5 py-2.5 rounded-xl text-sm hover:bg-orange-700">+ Tambah Opsi</button>
                </div>
                {linkedMenuCount > 0 && (
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <p className="text-xs font-black text-gray-500 uppercase tracking-wider mb-2">Menu yang pakai varian ini:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {menuVariantGroups.filter(mvg => mvg.group_id === g.id).map(mvg => {
                        const menu = menuList.find(m => m.id === mvg.menu_id);
                        return menu ? <span key={mvg.id} className="text-xs bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full font-semibold border border-blue-100">{menu.name}</span> : null;
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
