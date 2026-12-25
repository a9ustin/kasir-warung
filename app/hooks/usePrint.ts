'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { buildCardJob, type CardKind } from '../lib/cards';
import { getPrintDensity, printCards, printReceipt, setPrintDensity, type PrintData, type PrintDensity } from '../lib/escpos-print';

const AUTO_KEY = 'autoMapsCard';

export function usePrint() {
  const [status, setStatus] = useState<string | null>(null);
  /** Cetak kartu ulasan Google Maps otomatis di bawah nota (untuk pembeli langsung). */
  const [autoReview, setAutoReviewState] = useState(false);
  const [density, setDensityState] = useState<PrintDensity>(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => { setAutoReviewState(localStorage.getItem(AUTO_KEY) === '1'); setDensityState(getPrintDensity()); }, []);
  const setDensity = (v: PrintDensity) => { setPrintDensity(v); setDensityState(v); };
  const setAutoReview = (on: boolean) => {
    setAutoReviewState(on);
    localStorage.setItem(AUTO_KEY, on ? '1' : '0');
  };

  const onStatus = useCallback((msg: string | null) => {
    clearTimeout(timer.current);
    setStatus(msg);
    if (msg) timer.current = setTimeout(() => setStatus(null), 3000);
  }, []);

  const print = useCallback(async (data: PrintData) => {
    let extras;
    if (autoReview) {
      try { extras = await buildCardJob('maps'); } catch (e) { console.error(e); }
    }
    return printReceipt(data, onStatus, extras);
  }, [autoReview, onStatus]);

  const printCard = useCallback(async (kind: CardKind) => {
    try {
      return await printCards(await buildCardJob(kind), onStatus);
    } catch (e) {
      console.error(e);
      onStatus('Gagal menyiapkan kartu ❌');
    }
  }, [onStatus]);

  return { status, print, printCard, autoReview, setAutoReview, density, setDensity };
}
