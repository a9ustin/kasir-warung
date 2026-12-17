'use client';
import { useEffect, useState } from 'react';
import type { CartApi } from '../../hooks/useCart';
import { getRecentAddresses } from '../../lib/delivery';
import ModernInput from '../ModernInput';

const FEE_CHIPS = [5000, 10000, 15000];

/** Pilih Diambil / Diantar. Kalau diantar: alamat (boleh kosong) dan ongkir (boleh kosong = gratis). */
export default function DeliveryBox({ cart }: { cart: CartApi }) {
  const { isDelivery, setIsDelivery, deliveryAddress, setDeliveryAddress, deliveryFee, setDeliveryFee } = cart;
  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => { if (isDelivery) setRecent(getRecentAddresses()); }, [isDelivery]);

  const chip = (active: boolean) =>
    `px-2.5 py-1.5 rounded-lg text-[11px] font-black border-2 transition-all ${active ? 'bg-teal-600 border-teal-600 text-white' : 'bg-white border-gray-200 text-gray-600'}`;

  return (
    <div className="mb-3">
      <div className="flex gap-2">
        <button onClick={() => setIsDelivery(false)} className={`flex-1 py-2 rounded-2xl font-bold text-xs border-2 transition-all ${!isDelivery ? 'bg-gray-800 border-gray-800 text-white' : 'border-gray-200 text-gray-600 bg-white'}`}>🛍️ Diambil</button>
        <button onClick={() => setIsDelivery(true)} className={`flex-1 py-2 rounded-2xl font-bold text-xs border-2 transition-all ${isDelivery ? 'bg-teal-600 border-teal-600 text-white' : 'border-gray-200 text-gray-600 bg-white'}`}>🛵 Diantar</button>
      </div>

      {isDelivery && (
        <div className="mt-2 p-3 rounded-2xl bg-teal-50 border border-teal-100">
          <p className="text-[10px] font-black text-teal-700 uppercase tracking-wider mb-1.5">Alamat / tujuan antar <span className="font-bold normal-case text-teal-500">(boleh kosong)</span></p>
          <ModernInput placeholder="Contoh: SD 4, Jl. Mawar 3" className="mb-2 text-sm" value={deliveryAddress} onChange={e => setDeliveryAddress(e.target.value)} />
          {recent.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {recent.map(a => <button key={a} onClick={() => setDeliveryAddress(a)} className={chip(deliveryAddress === a)}>{a}</button>)}
            </div>
          )}

          <p className="text-[10px] font-black text-teal-700 uppercase tracking-wider mb-1.5">Ongkir <span className="font-bold normal-case text-teal-500">(kosong = gratis)</span></p>
          <div className="flex flex-wrap gap-1.5 mb-2">
            <button onClick={() => setDeliveryFee('')} className={chip(!deliveryFee)}>Gratis</button>
            {FEE_CHIPS.map(f => (
              <button key={f} onClick={() => setDeliveryFee(String(f))} className={chip(deliveryFee === String(f))}>{f / 1000}rb</button>
            ))}
          </div>
          <input type="number" inputMode="numeric" placeholder="Nominal lain..." value={deliveryFee} onChange={e => setDeliveryFee(e.target.value)}
            className="w-full bg-white border-2 border-teal-100 focus:border-teal-400 rounded-xl p-2.5 text-sm font-bold outline-none" />
        </div>
      )}
    </div>
  );
}
