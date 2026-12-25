'use client';
import { useState } from 'react';
import type { ConfirmFn } from '../../hooks/useConfirm';
import { useFinance } from '../../hooks/useFinance';
import type { ToastFn } from '../../hooks/useToast';
import { rp, unitPrice, variantLabel } from '../../lib/format';
import { dpOf, outstandingOf, paidBreakdown } from '../../lib/payment';
import { effectiveDate, fmtPickup } from '../../lib/schedule';
import type { Order } from '../../types';
import FinancePanel from './FinancePanel';

type Filter = 'Hari Ini' | 'Minggu Ini' | 'Bulan Ini' | '60 Hari Terakhir';

const inPeriod = (d: Date, filter: Filter) => {
  const now = new Date();
  if (filter === 'Hari Ini') return d.toDateString() === now.toDateString();
  if (filter === 'Minggu Ini') {
    const endToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    return d >= new Date(now.getTime() - 7 * 86400000) && d <= endToday;
  }
  if (filter === 'Bulan Ini') return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  return true;
};

export default function RekapTab({ orders, onPrint, toast, confirm }: { orders: Order[]; onPrint: (o: Order) => void; toast: ToastFn; confirm: ConfirmFn }) {
  const [filter, setFilter] = useState<Filter>('Hari Ini');
  const fin = useFinance(toast);

  // Pesanan dibatalkan tidak dihitung. Laporan memakai tanggal AMBIL kalau ada, kalau tidak tanggal dibuat.
  const valid = orders.filter(o => !o.cancelled_at);
  const cancelledCount = orders.filter(o => o.cancelled_at && inPeriod(effectiveDate(o), filter)).length;
  const list = valid.filter(o => inPeriod(effectiveDate(o), filter)).sort((a, b) => +effectiveDate(b) - +effectiveDate(a));

  const expList = fin.expenses.filter(e => inPeriod(new Date(e.spent_at), filter));
  const expTotal = expList.reduce((s, e) => s + e.amount, 0);
  const todayCash = valid.filter(o => inPeriod(effectiveDate(o), 'Hari Ini')).reduce((s, o) => s + paidBreakdown(o).cash, 0);
  const todayCashOut = fin.expenses.filter(e => e.paid_with === 'Cash' && inPeriod(new Date(e.spent_at), 'Hari Ini')).reduce((s, e) => s + e.amount, 0);

  // Uang masuk dihitung dari yang benar-benar sudah dibayar (DP ikut dihitung)
  const sum = list.reduce((s, o) => {
    const b = paidBreakdown(o);
    return { cash: s.cash + b.cash, mandiri: s.mandiri + b.mandiri, gopay: s.gopay + b.gopay, piutang: s.piutang + outstandingOf(o) };
  }, { cash: 0, mandiri: 0, gopay: 0, piutang: 0 });
  const antar = list.filter(o => o.is_delivery);
  const antarFee = antar.reduce((s, o) => s + (Number(o.delivery_fee) || 0), 0);
  const revenue = sum.cash + sum.mandiri + sum.gopay;

  const cards = [
    { label: 'Uang Masuk', value: revenue, color: 'text-[#2E5E3E]' },
    { label: 'Cash', value: sum.cash, color: 'text-[#94474A]' },
    { label: 'Mandiri', value: sum.mandiri, color: 'text-[#33567D]' },
    { label: 'Gopay', value: sum.gopay, color: 'text-[#33567D]' },
    { label: 'Belum Dibayar', value: sum.piutang, color: 'text-[#94474A]' },
    { label: 'Pengeluaran', value: expTotal, color: 'text-[#94474A]' },
    { label: 'Laba Bersih', value: revenue - expTotal, color: revenue - expTotal >= 0 ? 'text-[#2E5E3E]' : 'text-[#94474A]' },
  ];

  return (
    <div className="max-w-5xl mx-auto pt-5">
      <div className="flex justify-between items-center mb-6 gap-3 flex-wrap">
        <h2 className="font-semibold text-3xl tracking-tighter">Laporan <span className="text-[#94474A]">Duit</span></h2>
        <select value={filter} onChange={e => setFilter(e.target.value as Filter)} className="bg-white border border-[#EEE7E0] p-2.5 rounded-2xl font-semibold outline-none text-sm">
          <option>Hari Ini</option><option>Minggu Ini</option><option>Bulan Ini</option><option>60 Hari Terakhir</option>
        </select>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {cards.map(({ label, value, color }) => (
          <div key={label} className="bg-white p-4 rounded-3xl border border-[#F0EAE3] text-center">
            <p className="text-[#9A918A] font-medium text-[10px] uppercase mb-1 tracking-widest">{label}</p>
            <p className={`text-xl font-semibold ${color}`}>{rp(value)}</p>
          </div>
        ))}
      </div>
      <FinancePanel periodLabel={filter} expenses={expList} closings={fin.closings}
        todayCash={todayCash} todayCashOut={todayCashOut}
        onAddExpense={fin.addExpense} onDeleteExpense={fin.deleteExpense} onSaveClosing={fin.saveClosing}
        toast={toast} confirm={confirm} />
      {cancelledCount > 0 && <p className="text-xs font-medium text-[#9A918A] mb-4">🚫 {cancelledCount} pesanan dibatalkan (tidak dihitung)</p>}
      {antar.length > 0 && (
        <p className="text-xs font-medium text-[#33567D] bg-[#E0EAF5] border border-[#C9D9EE] rounded-2xl px-4 py-2.5 mb-4">
          🛵 {antar.length} pesanan diantar · ongkir {antarFee > 0 ? rp(antarFee) : 'gratis semua'}
        </p>
      )}
      <div className="overflow-x-auto bg-white rounded-3xl border">
        <table className="w-full text-left whitespace-nowrap">
          <thead className="bg-[#FBF8F5]"><tr className="text-[10px] font-semibold uppercase text-[#766E68] border-b">
            <th className="p-4">Waktu</th><th className="p-4">Customer</th><th className="p-4">Metode</th><th className="p-4 text-right">Total</th><th className="p-4 text-center">Print</th>
          </tr></thead>
          <tbody>
            {list.map(o => {
              const dp = dpOf(o);
              return (
                <tr key={o.id} className="border-b hover:bg-[#F6E6E3]">
                  <td className="p-4 text-xs font-medium text-[#9A918A]">{o.pickup_at
                    ? <span className="text-[#33567D]">📅 {fmtPickup(o.pickup_at)}</span>
                    : new Date(o.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</td>
                  <td className="p-4 relative group cursor-pointer">
                    <span className="font-semibold text-sm border-b border-dashed border-[#B5ACA4]">{o.is_delivery && '🛵 '}{o.is_dine_in && '🍽️ '}{o.queue_no ? `#${o.queue_no} ` : ''}{o.customer_name}</span>
                    <div className="absolute left-4 top-full mt-1 w-60 bg-white border border-[#EEE7E0] shadow-xl rounded-2xl p-4 z-50 hidden group-hover:flex flex-col gap-1">
                      {o.items.map((it, i) => {
                        const v = variantLabel(it.selectedVariants);
                        return (
                          <div key={i} className="flex justify-between text-xs font-medium text-[#5C5450] whitespace-normal">
                            <span>{it.qty}x {it.name}{v ? ` (${v})` : ''}</span>
                            <span className="text-[#9A918A] ml-2 shrink-0">{rp(Number(it.qty) * unitPrice(it))}</span>
                          </div>
                        );
                      })}
                    </div>
                  </td>
                  <td className="p-4">
                    <span className={`text-[10px] font-medium px-2 py-1 rounded-lg ${o.payment_method === 'DP' ? 'bg-[#FDF6DE] text-[#6F5410]' : o.payment_method === 'Belum Bayar' ? 'bg-[#F8ECEA] text-[#94474A]' : o.payment_method.includes('QRIS') ? 'bg-[#E0EAF5] text-[#33567D]' : 'bg-[#F6E6E3] text-[#94474A]'}`}>
                      {o.payment_method === 'DP' ? `DP ${rp(dp)} · sisa ${rp(o.total - dp)}` : o.payment_method}
                    </span>
                    {dp > 0 && o.payment_method !== 'DP' && <span className="ml-1 text-[10px] font-medium text-[#9A918A]">(DP {rp(dp)})</span>}
                  </td>
                  <td className="p-4 text-right font-medium text-sm">{rp(o.total)}</td>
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
