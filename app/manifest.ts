import type { MetadataRoute } from 'next';
import { headers } from 'next/headers';
import { isMenuHost } from './lib/shop';

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  // Alamat menu publik: display "browser" = Chrome tidak menawarkan "Install". Hanya alamat kasir yang bisa di-install.
  if (isMenuHost((await headers()).get('host'))) {
    return {
      name: 'Kedai Bu Sabar',
      short_name: 'Kedai Bu Sabar',
      start_url: '/',
      display: 'browser',
      background_color: '#FAF9F6',
      theme_color: '#ffffff',
      lang: 'id',
      icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' }],
    };
  }
  return {
    id: '/',
    name: 'Kasir Kedai Bu Sabar',
    short_name: 'Kasir KBS',
    description: 'Aplikasi kasir Kedai Bu Sabar',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#FAF9F6',
    theme_color: '#ea580c',
    lang: 'id',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
