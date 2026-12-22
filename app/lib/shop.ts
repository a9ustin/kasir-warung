/**
 * Data toko untuk kartu cetak. Ganti di sini kalau ada yang berubah.
 * Link GoFood / ShopeeFood: tempel link toko (lebih pendek = QR lebih mudah di-scan).
 * Dikosongkan = QR-nya diganti tulisan "cari kami di ...".
 */
export const SHOP = {
  name: 'Kedai Bu Sabar',
  phoneDisplay: '0838 1101 4351',
  phoneIntl: '6283811014351',
  addressLines: ['Duwet Lor RT 02 RW 16', 'Baturetno'],
  gofoodUrl: 'https://gofood.link/a/xvUMZW5',
  shopeefoodUrl: 'https://spf.shopee.co.id/4Vf9QBYBFJ',
  /** Untuk pembeli langsung (offline): link langsung ke formulir ulasan Google Maps. */
  gmapsUrl: 'https://g.page/r/CTr-ydGxqukZEBM/review',
};

/** Alamat menu publik (dipakai di QR meja). Ganti kalau alamatnya berubah. */
export const MENU_URL = 'https://kedaibusabarmenu.vercel.app';

/** Jam buka (waktu Jakarta). Dipakai untuk label Buka/Tutup di menu publik. */
export const HOURS = { open: 7, close: 19 };

/** Alamat web yang namanya memuat "menu" atau "order" (misal kbs-menu.vercel.app) langsung menampilkan menu publik, bukan kasir. */
export const isMenuHost = (host: string | null | undefined) => /^[^.:]*(menu|order)/i.test(host ?? '');

export const waLink = () => `https://wa.me/${SHOP.phoneIntl}`;

export const REVIEW = {
  headline: ['Terima kasih sudah', 'sabar menunggu'],
  body: 'Kami masih terus belajar. Kesanmu di GoFood dan ShopeeFood bantu kami jadi lebih baik.',
  bodyMaps: 'Kami masih terus belajar. Kesanmu di Google Maps bantu kami jadi lebih baik.',
  fallback: `Cari "${SHOP.name}" di GoFood dan ShopeeFood`,
};

/** Lebar cetak printer 58 mm = 384 titik (203 dpi). */
export const PRINT_WIDTH_DOTS = 384;
