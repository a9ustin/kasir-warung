'use client';
import type { CartApi } from '../../hooks/useCart';
import { dayChips, fmtPickup, TIME_CHIPS } from '../../lib/schedule';

const jamLabel = (t: string) => t.replace(':', '.');

export default function ScheduleBox({ cart }: { cart: CartApi }) {
  const { isDelivery, scheduleMode, chooseNow, chooseLater, pickupDate, setPickupDate, pickupTime, setPickupTime, pickupAt } = cart;
  const later = scheduleMode === 'LATER';
  const verb = isDelivery ? 'antar' : 'ambil';
  const chip = (active: boolean) =>
    `px-2.5 py-1.5 rounded-lg text-[11px] font-black border-2 transition-all ${active ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-gray-200 text-gray-600'}`;

  return (
    <div className="mb-4">
      <div className="flex gap-2">
        <button onClick={chooseNow} className={`flex-1 py-2 rounded-2xl font-bold text-xs border-2 transition-all ${!later ? 'bg-orange-600 border-orange-600 text-white' : 'border-gray-200 text-gray-600 bg-white'}`}>⚡ Sekarang</button>
        <button onClick={chooseLater} className={`flex-1 py-2 rounded-2xl font-bold text-xs border-2 transition-all ${later ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-gray-200 text-gray-600 bg-white'}`}>📅 Nanti</button>
      </div>

      {later && (
        <div className="mt-2 p-3 rounded-2xl bg-indigo-50 border border-indigo-100">
          <p className="text-[10px] font-black text-indigo-600 uppercase tracking-wider mb-1.5">Tanggal {verb}</p>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {dayChips().map(c => (
              <button key={c.date} onClick={() => setPickupDate(c.date)} className={chip(pickupDate === c.date)}>{c.label}</button>
            ))}
          </div>
          <input type="date" value={pickupDate} onChange={e => setPickupDate(e.target.value)} className="w-full bg-white border-2 border-indigo-100 focus:border-indigo-400 rounded-xl p-2.5 text-sm font-bold outline-none mb-2" />

          <p className="text-[10px] font-black text-indigo-600 uppercase tracking-wider mb-1.5">Jam {verb}</p>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {TIME_CHIPS.map(t => (
              <button key={t} onClick={() => setPickupTime(t)} className={chip(pickupTime === t)}>{jamLabel(t)}</button>
            ))}
          </div>
          <input type="time" value={pickupTime} onChange={e => setPickupTime(e.target.value)} className="w-full bg-white border-2 border-indigo-100 focus:border-indigo-400 rounded-xl p-2.5 text-sm font-bold outline-none" />

          {pickupAt && <p className="mt-2 text-xs font-black text-indigo-700">📅 {isDelivery ? 'Diantar' : 'Diambil'} {fmtPickup(pickupAt)}</p>}
        </div>
      )}
    </div>
  );
}
