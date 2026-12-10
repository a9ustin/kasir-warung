export default function Toasts({ printStatus, toast }: { printStatus: string | null; toast: string | null }) {
  return (
    <>
      {printStatus && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 bg-blue-600 text-white px-5 py-2.5 rounded-full shadow-xl z-[101] flex items-center gap-2 text-sm font-bold">
          <span className="animate-pulse">🖨️</span> {printStatus}
        </div>
      )}
      {toast && (
        <div className="fixed bottom-20 xl:bottom-6 left-1/2 -translate-x-1/2 bg-gray-900 text-white px-5 py-2.5 rounded-full shadow-xl z-[100] text-sm font-bold animate-bounce">
          {toast}
        </div>
      )}
    </>
  );
}
