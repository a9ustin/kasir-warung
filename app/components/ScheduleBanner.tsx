'use client';
import { useNow } from '../hooks/useNow';
import { dayDiff, fmtPickup, relativeLabel } from '../lib/schedule';
import type { Order } from '../types';

/** Pengingat pesanan terjadwal untuk hari ini / besok. */
export default function ScheduleBanner({ orders }: { orders: Order[] }) {
  const now = useNow();
  const open = orders.filter(o => o.pickup_at && o.status !== 'Done');
  const byTime = (a: Order, b: Order) => +new Date(a.pickup_at!) - +new Date(b.pickup_at!);
  const today = open.filter(o => dayDiff(o.pickup_at!, now) === 0).sort(byTime);
  const tomorrow = open.filter(o => dayDiff(o.pickup_at!, now) === 1).sort(byTime);
  if (!today.length && !tomorrow.length) return null;

  const first = today[0];
  const rel = first ? relativeLabel(first.pickup_at!, now) : null;

  return (
    <div className="pt-4 space-y-2">
      {first && rel && (
        <div className={`px-4 py-3 rounded-2xl border text-sm font-bold ${rel.urgent ? 'bg-red-50 border-red-200 text-red-700' : 'bg-indigo-50 border-indigo-200 text-indigo-700'}`}>
          📅 Hari ini ada {today.length} pesanan terjadwal. Terdekat: <span className="font-black">{first.customer_name}</span> · {fmtPickup(first.pickup_at!).split(' · ')[1]} ({rel.text})
        </div>
      )}
      {tomorrow.length > 0 && (
        <div className="px-4 py-2.5 rounded-2xl border border-gray-200 bg-white text-xs font-bold text-gray-600">
          🗓 Besok ada {tomorrow.length} pesanan terjadwal · mulai {fmtPickup(tomorrow[0].pickup_at!).split(' · ')[1]} ({tomorrow[0].customer_name})
        </div>
      )}
    </div>
  );
}
