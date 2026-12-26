'use client';
import React, { useEffect, useState } from 'react';
import { supabase } from '../../supabase';
import type { MenuData } from '../../hooks/useMenuData';
import type { ConfirmFn } from '../../hooks/useConfirm';
import type { ToastFn } from '../../hooks/useToast';
import type { MenuItem, VariantGroup } from '../../types';
import { byMenuOrder, moveItem, orderedCategories } from '../../lib/order';
import MenuDetailSheet from './MenuDetailSheet';

const DEFAULT_CATEGORIES = ['Nasi', 'Ala Carte', 'Snack', 'Minuman', 'Tambahan', 'Rokok', 'Sembako'];
const INPUT = 'w-full bg-[#FBF8F5] border border-[#E6DFD8] focus:border-[#E3B3AD] rounded-xl px-3.5 h-11 text-sm text-[#3B3633] outline-none placeholder:text-[#B5ACA4]';
const BTN = 'bg-[#F0C9C4] text-[#4A2020] font-medium rounded-xl px-4 h-11 text-sm active:scale-95 disabled:opacity-50';
const GHOST = 'bg-[#F6F1EC] text-[#5C5450] font-medium rounded-xl px-4 h-11 text-sm active:scale-95 disabled:opacity-40';

const Grip = () => <svg width="14" height="18" viewBox="0 0 14 18" fill="#B5ACA4" aria-hidden="true" className="shrink-0 cursor-grab"><circle cx="4" cy="4" r="1.6" /><circle cx="10" cy="4" r="1.6" /><circle cx="4" cy="9" r="1.6" /><circle cx="10" cy="9" r="1.6" /><circle cx="4" cy="14" r="1.6" /><circle cx="10" cy="14" r="1.6" /></svg>;
const Arrow = ({ up, onClick, disabled, label }: { up: boolean; onClick: () => void; disabled?: boolean; label: string }) => (
  <button type="button" aria-label={label} onClick={onClick} disabled={disabled} className="w-8 h-8 shrink-0 rounded-[10px] bg-[#F6F1EC] flex items-center justify-center active:scale-95 disabled:opacity-30">
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#766E68" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={up ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} /></svg>
  </button>
);

