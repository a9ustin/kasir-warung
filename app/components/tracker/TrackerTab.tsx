'use client';
import { isToday } from '../../lib/format';
import type { Order, PaymentMethod } from '../../types';
import OrderCard from './OrderCard';

export type TrackerActions = {
  onPrint: (o: Order, cashGiven: string) => void;
  onEdit: (o: Order) => void;
  onDelete: (id: string) => void;
  onStatus: (id: string, s: Order['status']) => void;
  onPayment: (id: string, p: PaymentMethod) => void;
  onToggleItem: (orderId: string, idx: number) => void;
  onCopy: (o: Order) => void;
};

export default function TrackerTab({ orders, ...actions }: { orders: Order[] } & TrackerActions) {
  const columns = [
    { key: 'To Do', title: '🍳 Dimasak', list: orders.filter(o => o.status === 'To Do' || o.status === 'In Progress') },
    { key: 'Done', title: '✅ Selesai', list: orders.filter(o => o.status === 'Done' && isToday(o.created_at)) },
  ];
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5">
      {columns.map(col => (
        <div key={col.key} className="bg-white p-5 rounded-3xl border min-h-[60vh] shadow-sm">
          <h3 className="font-black text-lg mb-5 border-b pb-3 flex justify-between items-center">
            {col.title}
            <span className="bg-orange-100 text-orange-600 px-2.5 py-0.5 rounded-full text-sm font-bold">{col.list.length}</span>
          </h3>
          {col.list.map(o => <OrderCard key={o.id} order={o} {...actions} />)}
        </div>
      ))}
    </div>
  );
}
