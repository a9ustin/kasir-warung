'use client';
import type { CartApi } from '../../hooks/useCart';
import { dayChips, fmtPickup, TIME_CHIPS } from '../../lib/schedule';

const jamLabel = (t: string) => t.replace(':', '.');

export default function ScheduleBox({ cart }: { cart: CartApi }) {
  const { isDelivery, scheduleMode, chooseNow, chooseLater, pickupDate, setPickupDate, pickupTime, setPickupTime, pickupAt } = cart;
  const later = scheduleMode === 'LATER';
  const verb = isDelivery ? 'antar' : 'ambil';
  const chip = (active: boolean) =>
    `px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-all ${active ? 'bg-[#E0EAF5] border-[#9DB8DA] text-[#33567D]' : 'bg-white border-[#EEE7E0] text-[#5C5450]'}`;

  return (
    <div className="mb-4">
      <div className="flex gap-2">
        <button onClick={chooseNow} className={`flex-1 py-2 rounded-2xl font-medium text-xs border transition-all ${!later ? 'bg-[#F0C9C4] border-[#E3B3AD] text-[#4A2020]' : 'border-[#EEE7E0] text-[#5C5450] bg-white'}`}>⚡ Sekarang</button>
        <button onClick={chooseLater} className={`flex-1 py-2 rounded-2xl font-medium text-xs border transition-all ${later ? 'bg-[#E0EAF5] border-[#9DB8DA] text-[#33567D]' : 'border-[#EEE7E0] text-[#5C5450] bg-white'}`}>📅 Nanti</button>
      </div>

      {later && (
        <div className="mt-2 p-3 rounded-2xl bg-[#E0EAF5] border border-[#C9D9EE]">
          <p className="text-[10px] font-semibold text-[#33567D] uppercase tracking-wider mb-1.5">Tanggal {verb}</p>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {dayChips().map(c => (
              <button key={c.date} onClick={() => setPickupDate(c.date)} className={chip(pickupDate === c.date)}>{c.label}</button>
            ))}
          </div>
          <input type="date" value={pickupDate} onChange={e => setPickupDate(e.target.value)} className="w-full bg-white border border-[#C9D9EE] focus:border-[#9DB8DA] rounded-xl p-2.5 text-sm font-medium outline-none mb-2" />

          <p className="text-[10px] font-semibold text-[#33567D] uppercase tracking-wider mb-1.5">Jam {verb}</p>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {TIME_CHIPS.map(t => (
              <button key={t} onClick={() => setPickupTime(t)} className={chip(pickupTime === t)}>{jamLabel(t)}</button>
            ))}
          </div>
          <input type="time" value={pickupTime} onChange={e => setPickupTime(e.target.value)} className="w-full bg-white border border-[#C9D9EE] focus:border-[#9DB8DA] rounded-xl p-2.5 text-sm font-medium outline-none" />

          {pickupAt && <p className="mt-2 text-xs font-semibold text-[#33567D]">📅 {isDelivery ? 'Diantar' : 'Diambil'} {fmtPickup(pickupAt)}</p>}
        </div>
      )}
    </div>
  );
}
