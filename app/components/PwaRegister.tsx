'use client';
import { useEffect } from 'react';
import { isMenuHost } from '../lib/shop';

export default function PwaRegister() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    if (isMenuHost(window.location.hostname)) {
      // menu publik tidak memakai aplikasi terpasang: lepas pekerja lama kalau pernah terdaftar
      navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister())).catch(() => {});
      return;
    }
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);
  return null;
}
