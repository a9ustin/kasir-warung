import { create as createQR } from 'qrcode';
import { REVIEW, SHOP, waLink } from './shop';

/** Kanvas minimal (HTMLCanvasElement atau kanvas lain yang kompatibel). */
export type Cv = { width: number; height: number; getContext(id: '2d'): CanvasRenderingContext2D | null };
export type Deps = {
  makeCanvas: (w: number, h: number) => Cv;
  /** Logo hitam-putih (public/logo-print.png). Kalau null, diganti lingkaran hitam. */
  logo: CanvasImageSource | null;
};

const SANS = 'Arial, Helvetica, "Liberation Sans", sans-serif';
const SERIF = 'Georgia, "Noto Serif", "DejaVu Serif", serif';
type Ctx = CanvasRenderingContext2D;

function begin(c: Cv): Ctx {
  const x = c.getContext('2d');
  if (!x) throw new Error('Canvas 2D tidak tersedia');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#000'; x.strokeStyle = '#000';
  x.textBaseline = 'alphabetic'; x.textAlign = 'center';
  return x;
}

function fit(x: Ctx, text: string, maxW: number, size: number, weight: string, family: string, min = 12) {
  let s = size;
  for (; s > min; s--) {
    x.font = `${weight} ${s}px ${family}`;
    if (x.measureText(text).width <= maxW) break;
  }
  x.font = `${weight} ${s}px ${family}`;
  return s;
}

function wrap(x: Ctx, text: string, maxW: number): string[] {
  const lines: string[] = [];
  let cur = '';
  for (const w of text.split(' ')) {
    const t = cur ? `${cur} ${w}` : w;
    if (x.measureText(t).width <= maxW || !cur) cur = t;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}

function roundRectPath(x: Ctx, px: number, py: number, w: number, h: number, r: number) {
  x.beginPath();
  x.moveTo(px + r, py);
  x.arcTo(px + w, py, px + w, py + h, r);
  x.arcTo(px + w, py + h, px, py + h, r);
  x.arcTo(px, py + h, px, py, r);
  x.arcTo(px, py, px + w, py, r);
  x.closePath();
}

function border(x: Ctx, w: number, h: number) {
  x.lineWidth = 3;
  roundRectPath(x, 7, 7, w - 14, h - 14, 22);
  x.stroke();
}

function drawLogo(x: Ctx, d: Deps, cx: number, cy: number, size: number) {
  if (d.logo) x.drawImage(d.logo, cx - size / 2, cy - size / 2, size, size);
  else { x.beginPath(); x.arc(cx, cy, size / 2, 0, Math.PI * 2); x.fill(); }
}

function drawStar(x: Ctx, cx: number, cy: number, r: number) {
  x.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.42;
    const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
    if (i === 0) x.moveTo(px, py); else x.lineTo(px, py);
  }
  x.closePath(); x.fill();
}

type Matrix = { size: number; get(r: number, c: number): number };

/** Gambar QR di kotak `box` px (diratakan ke tengah, skala bilangan bulat supaya tajam). Return ukuran yang terpakai. */
const qrMatrix = (text: string, level: 'L' | 'M' = 'M') =>
  createQR(text, { errorCorrectionLevel: level }).modules as unknown as Matrix;

function drawQR(x: Ctx, text: string, ox: number, oy: number, box: number, level: 'L' | 'M' = 'M', forceScale?: number) {
  const m = qrMatrix(text, level);
  const quiet = 2;
  const total = m.size + quiet * 2;
  const scale = forceScale ?? Math.max(2, Math.floor(box / total));
  const px = scale * total;
  const sx = ox + Math.floor((box - px) / 2);
  x.fillStyle = '#fff'; x.fillRect(sx, oy, px, px);
  x.fillStyle = '#000';
  for (let r = 0; r < m.size; r++)
    for (let c = 0; c < m.size; c++)
      if (m.get(r, c)) x.fillRect(sx + (c + quiet) * scale, oy + (r + quiet) * scale, scale, scale);
  return px;
}

