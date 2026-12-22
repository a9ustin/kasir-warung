import type { Metadata } from 'next';
import { headers } from 'next/headers';
import AuthGate from './components/AuthGate';
import KasirApp from './components/KasirApp';
import { isMenuHost } from './lib/shop';
import PublicMenu from './menu/PublicMenu';

/** Alamat web yang namanya memuat "menu" / "order" (kbs-menu.vercel.app) menampilkan menu publik; alamat kasir tetap seperti biasa. */
export async function generateMetadata(): Promise<Metadata> {
  if (isMenuHost((await headers()).get('host'))) {
    return { title: 'Menu · Kedai Bu Sabar', description: 'Daftar menu Kedai Bu Sabar, Duwet Lor, Baturetno.' };
  }
  return {};
}

export default async function Page() {
  if (isMenuHost((await headers()).get('host'))) return <PublicMenu />;
  return (
    <AuthGate>
      <KasirApp />
    </AuthGate>
  );
}
