'use client';
import { useCallback, useRef, useState } from 'react';
import { printReceipt, type PrintData } from '../lib/escpos-print';

export function usePrint() {
  const [status, setStatus] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const print = useCallback((data: PrintData) => {
    return printReceipt(data, msg => {
      clearTimeout(timer.current);
      setStatus(msg);
      if (msg) timer.current = setTimeout(() => setStatus(null), 3000);
    });
  }, []);

  return { status, print };
}