/** Kartu kontak, mendatar 90 x 48 mm (720 x 384 titik). */
export function renderContactCard(d: Deps): Cv {
  const W = 720, H = 384;
  const c = d.makeCanvas(W, H);
  const x = begin(c);
  border(x, W, H);

  // kiri: logo + nama
  drawLogo(x, d, 120, 140, 108);
  fit(x, SHOP.name, 206, 30, 'bold', SERIF);
  x.fillText(SHOP.name, 120, 252);

  // pemisah putus-putus
  x.save(); x.lineWidth = 2; x.setLineDash([6, 6]);
  x.beginPath(); x.moveTo(238, 44); x.lineTo(238, H - 44); x.stroke(); x.restore();

  // tengah: ajakan + nomor besar + alamat
  fit(x, 'Order via WhatsApp', 290, 24, 'bold', SANS, 16);
  x.fillText('Order via WhatsApp', 395, 118);
  fit(x, SHOP.phoneDisplay, 282, 46, 'bold', SANS, 24);
  x.fillText(SHOP.phoneDisplay, 395, 180);
  x.font = `20px ${SANS}`;
  SHOP.addressLines.forEach((l, i) => x.fillText(l, 395, 236 + i * 26));

  // kanan: QR WhatsApp
  drawQR(x, waLink(), 552, 78, 148, 'L');
  x.font = `bold 17px ${SANS}`;
  x.fillText('Scan untuk', 626, 254);
  x.fillText('chat WhatsApp', 626, 275);
  return c;
}

/** Kartu ulasan, tegak lebar 48 mm (384 titik), tinggi menyesuaikan isi. */
export function renderReviewCard(d: Deps, kind: 'online' | 'maps' = 'online'): Cv {
  const W = 384;
  const tmp = d.makeCanvas(W, 1100);
  const x = begin(tmp);

  let y = 26;
  drawLogo(x, d, W / 2, y + 36, 72);
  y += 72;

  x.fillStyle = '#000';
  REVIEW.headline.forEach((line, i) => {
    fit(x, line, 340, 25, 'bold', SERIF);
    x.fillText(line, W / 2, y + 38 + i * 32);
  });
  y += 38 + 32;

  x.font = `21px ${SANS}`;
  const lines = wrap(x, kind === 'maps' ? REVIEW.bodyMaps : REVIEW.body, 336);
  y += 40;
  lines.forEach((l, i) => x.fillText(l, W / 2, y + i * 29));
  y += (lines.length - 1) * 29;

  y += 34;
  for (let i = 0; i < 5; i++) drawStar(x, W / 2 + (i - 2) * 36, y, 13);
  y += 13 + 22;

  const links: { label: string; url: string }[] = [];
  if (kind === 'maps') {
    if (SHOP.gmapsUrl) links.push({ label: 'Google Maps', url: SHOP.gmapsUrl });
  } else {
    if (SHOP.gofoodUrl) links.push({ label: 'GoFood', url: SHOP.gofoodUrl });
    if (SHOP.shopeefoodUrl) links.push({ label: 'ShopeeFood', url: SHOP.shopeefoodUrl });
  }

  if (links.length === 0) {
    x.font = `bold 21px ${SANS}`;
    wrap(x, kind === 'maps' ? `Cari "${SHOP.name}" di Google Maps` : REVIEW.fallback, 330).forEach((l, i) => x.fillText(l, W / 2, y + 28 + i * 28));
    y += 28 + 28;
  } else {
    const box = links.length === 2 ? 170 : 210;
    // skala sama untuk semua QR supaya ukuran modul & kotaknya seragam
    const scale = Math.max(2, Math.min(...links.map(l => Math.floor(box / (qrMatrix(l.url).size + 4)))));
    const xs = links.length === 2 ? [20, W - 20 - box] : [(W - box) / 2];
    links.forEach((lk, i) => {
      drawQR(x, lk.url, xs[i], y, box, 'M', scale);
      x.font = `bold 22px ${SANS}`;
      x.fillText(lk.label, xs[i] + box / 2, y + box + 28);
    });
    y += box + 28;
  }

  y += 38;
  x.font = `bold 20px ${SERIF}`;
  x.fillText(SHOP.name, W / 2, y);

  const H = Math.ceil(y + 28);
  const out = d.makeCanvas(W, H);
  const o = begin(out);
  o.drawImage(tmp as unknown as CanvasImageSource, 0, 0);
  border(o, W, H);
  return out;
}

/** Tambah ruang putih di atas/bawah supaya potongan/sobekan tidak mengenai garis kartu. */
export function padCanvas(d: Deps, src: Cv, top: number, bottom: number): Cv {
  const out = d.makeCanvas(src.width, src.height + top + bottom);
  const o = begin(out);
  o.drawImage(src as unknown as CanvasImageSource, 0, top);
  return out;
}

/** Putar 90 derajat searah jarum jam (untuk kartu mendatar: dicetak memanjang di kertas). */
export function rotateCW(d: Deps, src: Cv): Cv {
  const out = d.makeCanvas(src.height, src.width);
  const o = begin(out);
  o.translate(src.height, 0);
  o.rotate(Math.PI / 2);
  o.drawImage(src as unknown as CanvasImageSource, 0, 0);
  return out;
}
