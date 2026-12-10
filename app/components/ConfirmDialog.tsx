import type { ConfirmState } from '../hooks/useConfirm';

export default function ConfirmDialog({ dialog, onClose }: { dialog: ConfirmState; onClose: () => void }) {
  if (!dialog.isOpen) return null;
  return (
    <div className="fixed inset-0 z-[100] bg-gray-900/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white p-6 rounded-3xl shadow-2xl w-full max-w-sm border border-gray-100">
        <h3 className="font-black text-xl mb-2">Konfirmasi</h3>
        <p className="text-gray-600 font-medium mb-6 text-sm">{dialog.message}</p>
        <div className="flex gap-3 justify-end">
          <button onClick={onClose} className="px-5 py-2.5 rounded-xl font-bold text-gray-600 bg-gray-100">Batal</button>
          <button onClick={dialog.onConfirm} className="px-5 py-2.5 rounded-xl font-bold text-white bg-red-600 shadow-md">Ya, Lanjutkan</button>
        </div>
      </div>
    </div>
  );
}
