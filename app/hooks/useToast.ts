'use client';
import { useCallback, useRef, useState } from 'react';

export function useToast(ms = 1800) {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const show = useCallback((msg: string) => {
    clearTimeout(timer.current);
    setMessage(msg);
    timer.current = setTimeout(() => setMessage(null), ms);
  }, [ms]);
  return { message, show };
}
export type ToastFn = (msg: string) => void;
