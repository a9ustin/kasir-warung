import type { Order } from '../types';

const pad = (n: number) => String(n).padStart(2, '0');

// ── konversi <input type="date|time"> (waktu lokal) ──
export const toDateInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const toTimeInput = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
export function fromInputs(date: string, time: string): Date | null {
  if (!date || !time) return null;
  const d = new Date(`${date}T${time}`); // tanpa "Z" = waktu lokal
  return isNaN(d.getTime()) ? null : d;
}

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

/** Selisih hari kalender (lokal): 0 = hari ini, 1 = besok, -1 = kemarin. */
export const dayDiff = (iso: string | Date, now = new Date()) =>
  Math.round((startOfDay(new Date(iso)).getTime() - startOfDay(now).getTime()) / 86400000);

// ── format tampilan ──
const jam = (d: Date) => `${pad(d.getHours())}.${pad(d.getMinutes())}`;
export const fmtDay = (d: Date) => d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });
/** "Min, 13 Des · 10.00" */
export const fmtPickup = (iso: string) => { const d = new Date(iso); return `${fmtDay(d)} · ${jam(d)}`; };

export function relativeLabel(iso: string, now = new Date()): { text: string; urgent: boolean } {
  const d = new Date(iso);
  const diff = dayDiff(d, now);
  if (diff === 0) {
    const mins = Math.round((d.getTime() - now.getTime()) / 60000);
    if (mins < -5) return { text: 'sudah lewat', urgent: true };
    if (mins <= 0) return { text: 'sekarang', urgent: true };
    if (mins < 60) return { text: `${mins} menit lagi`, urgent: true };
    const h = Math.floor(mins / 60), m = mins % 60;
    return { text: m ? `${h} jam ${m} mnt lagi` : `${h} jam lagi`, urgent: false };
  }
  if (diff === 1) return { text: 'besok', urgent: false };
  if (diff > 1) return { text: `${diff} hari lagi`, urgent: false };
  return { text: `${-diff} hari lalu`, urgent: true };
}

// ── logika pesanan ──
/** Pesanan untuk hari-hari ke depan (bukan hari ini). */
export const isUpcoming = (o: Pick<Order, 'pickup_at'>, now = new Date()) => !!o.pickup_at && dayDiff(o.pickup_at, now) > 0;
/** Tanggal yang dipakai untuk laporan: tanggal ambil kalau ada, kalau tidak tanggal dibuat. */
export const effectiveDate = (o: Pick<Order, 'pickup_at' | 'created_at'>) => new Date(o.pickup_at ?? o.created_at);

// ── tombol cepat di kasir ──
export const TIME_CHIPS = ['09:00', '12:00', '15:00', '17:00', '19:00'];

export function dayChips(now = new Date()): { label: string; date: string }[] {
  const nextDow = (dow: number) => { let n = (dow - now.getDay() + 7) % 7; if (n === 0) n = 7; return addDays(now, n); };
  const short = (d: Date) => `${d.getDate()}/${d.getMonth() + 1}`;
  const sat = nextDow(6), sun = nextDow(0);
  const all = [
    { label: 'Hari ini', d: now },
    { label: 'Besok', d: addDays(now, 1) },
    { label: 'Lusa', d: addDays(now, 2) },
    { label: `Sab ${short(sat)}`, d: sat },
    { label: `Min ${short(sun)}`, d: sun },
  ];
  const seen = new Set<string>();
  return all
    .map(c => ({ label: c.label, date: toDateInput(c.d) }))
    .filter(c => (seen.has(c.date) ? false : (seen.add(c.date), true)));
}
