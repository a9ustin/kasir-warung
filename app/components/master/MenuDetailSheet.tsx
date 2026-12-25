'use client';
import { useEffect, useRef, useState } from 'react';
import { supabase } from '../../supabase';
import { resizeToBlob } from '../../lib/image';
import type { ToastFn } from '../../hooks/useToast';
import type { MenuItem } from '../../types';

const BUCKET = 'menu-photos';

/** Foto, deskripsi, tampil/sembunyi, dan urutan satu menu (untuk menu publik). */
export default function MenuDetailSheet({ menu, onClose, onSaved, toast }: {
  menu: MenuItem; onClose: () => void; onSaved: (m: MenuItem) => void; toast: ToastFn;
}) {
  const [imageUrl, setImageUrl] = useState<string | null>(menu.image_url ?? null);
  const [description, setDescription] = useState(menu.description ?? '');
  const [visible, setVisible] = useState(menu.is_visible !== false);
  const [sortOrder, setSortOrder] = useState(String(menu.sort_order ?? 0));
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const busyRef = useRef(false);
  const pickRef = useRef<(f: File) => void>(() => {});
  busyRef.current = busy;

  const pathOf = (url: string | null | undefined) => {
    const m = url ? new RegExp(`/${BUCKET}/([^?]+)`).exec(url) : null;
    return m ? decodeURIComponent(m[1]) : null;
  };

  // Tempel gambar dari clipboard (Ctrl+V) saat lembar ini terbuka
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const f = Array.from(e.clipboardData?.files ?? []).find(x => x.type.startsWith('image/'));
      if (f && !busyRef.current) { e.preventDefault(); pickRef.current(f); }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const blob = await resizeToBlob(file);
      const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
      const path = `${menu.id}-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: blob.type, upsert: false, cacheControl: '31536000' });
      if (error) throw error;
      setImageUrl(supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl);
      toast('Foto terunggah, tekan Simpan 📷');
    } catch (e) {
      console.error(e);
      const m = String((e as { message?: string })?.message ?? e ?? '');
      toast(/bucket not found/i.test(m) ? 'Tempat foto belum ada. Jalankan supabase-menu-digital.sql dulu.'
        : /row-level security|not authorized|unauthorized|policy/i.test(m) ? 'Tidak diizinkan unggah. Pastikan sudah login, dan jalankan supabase-menu-digital.sql.'
        : /fetch|network/i.test(m) ? 'Tidak ada internet.'
        : `Gagal unggah foto: ${m.slice(0, 70)}`);
    } finally { setBusy(false); if (fileRef.current) fileRef.current.value = ''; }
  };

  pickRef.current = pick;

  const save = async () => {
    setBusy(true);
    const patch = { image_url: imageUrl, description: description.trim() || null, is_visible: visible, sort_order: parseInt(sortOrder) || 0 };
    const { error } = await supabase.from('menus').update(patch).eq('id', menu.id);
    setBusy(false);
    if (error) { console.error(error); return toast('Gagal menyimpan. Sudah jalankan SQL menu digital?'); }
    // hapus foto lama yang sudah tidak dipakai (kalau gagal, tidak masalah)
    const old = pathOf(menu.image_url);
    if (old && menu.image_url !== imageUrl) supabase.storage.from(BUCKET).remove([old]).catch(() => {});
    onSaved({ ...menu, ...patch });
    toast('Tersimpan ✅');
    onClose();
  };

  const input = 'w-full bg-[#FBF8F5] border border-[#EEE7E0] focus:border-[#E3B3AD] rounded-xl p-3 text-sm font-medium text-[#3B3633] outline-none';
  return (
    <div className="fixed inset-0 z-[90] bg-black/50 flex items-end sm:items-center justify-center" onClick={onClose}>
      <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto text-[#3B3633]" onClick={e => e.stopPropagation()}>
        <div className="px-5 pt-5 pb-3 flex justify-between items-center border-b border-[#F0EAE3]">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold text-[#9A918A] uppercase tracking-wider">Tampilan menu publik</p>
            <h2 className="font-semibold text-lg truncate">{menu.name}</h2>
          </div>
          <button onClick={onClose} className="text-[#9A918A] text-3xl leading-none">×</button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <p className="text-[11px] font-semibold text-[#766E68] uppercase tracking-wider mb-2">Foto</p>
            <div
              onDragOver={e => { e.preventDefault(); if (!busy) setDrag(true); }}
              onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDrag(false); }}
              onDrop={e => {
                e.preventDefault(); setDrag(false);
                const f = Array.from(e.dataTransfer.files).find(x => x.type.startsWith('image/'));
                if (f && !busy) pick(f);
              }}
              className={`flex items-center gap-4 rounded-2xl p-2 -m-2 border border-dashed transition-colors ${drag ? 'border-[#E3B3AD] bg-[#F6E6E3]' : 'border-transparent'}`}>
              <div className="w-28 h-28 rounded-2xl bg-[#F1EBE5] border border-[#EEE7E0] overflow-hidden flex items-center justify-center text-3xl shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {imageUrl ? <img src={imageUrl} alt="" className="w-full h-full object-cover" /> : '🍽️'}
              </div>
              <div className="space-y-2">
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e => pick(e.target.files?.[0])} />
                <button disabled={busy} onClick={() => fileRef.current?.click()} className="block bg-[#F0C9C4] text-[#4A2020] font-semibold text-xs px-4 py-2.5 rounded-xl disabled:opacity-60">{busy ? 'Memproses...' : imageUrl ? 'Ganti foto' : '📷 Pilih foto'}</button>
                {imageUrl && <button disabled={busy} onClick={() => setImageUrl(null)} className="block text-xs font-semibold text-[#94474A]">Hapus foto</button>}
              </div>
            </div>
            <p className="text-[11px] text-[#9A918A] mt-1.5">Seret foto ke sini, atau klik tombol, atau tempel (Ctrl+V). Foto otomatis dikecilkan; foto persegi paling bagus.</p>
          </div>

          <div>
            <p className="text-[11px] font-semibold text-[#766E68] uppercase tracking-wider mb-1">Deskripsi singkat</p>
            <textarea rows={3} value={description} onChange={e => setDescription(e.target.value)} placeholder="Contoh: Nasi urap sayur, ayam bakar paha, sambal terasi." className={`${input} resize-none`} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-[11px] font-semibold text-[#766E68] uppercase tracking-wider mb-1">Urutan</p>
              <input type="number" value={sortOrder} onChange={e => setSortOrder(e.target.value)} className={input} />
              <p className="text-[10px] text-[#9A918A] mt-1">Angka kecil tampil lebih atas.</p>
            </div>
            <label className="flex items-center gap-2.5 bg-[#FBF8F5] border border-[#EEE7E0] rounded-xl p-3 cursor-pointer self-start mt-5">
              <input type="checkbox" checked={visible} onChange={e => setVisible(e.target.checked)} className="w-5 h-5 accent-[#94474A]" />
              <span className="text-xs font-semibold">Tampil di menu publik</span>
            </label>
          </div>

          <button disabled={busy} onClick={save} className="w-full bg-[#3B3633] text-white font-semibold py-3.5 rounded-2xl active:scale-95 disabled:opacity-60">Simpan</button>
        </div>
      </div>
    </div>
  );
}
