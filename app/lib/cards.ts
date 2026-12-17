import { padCanvas, renderContactCard, renderReviewCard, rotateCW, type Cv, type Deps } from './card-render';
import { canvasToEscpos } from './raster';

/** review = GoFood & ShopeeFood (pembeli online), maps = Google Maps (pembeli langsung). */
export type CardKind = 'contact' | 'review' | 'maps' | 'both';
export type CardJob = { escpos: Uint8Array; html: string };

let logoPromise: Promise<HTMLImageElement | null> | null = null;
const loadLogo = () =>
  (logoPromise ??= new Promise(res => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = '/logo-print.png';
  }));

async function deps(): Promise<Deps> {
  return {
    makeCanvas: (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; },
    logo: await loadLogo(),
  };
}

const toUrl = (c: Cv) => (c as HTMLCanvasElement).toDataURL('image/png');

/** Pratinjau: kartu kontak dalam posisi mendatar (cara dibacanya), kartu ulasan tegak. */
export async function renderPreviews() {
  const d = await deps();
  return { contact: toUrl(renderContactCard(d)), review: toUrl(renderReviewCard(d)), maps: toUrl(renderReviewCard(d, 'maps')) };
}

/** Siapkan data cetak: bytes untuk printer Bluetooth + HTML untuk print laptop. */
export async function buildCardJob(kind: CardKind): Promise<CardJob> {
  const d = await deps();
  const canvases: Cv[] = [];
  // ruang putih ±3 mm di atas dan ±8 mm di bawah, supaya potongan jatuh di luar garis kartu
  const pad = (c: Cv) => padCanvas(d, c, 24, 64);
  if (kind === 'contact' || kind === 'both') canvases.push(pad(rotateCW(d, renderContactCard(d))));
  if (kind === 'review' || kind === 'both') canvases.push(pad(renderReviewCard(d)));
  if (kind === 'maps') canvases.push(pad(renderReviewCard(d, 'maps')));

  const bytes = canvases.map(c => canvasToEscpos(c));
  const escpos = new Uint8Array(bytes.reduce((n, b) => n + b.length, 0));
  let off = 0;
  for (const b of bytes) { escpos.set(b, off); off += b.length; }

  const html = canvases
    .map(c => `<div style="page-break-before:always"><img src="${toUrl(c)}" style="width:48mm;display:block;margin:4mm auto 0"></div>`)
    .join('');
  return { escpos, html };
}
