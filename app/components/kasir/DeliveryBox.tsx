'use client';
import { useEffect, useState } from 'react';
import type { CartApi } from '../../hooks/useCart';
import { getRecentAddresses } from '../../lib/delivery';
import type { ServiceMode } from '../../types';
import ModernInput from '../ModernInput';

const FEE_CHIPS = [5000, 10000, 15000];
const MODES: { id: ServiceMode; label: string; on: string }[] = [
  { id: 'DINE', label: '🍽️ Dine In', on: 'bg-green-600 border-green-600' },
  { id: 'DELIVERY', label: '🛵 Delivery', on: 'bg-teal-600 border-teal-600' },
  { id: 'PICKUP', label: '🛍️ Pick Up', on: 'bg-gray-800 border-gray-800' },
];

/** Pilih Dine In / Delivery / Pick Up. Delivery: alamat (boleh kosong) dan ongkir (kosong = gratis). */
export default function ServiceBox({ cart }: { cart: CartApi }) {
  const { serviceMode, setServiceMode, isDelivery, deliveryAddress, setDeliveryAddress, deliveryFee, setDeliveryFee } = cart;
  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => { if (isDelivery) setRecent(getRecentAddresses()); }, [isDelivery]);

  const chip = (active: boolean) =>
    `px-2.5 py-1.5 rounded-lg text-[11px] font-black border-2 transition-all ${active ? 'bg-teal-600 border-teal-600 text-white' : 'bg-white border-gray-200 text-gray-600'}`;

  return (
    <div className="mb-3">
      <div className="flex gap-1.5">
        {MODES.map(m => (
          <button key={m.id} onClick={() => setServiceMode(m.id)}
            className={`flex-1 py-2 rounded-2xl font-bold text-[11px] border-2 transition-all ${serviceMode === m.id ? `${m.on} text-white` : 'border-gray-200 text-gray-600 bg-white'}`}>
            {m.label}
          </button>
        ))}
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
