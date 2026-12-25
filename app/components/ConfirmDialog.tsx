import type { ConfirmState } from '../hooks/useConfirm';

export default function ConfirmDialog({ dialog, onClose }: { dialog: ConfirmState; onClose: () => void }) {
  if (!dialog.isOpen) return null;
  return (
    <div className="fixed inset-0 z-[100] bg-[#3B3633]/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white p-6 rounded-3xl shadow-2xl w-full max-w-sm border border-[#F0EAE3]">
        <h3 className="font-semibold text-xl mb-2">Konfirmasi</h3>
        <p className="text-[#5C5450] font-normal mb-6 text-sm">{dialog.message}</p>
        <div className="flex gap-3 justify-end">
          <button onClick={onClose} className="px-5 py-2.5 rounded-xl font-medium text-[#5C5450] bg-[#F1EBE5]">Batal</button>
          <button onClick={dialog.onConfirm} className="px-5 py-2.5 rounded-xl font-medium text-[#94474A] bg-[#F8ECEA] shadow-md">Ya, Lanjutkan</button>
        </div>
      </div>
    </div>
  );
}
