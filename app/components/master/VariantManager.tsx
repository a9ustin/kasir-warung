'use client';
import { useState } from 'react';
import { supabase } from '../../supabase';
import type { MenuData } from '../../hooks/useMenuData';
import type { ConfirmFn } from '../../hooks/useConfirm';
import type { ToastFn } from '../../hooks/useToast';
import type { VariantGroup, VariantOption } from '../../types';
import { priceDelta } from '../../lib/format';

const INPUT = 'w-full bg-[#FBF8F5] border border-[#E6DFD8] focus:border-[#E3B3AD] rounded-xl px-3.5 h-11 text-sm text-[#3B3633] outline-none placeholder:text-[#B5ACA4]';
const BTN = 'bg-[#F0C9C4] text-[#4A2020] font-medium rounded-xl px-4 h-11 text-sm active:scale-95 disabled:opacity-50';
const GHOST = 'bg-[#F6F1EC] text-[#5C5450] font-medium rounded-xl px-4 h-11 text-sm active:scale-95';

function Chip({ children, tone }: { children: React.ReactNode; tone: 'rose' | 'gray' | 'blue' | 'green' }) {
  const c = { rose: 'bg-[#F6E6E3] text-[#6E3436]', gray: 'bg-[#EFE9E3] text-[#5C5450]', blue: 'bg-[#E0EAF5] text-[#33567D]', green: 'bg-[#E1EEE2] text-[#2E5E3E]' }[tone];
  return <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${c}`}>{children}</span>;
}

function Switch({ on, onChange, label, sub }: { on: boolean; onChange: () => void; label: string; sub: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={onChange} className="w-full flex items-center justify-between gap-4 py-3 text-left border-t border-[#F0EAE3]">
      <span><span className="block text-sm font-medium text-[#3B3633]">{label}</span><span className="block text-xs text-[#766E68] mt-0.5">{sub}</span></span>
      <span className={`relative shrink-0 w-[42px] h-6 rounded-full transition ${on ? 'bg-[#F0C9C4]' : 'bg-[#E6DFD8]'}`}>
        <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${on ? 'left-[20px]' : 'left-0.5'}`} />
      </span>
    </button>
  );
}

