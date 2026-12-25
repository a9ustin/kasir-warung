'use client';
import React, { useEffect, useState } from 'react';
import { supabase } from '../../supabase';
import type { MenuData } from '../../hooks/useMenuData';
import type { ConfirmFn } from '../../hooks/useConfirm';
import type { ToastFn } from '../../hooks/useToast';
import type { MenuItem, VariantGroup } from '../../types';
import ModernInput from '../ModernInput';
import MenuDetailSheet from './MenuDetailSheet';

type SortKey = 'id' | 'name' | 'price' | 'category';
const DEFAULT_CATEGORIES = ['Nasi', 'Ala Carte', 'Snack', 'Minuman', 'Tambahan', 'Rokok', 'Sembako'];

export default function MenuManager({ data, toast, confirm }: { data: MenuData; toast: ToastFn; confirm: ConfirmFn }) {
  const { menuList, setMenuList, variantGroups, variantOptions, menuVariantGroups, setMenuVariantGroups } = data;

  // Kategori kustom disimpan di localStorage
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  useEffect(() => {
    try { setCustomCategories(JSON.parse(localStorage.getItem('customCategories') || '[]')); } catch { /* abaikan */ }
  }, []);
  const allCategories = Array.from(new Set([...menuList.map(m => m.category), ...customCategories, ...DEFAULT_CATEGORIES]));

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sort, setSort] = useState<{ key: SortKey; direction: 'asc' | 'desc' }>({ key: 'category', direction: 'asc' });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newCategory, setNewCategory] = useState('Nasi');
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [detailFor, setDetailFor] = useState<MenuItem | null>(null);

  const addCategory = () => {
    const trimmed = newCategoryInput.trim();
    if (!trimmed) return toast('Isi nama kategori!');
    if (allCategories.includes(trimmed)) return toast('Kategori sudah ada!');
    const updated = [...customCategories, trimmed];
    setCustomCategories(updated);
    localStorage.setItem('customCategories', JSON.stringify(updated));
    setNewCategoryInput('');
    toast(`Kategori "${trimmed}" ditambah! ✅`);
  };

  const addMenu = async () => {
    if (!newName || !newPrice) return toast('Isi data lengkap!');
    const { data: rows, error } = await supabase.from('menus').insert([{ name: newName, price: parseInt(newPrice) || 0, category: newCategory }]).select();
    if (!error && rows) { setMenuList([...menuList, rows[0]]); setNewName(''); setNewPrice(''); toast('Menu ditambah! 💾'); }
  };

  const updateMenu = async (id: string) => {
    if (!editName || !editPrice) return toast('Nama/harga kosong!');
    setMenuList(prev => prev.map(m => m.id === id ? { ...m, name: editName, price: parseInt(editPrice) || 0, category: editCategory } : m));
    setEditingId(null);
    toast('Diupdate! ✅');
    await supabase.from('menus').update({ name: editName, price: parseInt(editPrice) || 0, category: editCategory }).eq('id', id);
  };

  const toggleSoldOut = async (m: MenuItem) => {
    const next = !m.is_sold_out;
    setMenuList(prev => prev.map(x => x.id === m.id ? { ...x, is_sold_out: next } : x));
    const { error } = await supabase.from('menus').update({ is_sold_out: next }).eq('id', m.id);
    if (error) {
      console.error(error);
      setMenuList(prev => prev.map(x => x.id === m.id ? { ...x, is_sold_out: !next } : x));
      toast('Gagal. Sudah jalankan SQL terbaru?');
    } else toast(next ? `${m.name}: HABIS 🚫` : `${m.name}: tersedia lagi ✅`);
  };

  const deleteMenu = (id: string) => confirm('Hapus menu ini?', async () => {
    await supabase.from('menus').delete().eq('id', id);
    setMenuList(menuList.filter(m => m.id !== id)); toast('Dihapus! 🗑️');
  });

  const toggleLink = async (menuId: string, groupId: string) => {
    const existing = menuVariantGroups.find(mvg => mvg.menu_id === menuId && mvg.group_id === groupId);
    if (existing) {
      await supabase.from('menu_variant_groups').delete().eq('id', existing.id);
      setMenuVariantGroups(menuVariantGroups.filter(mvg => mvg.id !== existing.id));
    } else {
      const { data: rows, error } = await supabase.from('menu_variant_groups').insert([{ menu_id: menuId, group_id: groupId }]).select();
      if (!error && rows) setMenuVariantGroups([...menuVariantGroups, rows[0]]);
    }
  };

  /** Sembunyikan / tampilkan SEMUA menu dalam satu kategori di menu publik (kasir tetap melihatnya). */
  const setCategoryPublic = (category: string, show: boolean) => {
    const ids = menuList.filter(m => m.category === category && (m.is_visible !== false) !== show).map(m => m.id);
    if (!ids.length) return toast(show ? 'Semua sudah tampil.' : 'Semua sudah tersembunyi.');
    confirm(show ? `Tampilkan ${ids.length} menu kategori "${category}" di menu publik?` : `Sembunyikan ${ids.length} menu kategori "${category}" dari menu publik? Kasir tetap bisa memakainya.`, async () => {
      const { error } = await supabase.from('menus').update({ is_visible: show }).in('id', ids);
      if (error) return toast('Gagal. Cek koneksi / sudah jalankan SQL menu digital?');
      setMenuList(prev => prev.map(m => ids.includes(m.id) ? { ...m, is_visible: show } : m));
      toast(show ? `Kategori ${category} tampil di menu publik ✅` : `Kategori ${category} disembunyikan dari menu publik ✅`);
    });
  };
  const catMenus = categoryFilter === 'All' ? [] : menuList.filter(m => m.category === categoryFilter);
  const catHidden = catMenus.filter(m => m.is_visible === false).length;
  const catOptions = allCategories.map(c => <option key={c}>{c}</option>);
  const rows = menuList
    .filter(m => (categoryFilter === 'All' || m.category === categoryFilter) && m.name.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (a[sort.key] < b[sort.key]) return sort.direction === 'asc' ? -1 : 1;
      if (a[sort.key] > b[sort.key]) return sort.direction === 'asc' ? 1 : -1;
      return 0;
    });
  const toggleSort = (key: SortKey) => setSort(p => ({ key, direction: p.key === key && p.direction === 'asc' ? 'desc' : 'asc' }));

  return (
    <div className="space-y-5">
      {detailFor && (
        <MenuDetailSheet menu={detailFor} toast={toast} onClose={() => setDetailFor(null)}
          onSaved={m => setMenuList(prev => prev.map(x => x.id === m.id ? m : x))} />
      )}
      <div className="bg-white p-5 rounded-3xl border shadow-sm">
        <h3 className="font-black text-lg mb-4">Tambah Menu Baru</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <select value={newCategory} onChange={e => setNewCategory(e.target.value)} className="bg-gray-50 border-2 border-gray-200 rounded-2xl p-3 font-bold outline-none focus:border-orange-600 text-sm">{catOptions}</select>
          <ModernInput placeholder="Nama Menu" value={newName} onChange={e => setNewName(e.target.value)} className="text-sm" />
          <ModernInput placeholder="Harga" type="number" value={newPrice} onChange={e => setNewPrice(e.target.value)} className="text-sm" />
          <button onClick={addMenu} className="bg-orange-600 text-white font-black rounded-2xl py-3 text-sm shadow-md hover:bg-orange-700 active:scale-95">Simpan 💾</button>
        </div>
      </div>

      <div className="bg-white p-5 rounded-3xl border shadow-sm">
        <h3 className="font-black text-base mb-3">➕ Tambah Kategori Baru</h3>
        <div className="flex gap-3">
          <ModernInput placeholder="Nama kategori baru (misal: Mie, Jus, Paket)" value={newCategoryInput} onChange={e => setNewCategoryInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addCategory()} className="text-sm" />
          <button onClick={addCategory} className="bg-orange-600 text-white font-black rounded-2xl px-5 py-3 text-sm shadow-md hover:bg-orange-700 shrink-0">Tambah</button>
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          {allCategories.map(c => <span key={c} className="text-xs bg-gray-100 text-gray-600 px-3 py-1.5 rounded-full font-bold">{c}</span>)}
        </div>
      </div>

      <div className="bg-white rounded-3xl border shadow-sm overflow-hidden">
        <div className="p-5 border-b flex flex-col md:flex-row gap-3 items-start md:items-center">
          <h3 className="font-black text-lg shrink-0">Daftar Menu</h3>
          <div className="flex gap-2 md:ml-auto w-full md:w-auto">
            <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} className="bg-gray-50 border-2 border-gray-200 rounded-xl p-2 font-bold outline-none text-sm">
              <option value="All">Semua</option>{catOptions}
            </select>
            <ModernInput placeholder="Cari..." value={search} onChange={e => setSearch(e.target.value)} className="text-sm" />
          </div>
        </div>
        {categoryFilter !== 'All' && catMenus.length > 0 && (
          <div className="px-5 py-3 border-b bg-gray-50 flex flex-wrap items-center gap-2">
            <p className="text-xs font-bold text-gray-500 mr-auto">
              Menu publik: {catMenus.length - catHidden} tampil{catHidden > 0 ? `, ${catHidden} tersembunyi` : ''} dari {catMenus.length} menu {categoryFilter}
            </p>
            <button onClick={() => setCategoryPublic(categoryFilter, false)} disabled={catHidden === catMenus.length}
              className="text-xs font-black bg-white border-2 border-gray-200 text-gray-700 px-3 py-2 rounded-xl disabled:opacity-40">🙈 Sembunyikan semua {categoryFilter}</button>
            <button onClick={() => setCategoryPublic(categoryFilter, true)} disabled={catHidden === 0}
              className="text-xs font-black bg-white border-2 border-gray-200 text-gray-700 px-3 py-2 rounded-xl disabled:opacity-40">👁️ Tampilkan semua</button>
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-left whitespace-nowrap">
            <thead className="bg-gray-50"><tr className="text-xs font-black text-gray-400 uppercase border-b">
              <th className="p-4">Foto</th>
              <th className="p-4 cursor-pointer" onClick={() => toggleSort('category')}>Kategori</th>
              <th className="p-4 cursor-pointer" onClick={() => toggleSort('name')}>Nama</th>
              <th className="p-4">Harga</th>
              <th className="p-4 text-center">Varian Aktif</th>
              <th className="p-4 text-center">Stok</th>
              <th className="p-4 text-center">Aksi</th>
            </tr></thead>
            <tbody>
              {rows.map(m => {
                const linkedGroups = menuVariantGroups.filter(mvg => mvg.menu_id === m.id).map(mvg => variantGroups.find(g => g.id === mvg.group_id)).filter(Boolean) as VariantGroup[];
                const isExpanded = expandedId === m.id;
                const isEditing = editingId === m.id;
                return (
                  <React.Fragment key={m.id}>
                    <tr className="border-b hover:bg-gray-50 transition-colors">
                      <td className="p-4">
                        <button onClick={() => setDetailFor(m)} title="Foto, deskripsi & tampilan menu publik" className="relative w-11 h-11 rounded-xl bg-gray-100 border border-gray-200 overflow-hidden flex items-center justify-center text-lg hover:border-orange-400">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          {m.image_url ? <img src={m.image_url} alt="" className="w-full h-full object-cover" /> : '📷'}
                          {m.is_visible === false && <span className="absolute inset-0 bg-white/70 flex items-center justify-center text-sm">🙈</span>}
                        </button>
                      </td>
                      <td className="p-4">
                        {isEditing
                          ? <select value={editCategory} onChange={e => setEditCategory(e.target.value)} className="border-2 border-orange-300 rounded-lg p-1 outline-none font-bold text-sm">{catOptions}</select>
                          : <span className="text-[10px] font-black bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full uppercase">{m.category}</span>}
                      </td>
                      <td className="p-4 font-black text-sm">
                        {isEditing
                          ? <input className="border-2 border-orange-300 rounded-lg p-1 w-full outline-none font-bold" value={editName} onChange={e => setEditName(e.target.value)} />
                          : m.name}
                      </td>
                      <td className="p-4 font-bold text-sm text-gray-600">
                        {isEditing
                          ? <div className="flex gap-2">
                              <input type="number" className="border-2 border-orange-300 rounded-lg p-1 w-24 outline-none font-bold" value={editPrice} onChange={e => setEditPrice(e.target.value)} autoFocus />
                              <button onClick={() => updateMenu(m.id)} className="bg-green-500 text-white px-2 py-1 rounded-lg text-xs font-black">OK</button>
                              <button onClick={() => setEditingId(null)} className="bg-gray-400 text-white px-2 py-1 rounded-lg text-xs">✕</button>
                            </div>
                          : <div className="flex items-center gap-2">
                              <span>Rp {m.price.toLocaleString('id-ID')}</span>
                              <button onClick={() => { setEditingId(m.id); setEditPrice(m.price.toString()); setEditName(m.name); setEditCategory(m.category); }} className="text-blue-500 text-xs font-black hover:underline">✏️</button>
                            </div>}
                      </td>
                      <td className="p-4 text-center">
                        <button onClick={() => setExpandedId(isExpanded ? null : m.id)} className={`text-xs font-black px-3 py-1.5 rounded-lg transition-colors ${linkedGroups.length > 0 ? 'bg-blue-100 text-blue-700 hover:bg-blue-200' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
                          {linkedGroups.length > 0 ? linkedGroups.map(g => g.name).join(', ') : 'Tidak ada'}
                        </button>
                      </td>
                      <td className="p-4 text-center">
                        <button onClick={() => toggleSoldOut(m)} className={`text-[11px] font-black px-3 py-1.5 rounded-lg ${m.is_sold_out ? 'bg-red-500 text-white' : 'bg-green-100 text-green-700 hover:bg-green-200'}`}>
                          {m.is_sold_out ? 'HABIS' : 'Ada'}
                        </button>
                      </td>
                      <td className="p-4 text-center">
                        <button onClick={() => deleteMenu(m.id)} className="text-xs font-black px-3 py-1.5 rounded-lg bg-red-100 text-red-600 hover:bg-red-200">🗑️</button>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="bg-blue-50/40">
                        <td colSpan={7} className="px-6 py-4">
                          <p className="text-xs font-black text-blue-700 uppercase tracking-wider mb-3">Hubungkan varian ke: <span className="text-gray-700 normal-case font-bold">{m.name}</span></p>
                          <div className="flex flex-wrap gap-2">
                            {variantGroups.length === 0 && <p className="text-xs text-gray-400">Belum ada grup varian.</p>}
                            {variantGroups.map(g => {
                              const isLinked = menuVariantGroups.some(mvg => mvg.menu_id === m.id && mvg.group_id === g.id);
                              const opts = variantOptions.filter(o => o.group_id === g.id);
                              return (
                                <button key={g.id} onClick={() => toggleLink(m.id, g.id)} className={`flex items-center gap-2 px-3 py-2 rounded-xl border-2 text-xs font-bold transition-all ${isLinked ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-gray-200 text-gray-600 hover:border-blue-300'}`}>
                                  <span className={`w-4 h-4 rounded border-2 flex items-center justify-center ${isLinked ? 'bg-white border-white' : 'border-gray-400'}`}>
                                    {isLinked && <span className="text-blue-600 text-[10px] font-black">✓</span>}
                                  </span>
                                  <span>{g.name}</span>
                                  {g.is_required && <span className={`text-[9px] px-1 rounded ${isLinked ? 'bg-blue-500 text-white' : 'bg-red-100 text-red-500'}`}>wajib</span>}
                                  <span className={`text-[9px] ${isLinked ? 'text-blue-200' : 'text-gray-400'}`}>{opts.length} opsi</span>
                                </button>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
