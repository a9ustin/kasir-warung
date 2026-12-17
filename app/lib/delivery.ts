const KEY = 'recentDeliveryAddresses';

/** Tujuan antar yang pernah dipakai (diingat di HP/laptop ini), terbaru dulu. */
export function getRecentAddresses(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v.filter(x => typeof x === 'string').slice(0, 6) : [];
  } catch { return []; }
}

export function rememberAddress(addr: string) {
  const a = addr.trim();
  if (!a) return;
  try {
    const next = [a, ...getRecentAddresses().filter(x => x.toLowerCase() !== a.toLowerCase())].slice(0, 6);
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch { /* abaikan */ }
}
