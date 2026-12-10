'use client';
import { useEffect, useState } from 'react';

/** Waktu sekarang yang diperbarui berkala (untuk label "3 jam lagi"). */
export function useNow(ms = 60000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}