export default function MenuManager({ data, toast, confirm }: { data: MenuData; toast: ToastFn; confirm: ConfirmFn }) {
  const { menuList, setMenuList, variantGroups, variantOptions, menuVariantGroups, setMenuVariantGroups } = data;

  const [customCategories, setCustomCategories] = useState<string[]>([]);
  useEffect(() => {
    try { setCustomCategories(JSON.parse(localStorage.getItem('customCategories') || '[]')); } catch { /* abaikan */ }
    if (typeof window !== 'undefined' && window.innerWidth >= 1024) setShowOrder(true);
  }, []);
  const catOrder = orderedCategories(menuList);
  const allCategories = Array.from(new Set([...catOrder, ...customCategories, ...DEFAULT_CATEGORIES]));

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [showNewMenu, setShowNewMenu] = useState(false);
  const [showNewCat, setShowNewCat] = useState(false);
  const [showOrder, setShowOrder] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newCategory, setNewCategory] = useState('Nasi');
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [detailFor, setDetailFor] = useState<MenuItem | null>(null);
  const [dragCat, setDragCat] = useState<number | null>(null);
  const [dragMenu, setDragMenu] = useState<number | null>(null);
  const [renamingCat, setRenamingCat] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  /** Ganti nama kategori: semua menu di kategori itu ikut pindah ke nama baru. */
  const renameCategory = async (oldName: string) => {
    const next = renameValue.trim();
    if (!next) return toast('Isi nama kategori!');
    if (next === oldName) { setRenamingCat(null); return; }
    if (allCategories.some(c => c.toLowerCase() === next.toLowerCase() && c !== oldName)) return toast('Nama itu sudah dipakai kategori lain!');
    const ids = menuList.filter(m => m.category === oldName).map(m => m.id);
    if (ids.length) {
      const { error } = await supabase.from('menus').update({ category: next }).in('id', ids);
      if (error) return toast('Gagal ganti nama. Cek koneksi.');
      setMenuList(prev => prev.map(m => m.category === oldName ? { ...m, category: next } : m));
    }
    const updated = customCategories.map(c => c === oldName ? next : c);
    setCustomCategories(updated);
    try { localStorage.setItem('customCategories', JSON.stringify(updated)); } catch { /* abaikan */ }
    if (categoryFilter === oldName) setCategoryFilter(next);
    if (newCategory === oldName) setNewCategory(next);
    setRenamingCat(null);
    toast(`Kategori diganti jadi "${next}" ✅`);
  };

  const addCategory = () => {
    const trimmed = newCategoryInput.trim();
    if (!trimmed) return toast('Isi nama kategori!');
    if (allCategories.includes(trimmed)) return toast('Kategori sudah ada!');
    const updated = [...customCategories, trimmed];
    setCustomCategories(updated);
    localStorage.setItem('customCategories', JSON.stringify(updated));
    setNewCategoryInput(''); setShowNewCat(false);
    toast(`Kategori "${trimmed}" ditambah! ✅`);
  };

  const addMenu = async () => {
    if (!newName.trim() || !newPrice) return toast('Isi data lengkap!');
    const { data: rows, error } = await supabase.from('menus').insert([{ name: newName.trim(), price: parseInt(newPrice) || 0, category: newCategory }]).select();
    if (!error && rows) { setMenuList([...menuList, rows[0]]); setNewName(''); setNewPrice(''); setShowNewMenu(false); toast('Menu ditambah! 💾'); }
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

  /** Urutan kategori: simpan nomor urut ke semua menu di kategori itu. */
  const reorderCategories = async (from: number, to: number) => {
    const next = moveItem(catOrder, from, to);
    if (next === catOrder) return;
    const rank = new Map(next.map((c, i) => [c, i + 1]));
    const prev = menuList;
    setMenuList(menuList.map(m => ({ ...m, category_order: rank.get(m.category) ?? 0 })));
    const changed = next.filter(c => prev.some(m => m.category === c && (m.category_order ?? 0) !== rank.get(c)));
    const res = await Promise.all(changed.map(c => supabase.from('menus').update({ category_order: rank.get(c) }).eq('category', c)));
    if (res.some(r => r.error)) { setMenuList(prev); toast('Gagal menyimpan urutan. Sudah jalankan SQL urutan?'); }
  };

  /** Urutan menu di dalam satu kategori. */
  const catMenus = categoryFilter === 'All' ? [] : menuList.filter(m => m.category === categoryFilter).sort(byMenuOrder);
  const canReorderMenus = categoryFilter !== 'All' && !search.trim();
  const reorderMenus = async (from: number, to: number) => {
    const next = moveItem(catMenus, from, to);
    if (next === catMenus) return;
    const rank = new Map(next.map((m, i) => [m.id, i + 1]));
    const prev = menuList;
    setMenuList(menuList.map(m => rank.has(m.id) ? { ...m, sort_order: rank.get(m.id)! } : m));
    const changed = next.filter(m => (m.sort_order ?? 0) !== rank.get(m.id));
    const res = await Promise.all(changed.map(m => supabase.from('menus').update({ sort_order: rank.get(m.id) }).eq('id', m.id)));
    if (res.some(r => r.error)) { setMenuList(prev); toast('Gagal menyimpan urutan. Sudah jalankan SQL urutan?'); }
  };

  const exportCsv = () => {
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const list = [...menuList].sort((a, b) => catOrder.indexOf(a.category) - catOrder.indexOf(b.category) || byMenuOrder(a, b));
    const lines = [['kategori', 'nama', 'harga', 'deskripsi', 'tampil_di_menu_publik', 'url_foto'].map(esc).join(',')];
    for (const m of list) lines.push([m.category, m.name, m.price, m.description ?? '', m.is_visible === false ? 'tidak' : 'ya', m.image_url ?? ''].map(esc).join(','));
    const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'daftar-menu.csv';
    a.click();
    URL.revokeObjectURL(a.href);
    toast(`Daftar ${list.length} menu diunduh ✅`);
  };

  const exportVariantCsv = () => {
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [['menu', 'kategori', 'grup_varian', 'wajib', 'boleh_pilih_banyak', 'pilihan', 'tambahan_harga', 'habis'].map(esc).join(',')];
    const list = [...menuList].sort((a, b) => catOrder.indexOf(a.category) - catOrder.indexOf(b.category) || byMenuOrder(a, b));
    for (const m of list) {
      for (const link of menuVariantGroups.filter(l => l.menu_id === m.id)) {
        const g = variantGroups.find(x => x.id === link.group_id);
        if (!g) continue;
        for (const o of variantOptions.filter(x => x.group_id === g.id)) {
          lines.push([m.name, m.category, g.name, g.is_required ? 'ya' : 'tidak', g.is_multi ? 'ya' : 'tidak', o.option_name, o.price_add, o.is_sold_out ? 'ya' : 'tidak'].map(esc).join(','));
        }
      }
    }
    const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'varian-menu.csv';
    a.click();
    URL.revokeObjectURL(a.href);
    toast(`Varian ${lines.length - 1} baris diunduh ✅`);
  };

  const catHidden = catMenus.filter(m => m.is_visible === false).length;
  const catOptions = allCategories.map(c => <option key={c}>{c}</option>);
  const rows = (categoryFilter === 'All'
    ? [...menuList].sort((a, b) => catOrder.indexOf(a.category) - catOrder.indexOf(b.category) || byMenuOrder(a, b))
    : catMenus
  ).filter(m => m.name.toLowerCase().includes(search.toLowerCase()));
  const catCounts = new Map<string, number>();
  menuList.forEach(m => catCounts.set(m.category, (catCounts.get(m.category) ?? 0) + 1));

  const pencil = <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#766E68" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4z" /></svg>;
  const trash = <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#94474A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" /></svg>;
  const icon = 'w-9 h-9 shrink-0 rounded-xl flex items-center justify-center active:scale-95';

  return (
    <div className="space-y-4 text-[#3B3633]">
      {detailFor && (
        <MenuDetailSheet menu={detailFor} toast={toast} onClose={() => setDetailFor(null)}
          onSaved={m => setMenuList(prev => prev.map(x => x.id === m.id ? m : x))} />
      )}

      <div className="flex flex-wrap items-center justify-end gap-2">
        <button onClick={exportCsv} className={GHOST}>⬇ Daftar menu (CSV)</button>
        <button onClick={exportVariantCsv} className={GHOST}>⬇ Varian (CSV)</button>
        <button onClick={() => setShowOrder(v => !v)} className={GHOST}>↕ Urutan kategori</button>
        <button onClick={() => { setShowNewCat(v => !v); setShowNewMenu(false); }} className={GHOST}>+ Kategori</button>
        <button onClick={() => { setShowNewMenu(v => !v); setShowNewCat(false); }} className={BTN}>+ Menu baru</button>
      </div>

      {showNewMenu && (
        <div className="bg-white rounded-3xl border border-[#E6DFD8] p-5">
          <div className="grid grid-cols-1 md:grid-cols-[180px_1fr_160px_auto] gap-3">
            <select value={newCategory} onChange={e => setNewCategory(e.target.value)} className={INPUT}>{catOptions}</select>
            <input placeholder="Nama menu" value={newName} onChange={e => setNewName(e.target.value)} className={INPUT} />
            <input placeholder="Harga" type="number" value={newPrice} onChange={e => setNewPrice(e.target.value)} className={INPUT} />
            <button onClick={addMenu} className={BTN}>Simpan</button>
          </div>
        </div>
      )}
      {showNewCat && (
        <div className="bg-white rounded-3xl border border-[#E6DFD8] p-5 flex gap-3">
          <input placeholder="Nama kategori baru (misal: Jus, Paket)" value={newCategoryInput} onChange={e => setNewCategoryInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && addCategory()} className={INPUT} />
          <button onClick={addCategory} className={`${BTN} shrink-0`}>Tambah</button>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-5 items-start">
        {showOrder && (
          <div className="w-full lg:w-80 shrink-0 bg-white rounded-3xl border border-[#F0EAE3] p-4 space-y-2">
            <p className="font-semibold">Urutan kategori</p>
            <p className="text-xs text-[#766E68] pb-1">Seret atau tekan panah. Dipakai di kasir dan menu publik.</p>
            {catOrder.map((c, i) => (
              <div key={c} draggable onDragStart={() => setDragCat(i)} onDragOver={e => e.preventDefault()}
                onDrop={() => { if (dragCat !== null) reorderCategories(dragCat, i); setDragCat(null); }} onDragEnd={() => setDragCat(null)}
                className={`flex items-center gap-3 px-3 py-2 rounded-2xl border bg-white ${dragCat === i ? 'border-[#F0C9C4] shadow-md' : 'border-[#F0EAE3]'}`}>
                <Grip />
                {renamingCat === c ? (
                  <form className="flex-1 flex items-center gap-1 min-w-0" onSubmit={e => { e.preventDefault(); renameCategory(c); }}>
                    <input autoFocus value={renameValue} onChange={e => setRenameValue(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') setRenamingCat(null); }}
                      className="flex-1 min-w-0 px-2 py-1 text-sm rounded-xl border border-[#F0C9C4] bg-[#FBF8F5] outline-none" />
                    <button type="submit" className="px-2 py-1 text-xs rounded-xl bg-[#F0C9C4] text-[#4A2020]">Simpan</button>
                    <button type="button" onClick={() => setRenamingCat(null)} className="px-2 py-1 text-xs rounded-xl text-[#766E68]">Batal</button>
                  </form>
                ) : (
                  <>
                    <span className="flex-1 text-sm font-medium truncate">{c}</span>
                    <span className="text-xs text-[#766E68]">{catCounts.get(c)} menu</span>
                    <button type="button" aria-label={`Ganti nama ${c}`} title="Ganti nama" onClick={() => { setRenamingCat(c); setRenameValue(c); }}
                      className="w-7 h-7 rounded-xl bg-[#F6EFEA] text-[#766E68] flex items-center justify-center">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                    </button>
                  </>
                )}
                <Arrow up label={`Naikkan ${c}`} disabled={i === 0} onClick={() => reorderCategories(i, i - 1)} />
                <Arrow up={false} label={`Turunkan ${c}`} disabled={i === catOrder.length - 1} onClick={() => reorderCategories(i, i + 1)} />
              </div>
            ))}
          </div>
        )}

        <div className="flex-1 min-w-0 w-full bg-white rounded-3xl border border-[#F0EAE3] overflow-hidden">
          <div className="p-4 flex flex-col md:flex-row gap-3 md:items-center">
            <h3 className="font-semibold text-base shrink-0 md:mr-auto">Daftar menu</h3>
            <div className="flex gap-2 w-full md:w-auto">
              <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} className={`${INPUT} md:!w-40`}>
                <option value="All">Semua</option>{catOptions}
              </select>
              <input placeholder="Cari..." value={search} onChange={e => setSearch(e.target.value)} className={`${INPUT} md:!w-44`} />
            </div>
          </div>
          {categoryFilter !== 'All' && catMenus.length > 0 && (
            <div className="px-4 pb-3 flex flex-wrap items-center gap-2">
              <p className="text-xs text-[#766E68] mr-auto">
                Menu publik: {catMenus.length - catHidden} tampil{catHidden > 0 ? `, ${catHidden} tersembunyi` : ''}{canReorderMenus ? ' · seret ⋮⋮ atau pakai panah untuk urutan' : ''}
              </p>
              <button onClick={() => setCategoryPublic(categoryFilter, false)} disabled={catHidden === catMenus.length} className="text-xs font-medium bg-[#F6F1EC] text-[#5C5450] px-3 py-2 rounded-xl disabled:opacity-40">🙈 Sembunyikan semua</button>
              <button onClick={() => setCategoryPublic(categoryFilter, true)} disabled={catHidden === 0} className="text-xs font-medium bg-[#F6F1EC] text-[#5C5450] px-3 py-2 rounded-xl disabled:opacity-40">👁️ Tampilkan semua</button>
            </div>
          )}
          <div>
            {rows.length === 0 && <p className="text-center text-sm text-[#9A918A] py-10 border-t border-[#F0EAE3]">Tidak ada menu.</p>}
            {rows.map((m, idx) => {
              const linked = menuVariantGroups.filter(mvg => mvg.menu_id === m.id).map(mvg => variantGroups.find(g => g.id === mvg.group_id)).filter(Boolean) as VariantGroup[];
              const isExpanded = expandedId === m.id;
              const isEditing = editingId === m.id;
              return (
                <div key={m.id} className="border-t border-[#F0EAE3]"
                  draggable={canReorderMenus} onDragStart={() => canReorderMenus && setDragMenu(idx)} onDragOver={e => canReorderMenus && e.preventDefault()}
                  onDrop={() => { if (canReorderMenus && dragMenu !== null) reorderMenus(dragMenu, idx); setDragMenu(null); }} onDragEnd={() => setDragMenu(null)}>
                  <div className={`flex items-center gap-3 px-4 py-2.5 ${dragMenu === idx ? 'bg-[#FFFDFC]' : ''}`}>
                    {canReorderMenus && <Grip />}
                    <button onClick={() => setDetailFor(m)} title="Foto, deskripsi & tampilan menu publik" className="relative w-11 h-11 shrink-0 rounded-xl bg-[#F3E3D6] overflow-hidden flex items-center justify-center text-base">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {m.image_url ? <img src={m.image_url} alt="" className="w-full h-full object-cover" /> : '📷'}
                      {m.is_visible === false && <span className="absolute inset-0 bg-white/70 flex items-center justify-center text-sm">🙈</span>}
                    </button>
                    <div className="flex-1 min-w-0">
                      {isEditing ? (
                        <div className="flex flex-wrap gap-2">
                          <input className={`${INPUT} flex-1 min-w-[140px]`} value={editName} onChange={e => setEditName(e.target.value)} />
                          <input type="number" className={`${INPUT} !w-28`} value={editPrice} onChange={e => setEditPrice(e.target.value)} autoFocus />
                          <select value={editCategory} onChange={e => setEditCategory(e.target.value)} className={`${INPUT} !w-36`}>{catOptions}</select>
                          <button onClick={() => updateMenu(m.id)} className={BTN}>OK</button>
                          <button onClick={() => setEditingId(null)} className="text-sm text-[#766E68] px-2 h-11">Batal</button>
                        </div>
                      ) : (
                        <>
                          <p className="text-sm font-semibold truncate">{m.name}</p>
                          <p className="text-xs text-[#766E68]">{categoryFilter === 'All' ? `${m.category} · ` : ''}Rp {m.price.toLocaleString('id-ID')}</p>
                        </>
                      )}
                    </div>
                    {!isEditing && (
                      <>
                        <button onClick={() => setExpandedId(isExpanded ? null : m.id)} className={`hidden md:block max-w-[200px] truncate text-xs font-medium px-3 py-1.5 rounded-full ${linked.length ? 'bg-[#E0EAF5] text-[#33567D]' : 'bg-[#F6F1EC] text-[#9A918A]'}`}>
                          {linked.length ? linked.map(g => g.name).join(', ') : 'Tanpa varian'}
                        </button>
                        <button onClick={() => toggleSoldOut(m)} role="switch" aria-checked={!m.is_sold_out} aria-label={m.is_sold_out ? 'Habis, tekan agar ada' : 'Ada, tekan agar habis'}
                          className={`relative shrink-0 w-[42px] h-6 rounded-full transition ${m.is_sold_out ? 'bg-[#E6DFD8]' : 'bg-[#F0C9C4]'}`}>
                          <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${m.is_sold_out ? 'left-0.5' : 'left-[20px]'}`} />
                        </button>
                        <button aria-label="Ubah nama, harga, kategori" onClick={() => { setEditingId(m.id); setEditPrice(m.price.toString()); setEditName(m.name); setEditCategory(m.category); }} className={`${icon} bg-[#F6F1EC]`}>{pencil}</button>
                        {canReorderMenus && (
                          <>
                            <Arrow up label={`Naikkan ${m.name}`} disabled={idx === 0} onClick={() => reorderMenus(idx, idx - 1)} />
                            <Arrow up={false} label={`Turunkan ${m.name}`} disabled={idx === rows.length - 1} onClick={() => reorderMenus(idx, idx + 1)} />
                          </>
                        )}
                        <button aria-label="Hapus menu" onClick={() => deleteMenu(m.id)} className={`${icon} bg-[#F8ECEA]`}>{trash}</button>
                      </>
                    )}
                  </div>
                  {!isEditing && (
                    <button onClick={() => setExpandedId(isExpanded ? null : m.id)} className="md:hidden px-4 pb-2 -mt-1 text-xs text-[#33567D] text-left">
                      Varian: {linked.length ? linked.map(g => g.name).join(', ') : 'tanpa varian'} · ubah
                    </button>
                  )}
                  {isExpanded && (
                    <div className="px-4 pb-4 pt-1 bg-[#FBF8F5]">
                      <p className="text-xs text-[#766E68] mb-2">Hubungkan varian ke <span className="font-semibold text-[#3B3633]">{m.name}</span></p>
                      <div className="flex flex-wrap gap-2">
                        {variantGroups.length === 0 && <p className="text-xs text-[#9A918A]">Belum ada grup varian.</p>}
                        {variantGroups.map(g => {
                          const isLinked = menuVariantGroups.some(mvg => mvg.menu_id === m.id && mvg.group_id === g.id);
                          const opts = variantOptions.filter(o => o.group_id === g.id);
                          return (
                            <button key={g.id} onClick={() => toggleLink(m.id, g.id)} className={`flex items-center gap-2 px-3 py-2 rounded-[14px] border text-xs ${isLinked ? 'bg-[#F8E3E0] border-[#E9B8B3] text-[#4A2020] font-medium' : 'bg-white border-[#EEE7E0] text-[#5C5450]'}`}>
                              <span className={`w-4 h-4 rounded-[5px] flex items-center justify-center ${isLinked ? 'bg-[#94474A]' : 'border-[1.5px] border-[#CFC5BC]'}`}>
                                {isLinked && <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5L20 7" /></svg>}
                              </span>
                              {g.name}
                              {g.is_required && <span className="text-[10px] text-[#94474A]">wajib</span>}
                              <span className="text-[10px] text-[#9A918A]">{opts.length} opsi</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
