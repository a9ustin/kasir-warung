import AuthGate from './components/AuthGate';
import KasirApp from './components/KasirApp';

export default function Page() {
  return (
    <AuthGate>
      <KasirApp />
    </AuthGate>
  );
}
