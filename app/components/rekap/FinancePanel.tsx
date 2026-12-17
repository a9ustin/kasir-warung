'use client';
import { useState } from 'react';
import type { ConfirmFn } from '../../hooks/useConfirm';
import type { ToastFn } from '../../hooks/useToast';
import { rp } from '../../lib/format';
import type { CashClosing, Expense } from '../../types';

const QUICK = ['Belanja bahan', 'Gas', 'Plastik/kemasan', 'Es batu', 'Listrik/air'];
const tgl = (iso: string) => new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export default function FinancePanel({ periodLabel, expenses, closings, todayCash, todayCashOut, onAddExpense, onDeleteExpense, onSaveClosing, toast, confirm }: {
  periodLabel: string;
  expenses: Expense[];
  closings: CashClosing[];
  todayCash: number;
  todayCashOut: number;
  onAddExpense: (e: { name: string; amount: number; paid_with: Expense['paid_with'] }) => Promise<boolean>;
  onDeleteExpense: (id: string) => Promise<boolean>;
  onSaveClosing: (c: Omit<CashClosing, 'id' | 'closed_at'>) => Promise<boolean>;
  toast: ToastFn; confirm: ConfirmFn;
}) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [paidWith, setPaidWith] = useState<Expense['paid_with']>('Cash');

  const [opening, setOpening] = useState('');
  const [counted, setCounted] = useState('');
  const [note, setNote] = useState('');

  const openingN = parseInt(opening) || 0;
  const countedN = parseInt(counted) || 0;
  const expected = openingN + todayCash - todayCashOut;
  const diff = countedN - expected;

  const add = async () => {
    const amt = parseInt(amount) || 0;
    if (!name.trim() || amt <= 0) return toast('Isi nama & nominal pengeluaran!');
    if (await onAddExpense({ name: name.trim(), amount: amt, paid_with: paidWith })) { setName(''); setAmount(''); toast('Pengeluaran dicatat 🧾'); }
  };

  const close = async () => {
    if (!counted) return toast('Isi uang yang ada di laci!');
    const ok = await onSaveClosing({ opening_cash: openingN, cash_in: todayCash, cash_out: todayCashOut, expected_cash: expected, counted_cash: countedN, difference: diff, note: note.trim() || null });
    if (ok) { setCounted(''); setNote(''); toast('Kasir ditutup 🔒'); }
  };

  const input = 'bg-gray-50 border-2 border-gray-200 focus:border-orange-500 rounded-xl p-2.5 text-sm font-bold outline-none';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
      <div className="bg-white p-5 rounded-3xl border shadow-sm">
        <h3 className="font-black text-base mb-3">🧾 Pengeluaran <span className="text-xs font-bold text-gray-400">({periodLabel})</span></h3>
        <div className="flex flex-wrap gap-1.5 mb-2">
          {QUICK.map(q => <button key={q} onClick={() => setName(q)} className="px-2.5 py-1.5 rounded-lg text-[11px] font-black border-2 border-gray-200 text-gray-600 bg-white">{q}</button>)}
        </div>
        <div className="flex gap-2 mb-2">
          <input className={`${input} flex-1 min-w-0`} placeholder="Untuk apa?" value={name} onChange={e => setName(e.target.value)} />
          <input className={`${input} w-28`} type="number" inputMode="numeric" placeholder="Rp" value={amount} onChange={e => setAmount(e.target.value)} />
        </div>
        <div className="flex gap-2 mb-3">
          <select className={`${input} flex-1`} value={paidWith} onChange={e => setPaidWith(e.target.value as Expense['paid_with'])}>
            <option value="Cash">Dari uang laci (Cash)</option>
            <option value="Lainnya">Dari sumber lain</option>
          </select>
          <button onClick={add} className="bg-orange-600 text-white font-black px-5 rounded-xl text-sm active:scale-95">Catat</button>
        </div>
        <div className="max-h-56 overflow-y-auto space-y-1.5">
          {expenses.length === 0 && <p className="text-xs text-gray-400 font-bold text-center py-4">Belum ada pengeluaran.</p>}
          {expenses.map(e => (
            <div key={e.id} className="flex items-center justify-between gap-2 bg-gray-50 rounded-xl px-3 py-2">
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">{e.name}</p>
                <p className="text-[10px] text-gray-400 font-bold">{tgl(e.spent_at)} · {e.paid_with}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-sm font-black text-red-500">{rp(e.amount)}</span>
                <button onClick={() => confirm(`Hapus pengeluaran "${e.name}"?`, async () => { if (await onDeleteExpense(e.id)) toast('Dihapus 🗑️'); })} className="text-xs text-gray-400 font-black">✕</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white p-5 rounded-3xl border shadow-sm">
        <h3 className="font-black text-base mb-1">🔒 Tutup Kasir <span className="text-xs font-bold text-gray-400">(hari ini)</span></h3>
        <p className="text-[11px] text-gray-400 font-bold mb-3">Cocokkan uang di laci dengan catatan aplikasi.</p>
        <label className="block text-[10px] font-black text-gray-500 uppercase tracking-wider mb-1">Modal awal di laci</label>
        <input className={`${input} w-full mb-3`} type="number" inputMode="numeric" placeholder="0" value={opening} onChange={e => setOpening(e.target.value)} />
        <div className="text-sm font-bold space-y-1 mb-3">
          <div className="flex justify-between text-gray-500"><span>+ Cash masuk hari ini</span><span>{rp(todayCash)}</span></div>
          <div className="flex justify-between text-gray-500"><span>− Pengeluaran cash</span><span>{rp(todayCashOut)}</span></div>
          <div className="flex justify-between font-black border-t pt-1.5"><span>Seharusnya di laci</span><span>{rp(expected)}</span></div>
        </div>
        <label className="block text-[10px] font-black text-gray-500 uppercase tracking-wider mb-1">Uang di laci (hitung sendiri)</label>
        <input className={`${input} w-full mb-2`} type="number" inputMode="numeric" placeholder="0" value={counted} onChange={e => setCounted(e.target.value)} />
        {counted && (
          <p className={`text-sm font-black mb-2 ${diff === 0 ? 'text-green-600' : 'text-red-600'}`}>
            {diff === 0 ? '✅ Pas, tidak ada selisih' : diff > 0 ? `Lebih ${rp(diff)}` : `Kurang ${rp(-diff)}`}
          </p>
        )}
        <input className={`${input} w-full mb-3`} placeholder="Catatan (opsional)" value={note} onChange={e => setNote(e.target.value)} />
        <button onClick={close} className="w-full bg-gray-900 text-white font-black py-3 rounded-2xl text-sm active:scale-95">Simpan tutup kasir</button>

        {closings.length > 0 && (
          <div className="mt-4 pt-3 border-t space-y-1">
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-wider mb-1">Riwayat terakhir</p>
            {closings.slice(0, 5).map(c => (
              <div key={c.id} className="flex justify-between text-[11px] font-bold text-gray-600">
                <span>{tgl(c.closed_at)}</span>
                <span>{rp(c.counted_cash)} <span className={c.difference === 0 ? 'text-green-600' : 'text-red-500'}>({c.difference === 0 ? 'pas' : (c.difference > 0 ? '+' : '−') + rp(Math.abs(c.difference))})</span></span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
