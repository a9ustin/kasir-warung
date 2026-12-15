import { PRINT_WIDTH_DOTS } from './shop';
import type { Cv } from './card-render';

const FEED_CUT = [0x1d, 0x56, 0x42, 0x10];

/**
 * Ubah kanvas jadi perintah ESC/POS raster (GS v 0), dipotong per pita 96 baris
 * supaya buffer printer murah tidak kebanjiran. Lebar harus 384 titik (58 mm).
 */
export function canvasToEscpos(cv: Cv, threshold = 165): Uint8Array {
  const ctx = cv.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D tidak tersedia');
  const w = cv.width, h = cv.height;
  if (w !== PRINT_WIDTH_DOTS) throw new Error(`Lebar kartu ${w} != ${PRINT_WIDTH_DOTS}`);
  const wb = w / 8;
  const px = ctx.getImageData(0, 0, w, h).data;
  const BAND = 96;

  const parts: Uint8Array[] = [new Uint8Array([0x1b, 0x40, 0x1b, 0x61, 0x00])]; // INIT, rata kiri
  for (let y0 = 0; y0 < h; y0 += BAND) {
    const rows = Math.min(BAND, h - y0);
    const band = new Uint8Array(8 + wb * rows);
    band.set([0x1d, 0x76, 0x30, 0x00, wb & 255, wb >> 8, rows & 255, rows >> 8]);
    for (let r = 0; r < rows; r++) {
      for (let bx = 0; bx < wb; bx++) {
        let byte = 0;
        for (let bit = 0; bit < 8; bit++) {
          const i = ((y0 + r) * w + bx * 8 + bit) * 4;
          const a = px[i + 3] / 255;
          const lum = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) * a + 255 * (1 - a);
          if (lum < threshold) byte |= 0x80 >> bit;
        }
        band[8 + r * wb + bx] = byte;
      }
    }
    parts.push(band);
  }
  parts.push(new Uint8Array([0x0a, 0x0a, ...FEED_CUT]));

  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) { out.set(p, off); off += p.length; }
  return out;
}
