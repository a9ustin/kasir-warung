'use client';
import { useState } from 'react';
import type { OrderType } from '../../types';

export default function CustomItemForm({ onAdd, onInvalid }: {
  onAdd: (name: string, price: number, orderType: OrderType) => void;
  onInvalid: () => void;
}) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [orderType, setOrderType] = useState<OrderType>('Take Away');

  const submit = () => {
    if (!name || !price) return onInvalid();
    onAdd(name, parseInt(price) || 0, orderType);
    setName(''); setPrice('');
  };

  return (
    <div className="bg-orange-50 p-3 rounded-2xl border border-orange-100 mb-4">
      <p className="text-[10px] font-black text-orange-600 uppercase tracking-wider mb-2">⚡ Menu Dadakan</p>
      <div className="flex gap-2 mb-2">
        <input placeholder="Nama item..." value={name} onChange={e => setName(e.target.value)} className="flex-1 bg-white border border-gray-200 text-xs p-2.5 rounded-xl outline-none focus:border-orange-600 font-bold min-w-0" />
        <input placeholder="Harga" type="number" value={price} onChange={e => setPrice(e.target.value)} className="w-20 bg-white border border-gray-200 text-xs p-2.5 rounded-xl outline-none font-bold" />
      </div>
      <div className="flex gap-2">
        <div className="flex gap-1 flex-1">
          {(['Take Away', 'Dine In'] as const).map(t => (
            <button key={t} onClick={() => setOrderType(t)} className={`flex-1 py-1.5 rounded-xl text-[10px] font-black border-2 transition-all ${orderType === t ? 'bg-orange-600 border-orange-600 text-white' : 'bg-white border-gray-200 text-gray-600'}`}>
              {t === 'Take Away' ? '🛍 Bungkus' : '🍽 Sini'}
            </button>
          ))}
        </div>
        <button onClick={submit} className="bg-orange-600 text-white font-black px-4 py-2 rounded-xl text-xs">+</button>
      </div>
    </div>
  );
}
