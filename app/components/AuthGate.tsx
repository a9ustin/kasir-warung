'use client';
import type { Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { supabase } from '../supabase';

/** Ada sesi login tersimpan di perangkat ini? (dipakai kalau sedang offline dan token perlu diperbarui) */
function hasStoredSession(): boolean {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && /^sb-.*-auth-token$/.test(k) && JSON.parse(localStorage.getItem(k) || 'null')?.refresh_token) return true;
    }
  } catch { /* abaikan */ }
  return false;
}

function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return setError('Isi email dan password.');
    setBusy(true); setError('');
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) {
      setError(/invalid login/i.test(error.message) ? 'Email atau password salah.'
        : /fetch|network/i.test(error.message) ? 'Tidak ada koneksi internet.'
        : error.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-6">
      <form onSubmit={submit} className="w-full max-w-sm bg-white rounded-3xl border p-7">
        <div className="flex flex-col items-center mb-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon-192.png" alt="" width={72} height={72} className="rounded-2xl mb-3" />
          <h1 className="font-semibold text-2xl tracking-tighter">Warung<span className="text-[#94474A]">Kasir</span></h1>
          <p className="text-xs text-[#9A918A] font-medium mt-1">Kedai Bu Sabar · masuk dulu ya</p>
        </div>
        <label className="block text-[11px] font-semibold text-[#766E68] uppercase tracking-wider mb-1">Email</label>
        <input type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)}
          className="w-full bg-[#FBF8F5] border border-[#EEE7E0] focus:border-[#E3B3AD] rounded-2xl p-3 text-sm font-medium outline-none mb-3" />
        <label className="block text-[11px] font-semibold text-[#766E68] uppercase tracking-wider mb-1">Password</label>
        <input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)}
          className="w-full bg-[#FBF8F5] border border-[#EEE7E0] focus:border-[#E3B3AD] rounded-2xl p-3 text-sm font-medium outline-none mb-4" />
        {error && <p className="text-xs font-medium text-[#94474A] bg-[#F8ECEA] border border-[#F0D5D1] rounded-xl px-3 py-2 mb-3">{error}</p>}
        <button type="submit" disabled={busy} className="w-full bg-[#F0C9C4] text-[#4A2020] font-semibold py-3.5 rounded-2xl shadow-lg active:scale-95 disabled:opacity-60">
          {busy ? 'Masuk...' : 'Masuk'}
        </button>
        <p className="text-[11px] text-[#9A918A] text-center mt-4">Cukup login sekali di tiap HP. Sesi tersimpan.</p>
      </form>
    </div>
  );
}

/** Menampilkan aplikasi hanya kalau sudah login. */
export default function AuthGate({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [offlineStored, setOfflineStored] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      // offline + sesi lama tersimpan: biarkan kasir tetap terbuka (pesanan masuk antrean offline)
      if (!data.session && !navigator.onLine && hasStoredSession()) setOfflineStored(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => { setSession(s); if (s) setOfflineStored(false); });
    return () => sub.subscription.unsubscribe();
  }, []);

  if (session === undefined) return <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center text-sm font-medium text-[#9A918A]">Memuat...</div>;
  if (!session && !offlineStored) return <LoginForm />;
  return <>{children}</>;
}