export default function VariantManager({ data, toast, confirm }: { data: MenuData; toast: ToastFn; confirm: ConfirmFn }) {
  const { menuList, variantGroups, setVariantGroups, variantOptions, setVariantOptions, menuVariantGroups, setMenuVariantGroups } = data;
  const [showNew, setShowNew] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupRequired, setNewGroupRequired] = useState(false);
  const [newGroupMulti, setNewGroupMulti] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState('');
  const [newOptName, setNewOptName] = useState('');
  const [newOptPrice, setNewOptPrice] = useState('');
  const [editOpt, setEditOpt] = useState<string | null>(null);
  const [optName, setOptName] = useState('');
  const [optPrice, setOptPrice] = useState('');

  const open = (g: VariantGroup | null) => {
    setOpenId(g ? g.id : null); setNameDraft(g?.name ?? ''); setEditOpt(null); setNewOptName(''); setNewOptPrice('');
  };

  const addGroup = async () => {
    const name = newGroupName.trim();
    if (!name) return toast('Isi nama grup!');
    const { data: rows, error } = await supabase.from('variant_groups').insert([{ name, is_required: newGroupRequired, ...(newGroupMulti ? { is_multi: true } : {}) }]).select();
    if (!error && rows) {
      setVariantGroups([...variantGroups, rows[0]]); setNewGroupName(''); setNewGroupRequired(false); setNewGroupMulti(false); setShowNew(false);
      open(rows[0]); toast('Grup ditambah! ✅');
    } else if (error) toast(newGroupMulti ? 'Gagal. Sudah jalankan SQL pesan sendiri terbaru?' : 'Gagal menambah grup.');
  };

  const renameGroup = async (g: VariantGroup) => {
    const name = nameDraft.trim();
    if (!name) return toast('Nama grup tidak boleh kosong');
    if (name === g.name) return toast('Nama belum berubah');
    const { error } = await supabase.from('variant_groups').update({ name }).eq('id', g.id);
    if (error) return toast('Gagal mengganti nama.');
    setVariantGroups(prev => prev.map(x => x.id === g.id ? { ...x, name } : x));
    toast('Nama diganti ✅');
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
    setOpenId(null);
    toast('Dihapus! 🗑️');
  });

  const toggleOptionStock = async (opt: VariantOption) => {
    const sold = !opt.is_sold_out;
    const { error } = await supabase.from('variant_options').update({ is_sold_out: sold }).eq('id', opt.id);
    if (error) return toast('Gagal. Sudah jalankan SQL pesan sendiri terbaru?');
    setVariantOptions(prev => prev.map(o => o.id === opt.id ? { ...o, is_sold_out: sold } : o));
    toast(sold ? `${opt.option_name} ditandai HABIS` : `${opt.option_name} ada lagi ✅`);
  };

  const startEditOpt = (o: VariantOption) => { setEditOpt(o.id); setOptName(o.option_name); setOptPrice(String(o.price_add)); };
  const saveOpt = async (o: VariantOption) => {
    const name = optName.trim();
    if (!name) return toast('Nama pilihan tidak boleh kosong');
    const price_add = parseInt(optPrice) || 0;
    const { error } = await supabase.from('variant_options').update({ option_name: name, price_add }).eq('id', o.id);
    if (error) return toast('Gagal menyimpan.');
    setVariantOptions(prev => prev.map(x => x.id === o.id ? { ...x, option_name: name, price_add } : x));
    setEditOpt(null); toast('Pilihan disimpan ✅');
  };

  const addOption = async (groupId: string) => {
    const name = newOptName.trim();
    if (!name) return toast('Isi nama opsi!');
    const { data: rows, error } = await supabase.from('variant_options').insert([{ group_id: groupId, option_name: name, price_add: parseInt(newOptPrice) || 0 }]).select();
    if (!error && rows) { setVariantOptions([...variantOptions, rows[0]]); setNewOptName(''); setNewOptPrice(''); toast('Opsi ditambah!'); }
  };

  const deleteOption = async (id: string) => {
    await supabase.from('variant_options').delete().eq('id', id);
    setVariantOptions(variantOptions.filter(o => o.id !== id)); toast('Dihapus!');
  };

  const pencil = <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#766E68" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4z" /></svg>;
  const trash = <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#94474A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" /></svg>;
  const icon = 'w-9 h-9 shrink-0 rounded-xl flex items-center justify-center active:scale-95';

  return (
    <div className="space-y-4 text-[#3B3633]">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-[#766E68]">{variantGroups.length} grup varian</p>
        <button onClick={() => setShowNew(v => !v)} className={BTN}>{showNew ? 'Tutup' : '+ Grup baru'}</button>
      </div>

      {showNew && (
        <div className="bg-white rounded-3xl border border-[#E6DFD8] p-5 space-y-1">
          <p className="text-xs text-[#766E68] mb-2">Contoh: Level Gula, Pilihan Es, Pilihan Sambal</p>
          <input value={newGroupName} onChange={e => setNewGroupName(e.target.value)} onKeyDown={e => e.key === 'Enter' && addGroup()} placeholder="Nama grup" className={INPUT} />
          <div className="pt-2">
            <Switch on={newGroupRequired} onChange={() => setNewGroupRequired(v => !v)} label="Wajib dipilih" sub="Pelanggan harus memilih sebelum memesan" />
            <Switch on={newGroupMulti} onChange={() => setNewGroupMulti(v => !v)} label="Boleh pilih lebih dari 1" sub="Mati = pilih 1 saja (tombol bulat)" />
          </div>
          <button onClick={addGroup} className={`${BTN} w-full mt-3`}>Buat grup</button>
        </div>
      )}

      {variantGroups.length === 0 && (
        <div className="bg-white p-10 rounded-3xl border border-[#F0EAE3] text-center text-[#9A918A]">
          <p className="text-4xl mb-3">🎛</p><p className="font-medium">Belum ada grup varian</p>
        </div>
      )}

      {variantGroups.map(g => {
        const opts = variantOptions.filter(o => o.group_id === g.id);
        const linked = menuVariantGroups.filter(mvg => mvg.group_id === g.id);
        const isOpen = openId === g.id;
        return (
          <div key={g.id} className={`bg-white rounded-3xl border ${isOpen ? 'border-[#E6DFD8]' : 'border-[#F0EAE3]'}`}>
            <div className="p-4 sm:p-5 flex items-center gap-3 cursor-pointer" onClick={() => open(isOpen ? null : g)}>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-semibold text-base">{g.name}</h3>
                  {g.is_required ? <Chip tone="rose">Wajib</Chip> : <Chip tone="gray">Opsional</Chip>}
                  {g.is_multi ? <Chip tone="blue">Pilih banyak</Chip> : <Chip tone="green">Pilih 1</Chip>}
                </div>
                <p className="text-xs text-[#766E68] mt-1.5 truncate">{opts.length ? opts.map(o => o.option_name).join(', ') : 'Belum ada pilihan'} · {linked.length} menu terhubung</p>
              </div>
              <button aria-label="Edit grup" onClick={e => { e.stopPropagation(); open(isOpen ? null : g); }} className={`${icon} bg-[#F6F1EC]`}>{pencil}</button>
              <button aria-label="Hapus grup" onClick={e => { e.stopPropagation(); deleteGroup(g.id); }} className={`${icon} bg-[#F8ECEA]`}>{trash}</button>
            </div>

            {isOpen && (
              <div className="border-t border-[#F0EAE3] p-4 sm:p-5 grid gap-6 md:grid-cols-[320px_1fr]">
                <div>
                  <label className="text-xs text-[#766E68]">Nama grup</label>
                  <div className="flex gap-2 mt-1.5">
                    <input value={nameDraft} onChange={e => setNameDraft(e.target.value)} onKeyDown={e => e.key === 'Enter' && renameGroup(g)} className={INPUT} />
                    <button onClick={() => renameGroup(g)} className={`${BTN} shrink-0`}>Simpan</button>
                  </div>
                  <div className="mt-4">
                    <Switch on={!!g.is_required} onChange={() => toggleRequired(g)} label="Wajib dipilih" sub="Pelanggan harus memilih sebelum memesan" />
                    <Switch on={!!g.is_multi} onChange={() => toggleMulti(g)} label="Boleh pilih lebih dari 1" sub="Mati = pilih 1 saja (tombol bulat)" />
                  </div>
                  {linked.length > 0 && (
                    <div className="border-t border-[#F0EAE3] pt-3">
                      <p className="text-xs text-[#766E68] mb-2">Dipakai di {linked.length} menu</p>
                      <div className="flex flex-wrap gap-1.5">
                        {linked.map(mvg => { const m = menuList.find(x => x.id === mvg.menu_id); return m ? <span key={mvg.id} className="text-xs bg-[#E0EAF5] text-[#33567D] px-2.5 py-1 rounded-full">{m.name}</span> : null; })}
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold">Pilihan</p>
                    <p className="text-xs text-[#766E68]">Pensil = ganti nama / harga</p>
                  </div>
                  {opts.length === 0 && <p className="text-xs text-[#9A918A] italic">Belum ada pilihan.</p>}
                  {opts.map(o => editOpt === o.id ? (
                    <div key={o.id} className="flex flex-wrap items-center gap-2 p-3 rounded-2xl border border-[#F0C9C4] bg-[#FFFDFC]">
                      <input value={optName} onChange={e => setOptName(e.target.value)} onKeyDown={e => e.key === 'Enter' && saveOpt(o)} className={`${INPUT} flex-1 min-w-[140px]`} />
                      <input type="number" value={optPrice} onChange={e => setOptPrice(e.target.value)} placeholder="+Harga" className={`${INPUT} !w-28`} />
                      <button onClick={() => saveOpt(o)} className={BTN}>Simpan</button>
                      <button onClick={() => setEditOpt(null)} className="text-sm text-[#766E68] px-2 h-11">Batal</button>
                    </div>
                  ) : (
                    <div key={o.id} className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl border border-[#F0EAE3] bg-white">
                      <span className={`flex-1 min-w-0 text-sm font-medium truncate ${o.is_sold_out ? 'line-through text-[#9A918A]' : ''}`}>{o.option_name}</span>
                      <span className="text-xs text-[#766E68] whitespace-nowrap">{priceDelta(o.price_add)}</span>
                      <button onClick={() => toggleOptionStock(o)} className={`text-xs font-medium w-14 py-1 rounded-full ${o.is_sold_out ? 'bg-[#EFE9E3] text-[#5C5450]' : 'bg-[#E1EEE2] text-[#2E5E3E]'}`}>{o.is_sold_out ? 'Habis' : 'Ada'}</button>
                      <button aria-label="Ganti nama pilihan" onClick={() => startEditOpt(o)} className={`${icon} bg-[#F6F1EC]`}>{pencil}</button>
                      <button aria-label="Hapus pilihan" onClick={() => deleteOption(o.id)} className={`${icon} bg-[#F8ECEA]`}>{trash}</button>
                    </div>
                  ))}
                  <div className="flex flex-wrap gap-2 pt-2">
                    <input placeholder="Tambah pilihan baru" value={newOptName} onChange={e => setNewOptName(e.target.value)} onKeyDown={e => e.key === 'Enter' && addOption(g.id)} className={`${INPUT} flex-1 min-w-[150px]`} />
                    <input type="number" placeholder="+Harga" value={newOptPrice} onChange={e => setNewOptPrice(e.target.value)} className={`${INPUT} !w-28`} />
                    <button onClick={() => addOption(g.id)} className={GHOST}>Tambah</button>
                  </div>
                  <div className="pt-3"><button onClick={() => deleteGroup(g.id)} className="text-sm text-[#94474A] font-medium">Hapus grup ini</button></div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
