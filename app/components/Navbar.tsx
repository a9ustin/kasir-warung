import type { Tab } from '../types';

const TABS: { id: Tab; label: string }[] = [
  { id: 'KASIR', label: '🛒 Order' },
  { id: 'MASUK', label: '📥 Masuk' },
  { id: 'TRACKER', label: '🍳 Dapur' },
  { id: 'REKAP', label: '📈 Rekap' },
  { id: 'MASTER', label: '⚙️ Menu' },
];

export default function Navbar({ activeTab, onSwitch, onOpenCards, badges = {} }: { activeTab: Tab; onSwitch: (t: Tab) => void; onOpenCards: () => void; badges?: Partial<Record<Tab, number>> }) {
  return (
    <div className="bg-white/90 backdrop-blur-md sticky top-0 z-40 px-4 py-3 border-b border-[#F0EAE3] shadow-sm">
      <div className="flex items-center justify-between gap-3 max-w-7xl mx-auto">
        <h1 className="font-extrabold text-xl tracking-tighter shrink-0 cursor-pointer" onClick={() => onSwitch('KASIR')}>
          Warung<span className="text-[#94474A]">Kasir</span>
        </h1>
        <div className="flex gap-1.5 bg-[#F1EBE5] p-1 rounded-2xl overflow-x-auto hide-scrollbar">
          {TABS.map(t => (
            <button key={t.id} onClick={() => onSwitch(t.id)} className={`font-medium px-3 py-2 rounded-full transition-all whitespace-nowrap text-xs md:text-sm ${activeTab === t.id ? 'bg-[#F0C9C4] text-[#4A2020]' : 'bg-[#F6F1EC] text-[#766E68] hover:bg-[#EFE9E3]'}`}>
              {t.label}{!!badges[t.id] && <span className="ml-1.5 inline-block min-w-5 text-center text-[11px] leading-5 font-semibold bg-[#F0C9C4] text-[#4A2020] rounded-full px-1.5">{badges[t.id]}</span>}
            </button>
          ))}
        </div>
        <button onClick={onOpenCards} title="Cetak kartu kontak / ulasan" aria-label="Cetak kartu" className="shrink-0 w-10 h-10 rounded-2xl bg-[#F1EBE5] hover:bg-[#EFE9E3] text-lg flex items-center justify-center">🎴</button>
      </div>
    </div>
  );
}
