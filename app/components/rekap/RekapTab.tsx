'use client';
import { useState } from 'react';
import { rp, unitPrice, variantLabel } from '../../lib/format';
import { dpOf, outstandingOf, paidBreakdown } from '../../lib/payment';
import { effectiveDate, fmtPickup } from '../../lib/schedule';
import type { Order } from '../../types';

type Filter = 'Hari Ini' | 'Minggu Ini' | 'Semua';

export default function RekapTab({ orders, onPrint }: { orders: Order[]; onPrint: (o: Order) => void }) {
  const [filter, setFilter] = useState<Filter>('Hari Ini');

  // Laporan memakai tanggal AMBIL kalau ada (pesanan terjadwal), kalau tidak tanggal dibuat
  const list = orders.filter(o => {
    const d = effectiveDate(o), now = new Date();
    if (filter === 'Hari Ini') return d.toDateString() === now.toDateString();
    if (filter === 'Minggu Ini') {
      const endToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
      return d >= new Date(now.getTime() - 7 * 86400000) && d <= endToday;
    }
    return true;
  }).sort((a, b) => +effectiveDate(b) - +effectiveDate(a));

  // Uang masuk dihitung dari yang benar-benar sudah dibayar (DP ikut dihitung)
  const sum = list.reduce((s, o) => {
    const b = paidBreakdown(o);
    return { cash: s.cash + b.cash, mandiri: s.mandiri + b.mandiri, gopay: s.gopay + b.gopay, piutang: s.piutang + outstandingOf(o) };
  }, { cash: 0, mandiri: 0, gopay: 0, piutang: 0 });
  const antar = list.filter(o => o.is_delivery);
  const antarFee = antar.reduce((s, o) => s + (Number(o.delivery_fee) || 0), 0);
  const revenue = sum.cash + sum.mandiri + sum.gopay;

  const cards = [
    { label: 'Uang Masuk', value: revenue, color: 'text-green-600' },
    { label: 'Cash', value: sum.cash, color: 'text-orange-600' },
    { label: 'Mandiri', value: sum.mandiri, color: 'text-blue-600' },
    { label: 'Gopay', value: sum.gopay, color: 'text-blue-400' },
    { label: 'Belum Dibayar', value: sum.piutang, color: 'text-red-500' },
  ];

  return (
    <div className="max-w-5xl mx-auto pt-5">
      <div className="flex justify-between items-center mb-6 gap-3 flex-wrap">
        <h2 className="font-black text-3xl tracking-tighter">Laporan <span className="text-orange-600">Duit</span></h2>
        <select value={filter} onChange={e => setFilter(e.target.value as Filter)} className="bg-white border-2 border-gray-200 p-2.5 rounded-2xl font-black outline-none text-sm">
          <option value="Hari Ini">Hari Ini</option><option value="Minggu Ini">Minggu Ini</option><option value="Semua">Semua Waktu</option>
        </select>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        {cards.map(({ label, value, color }) => (
          <div key={label} className="bg-white p-4 rounded-3xl shadow-sm border border-gray-100 text-center">
            <p className="text-gray-400 font-bold text-[10px] uppercase mb-1 tracking-widest">{label}</p>
            <p className={`text-xl font-black ${color}`}>{rp(value)}</p>
          </div>
        ))}
      </div>
      {antar.length > 0 && (
        <p className="text-xs font-bold text-teal-700 bg-teal-50 border border-teal-100 rounded-2xl px-4 py-2.5 mb-4">
          🛵 {antar.length} pesanan diantar · ongkir {antarFee > 0 ? rp(antarFee) : 'gratis semua'}
        </p>
      )}
      <div className="overflow-x-auto bg-white rounded-3xl border shadow-sm">
        <table className="w-full text-left whitespace-nowrap">
          <thead className="bg-gray-50"><tr className="text-[10px] font-black uppercase text-gray-500 border-b">
            <th className="p-4">Waktu</th><th className="p-4">Customer</th><th className="p-4">Metode</th><th className="p-4 text-right">Total</th><th className="p-4 text-center">Print</th>
          </tr></thead>
          <tbody>
            {list.map(o => {
              const dp = dpOf(o);
              return (
                <tr key={o.id} className="border-b hover:bg-orange-50/30">
                  <td className="p-4 text-xs font-bold text-gray-400">{o.pickup_at
                    ? <span className="text-indigo-600">📅 {fmtPickup(o.pickup_at)}</span>
                    : new Date(o.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</td>
                  <td className="p-4 relative group cursor-pointer">
                    <span className="font-black text-sm border-b border-dashed border-gray-400">{o.is_delivery && '🛵 '}{o.customer_name}</span>
                    <div className="absolute left-4 top-full mt-1 w-60 bg-white border border-gray-200 shadow-xl rounded-2xl p-4 z-50 hidden group-hover:flex flex-col gap-1">
                      {o.items.map((it, i) => {
                        const v = variantLabel(it.selectedVariants);
                        return (
                          <div key={i} className="flex justify-between text-xs font-bold text-gray-700 whitespace-normal">
                            <span>{it.qty}x {it.name}{v ? ` (${v})` : ''}</span>
                            <span className="text-gray-400 ml-2 shrink-0">{rp(Number(it.qty) * unitPrice(it))}</span>
                          </div>
                        );
                      })}
                    </div>
                  </td>
                  <td className="p-4">
                    <span className={`text-[10px] font-bold px-2 py-1 rounded-lg ${o.payment_method === 'DP' ? 'bg-yellow-100 text-yellow-700' : o.payment_method === 'Belum Bayar' ? 'bg-red-100 text-red-600' : o.payment_method.includes('QRIS') ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'}`}>
                      {o.payment_method === 'DP' ? `DP ${rp(dp)} · sisa ${rp(o.total - dp)}` : o.payment_method}
                    </span>
                    {dp > 0 && o.payment_method !== 'DP' && <span className="ml-1 text-[10px] font-bold text-gray-400">(DP {rp(dp)})</span>}
                  </td>
                  <td className="p-4 text-right font-bold text-sm">{rp(o.total)}</td>
                  <td className="p-4 text-center"><button onClick={() => onPrint(o)} className="text-lg hover:scale-125 transition-transform">🖨️</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
