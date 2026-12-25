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
        <div className={`px-4 py-3 rounded-2xl border text-sm font-medium ${rel.urgent ? 'bg-[#F8ECEA] border-[#F0D5D1] text-[#94474A]' : 'bg-[#E0EAF5] border-[#C9D9EE] text-[#33567D]'}`}>
          📅 Hari ini ada {today.length} pesanan terjadwal. Terdekat: <span className="font-semibold">{first.customer_name}</span> · {fmtPickup(first.pickup_at!).split(' · ')[1]} ({rel.text})
        </div>
      )}
      {tomorrow.length > 0 && (
        <div className="px-4 py-2.5 rounded-2xl border border-[#EEE7E0] bg-white text-xs font-medium text-[#5C5450]">
          🗓 Besok ada {tomorrow.length} pesanan terjadwal · mulai {fmtPickup(tomorrow[0].pickup_at!).split(' · ')[1]} ({tomorrow[0].customer_name})
        </div>
      )}
    </div>
  );
}
