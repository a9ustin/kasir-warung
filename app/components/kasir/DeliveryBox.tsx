'use client';
import { useEffect, useState } from 'react';
import type { CartApi } from '../../hooks/useCart';
import { getRecentAddresses } from '../../lib/delivery';
import type { ServiceMode } from '../../types';
import ModernInput from '../ModernInput';

const FEE_CHIPS = [5000, 10000, 15000];
const MODES: { id: ServiceMode; label: string; on: string }[] = [
  { id: 'DINE', label: '🍽️ Dine In', on: 'bg-[#E1EEE2] border-[#9CC8A3]' },
  { id: 'DELIVERY', label: '🛵 Delivery', on: 'bg-[#E0EAF5] border-[#9DB8DA]' },
  { id: 'PICKUP', label: '🛍️ Pick Up', on: 'bg-[#F6E6E3] border-[#E3B3AD]' },
];

/** Pilih Dine In / Delivery / Pick Up. Delivery: alamat (boleh kosong) dan ongkir (kosong = gratis). */
export default function ServiceBox({ cart }: { cart: CartApi }) {
  const { serviceMode, setServiceMode, isDelivery, deliveryAddress, setDeliveryAddress, deliveryFee, setDeliveryFee } = cart;
  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => { if (isDelivery) setRecent(getRecentAddresses()); }, [isDelivery]);

  const chip = (active: boolean) =>
    `px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-all ${active ? 'bg-[#E0EAF5] border-[#9DB8DA] text-[#33567D]' : 'bg-white border-[#EEE7E0] text-[#5C5450]'}`;

  return (
    <div className="mb-3">
      <div className="flex gap-1.5">
        {MODES.map(m => (
          <button key={m.id} onClick={() => setServiceMode(m.id)}
            className={`flex-1 py-2 rounded-2xl font-medium text-[11px] border transition-all ${serviceMode === m.id ? `${m.on} text-[#3B3633]` : 'border-[#EEE7E0] text-[#5C5450] bg-white'}`}>
            {m.label}
          </button>
        ))}
      </div>

      {isDelivery && (
        <div className="mt-2 p-3 rounded-2xl bg-[#E0EAF5] border border-[#C9D9EE]">
          <p className="text-[10px] font-semibold text-[#33567D] uppercase tracking-wider mb-1.5">Alamat / tujuan antar <span className="font-medium normal-case text-[#33567D]">(boleh kosong)</span></p>
          <ModernInput placeholder="Contoh: SD 4, Jl. Mawar 3" className="mb-2 text-sm" value={deliveryAddress} onChange={e => setDeliveryAddress(e.target.value)} />
          {recent.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {recent.map(a => <button key={a} onClick={() => setDeliveryAddress(a)} className={chip(deliveryAddress === a)}>{a}</button>)}
            </div>
          )}

          <p className="text-[10px] font-semibold text-[#33567D] uppercase tracking-wider mb-1.5">Ongkir <span className="font-medium normal-case text-[#33567D]">(kosong = gratis)</span></p>
          <div className="flex flex-wrap gap-1.5 mb-2">
            <button onClick={() => setDeliveryFee('')} className={chip(!deliveryFee)}>Gratis</button>
            {FEE_CHIPS.map(f => (
              <button key={f} onClick={() => setDeliveryFee(String(f))} className={chip(deliveryFee === String(f))}>{f / 1000}rb</button>
            ))}
          </div>
          <input type="number" inputMode="numeric" placeholder="Nominal lain..." value={deliveryFee} onChange={e => setDeliveryFee(e.target.value)}
            className="w-full bg-white border border-[#C9D9EE] focus:border-[#9DB8DA] rounded-xl p-2.5 text-sm font-medium outline-none" />
        </div>
      )}
    </div>
  );
}
