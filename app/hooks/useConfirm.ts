'use client';
import { useCallback, useState } from 'react';

export type ConfirmState = { isOpen: boolean; message: string; onConfirm: () => void };

export function useConfirm() {
  const [dialog, setDialog] = useState<ConfirmState>({ isOpen: false, message: '', onConfirm: () => {} });
  const close = useCallback(() => setDialog(p => ({ ...p, isOpen: false })), []);
  const confirm = useCallback((message: string, action: () => void) => {
    setDialog({ isOpen: true, message, onConfirm: () => { action(); setDialog(p => ({ ...p, isOpen: false })); } });
  }, []);
  return { dialog, confirm, close };
}
export type ConfirmFn = (message: string, action: () => void) => void;
