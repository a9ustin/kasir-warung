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
    <div className="bg-[#FDF6DE] p-3.5 rounded-2xl mb-4 space-y-2.5">
      <div>
        <p className="text-[13px] font-semibold text-[#6F5410]">Menu dadakan</p>
        <p className="text-xs text-[#8A7330]">Item yang tidak ada di daftar menu</p>
      </div>
      <div className="flex gap-2">
        <input placeholder="Nama item" value={name} onChange={e => setName(e.target.value)} className="flex-1 min-w-0 bg-[#FBF8F5] border border-[#E6DFD8] text-sm px-3 h-10 rounded-xl outline-none focus:border-[#E3B3AD]" />
        <input placeholder="Harga" type="number" value={price} onChange={e => setPrice(e.target.value)} className="w-24 bg-[#FBF8F5] border border-[#E6DFD8] text-sm px-3 h-10 rounded-xl outline-none focus:border-[#E3B3AD]" />
      </div>
      <div className="flex gap-0.5 bg-[#F3E7B8] p-[3px] rounded-xl">
        {(['Dine In', 'Take Away'] as const).map(t => (
          <button key={t} onClick={() => setOrderType(t)} className={`flex-1 py-2 rounded-[9px] text-[13px] font-medium ${orderType === t ? 'bg-white text-[#3B3633]' : 'text-[#8A7330]'}`}>
            {t === 'Take Away' ? 'Bungkus' : 'Makan di sini'}
          </button>
        ))}
      </div>
      <button onClick={submit} className="w-full bg-white border-[1.5px] border-[#E3B3AD] text-[#94474A] font-semibold text-sm py-2.5 rounded-xl active:scale-95">+ Tambah ke pesanan</button>
    </div>
  );
}
