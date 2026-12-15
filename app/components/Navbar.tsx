import type { Tab } from '../types';

const TABS: { id: Tab; label: string }[] = [
  { id: 'KASIR', label: '🛒 Order' },
  { id: 'TRACKER', label: '🍳 Dapur' },
  { id: 'REKAP', label: '📈 Rekap' },
  { id: 'MASTER', label: '⚙️ Menu' },
];

export default function Navbar({ activeTab, onSwitch, onOpenCards }: { activeTab: Tab; onSwitch: (t: Tab) => void; onOpenCards: () => void }) {
  return (
    <div className="bg-white/90 backdrop-blur-md sticky top-0 z-40 px-4 py-3 border-b border-gray-100 shadow-sm">
      <div className="flex items-center justify-between gap-3 max-w-7xl mx-auto">
        <h1 className="font-extrabold text-xl tracking-tighter shrink-0 cursor-pointer" onClick={() => onSwitch('KASIR')}>
          Warung<span className="text-orange-600">Kasir</span>
        </h1>
        <div className="flex gap-1.5 bg-gray-100 p-1 rounded-2xl overflow-x-auto hide-scrollbar">
          {TABS.map(t => (
            <button key={t.id} onClick={() => onSwitch(t.id)} className={`font-bold px-3 py-2 rounded-xl transition-all whitespace-nowrap text-xs md:text-sm ${activeTab === t.id ? 'bg-orange-600 text-white shadow-sm' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
              {t.label}
            </button>
          ))}
        </div>
        <button onClick={onOpenCards} title="Cetak kartu kontak / ulasan" aria-label="Cetak kartu" className="shrink-0 w-10 h-10 rounded-2xl bg-gray-100 hover:bg-gray-200 text-lg flex items-center justify-center">🎴</button>
      </div>
    </div>
  );
}
