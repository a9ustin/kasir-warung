/** Pesanan yang belum terkirim karena offline, disimpan di perangkat. */
export type Pending = {
  id: string;
  payload: Record<string, unknown>;
  name: string;
  total: number;
  queuedAt: string;
  lastError?: string;
};

const KEY = 'pendingOrders';

export function loadOutbox(): Pending[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v : [];
  } catch { return []; }
}

export function saveOutbox(list: Pending[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* penuh / diblokir */ }
}
