import type { Metadata } from 'next';
import PublicMenu from './PublicMenu';

export const metadata: Metadata = {
  title: 'Menu · Kedai Bu Sabar',
  description: 'Daftar menu Kedai Bu Sabar, Duwet Lor, Baturetno.',
};

export default function Page() {
  return <PublicMenu />;
}
