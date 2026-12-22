import type { Metadata } from 'next';
import AuthGate from '../components/AuthGate';
import QrSheet from './QrSheet';

export const metadata: Metadata = { title: 'Cetak QR Meja · Kedai Bu Sabar', robots: { index: false } };

export default function Page() {
  return (
    <AuthGate>
      <QrSheet />
    </AuthGate>
  );
}
