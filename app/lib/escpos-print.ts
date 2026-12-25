/// <reference types="@types/web-bluetooth" />

export type PrintData = {
  created_at: string;
  customer_name: string;
  payment_method: string;
  order_note?: string;
  items: { name: string; qty: number | string; price: number; orderType: string; note?: string }[];
  total: number;
  cash_given?: number;
  /** DP yang sudah dibayar (opsional). */
  dp_amount?: number;
  dp_method?: string | null;
  /** Jadwal ambil (opsional). */
  pickup_at?: string | null;
  /** Pengantaran (opsional). `total` sudah termasuk ongkir. */
  is_delivery?: boolean;
  delivery_address?: string | null;
  delivery_fee?: number;
  is_dine_in?: boolean;
  /** Nomor antrean (opsional). */
  queue_no?: number | null;
};

const rp = (n: number) => `Rp ${n.toLocaleString('id-ID')}`;

const fmtTanggal = (iso: string) =>
  new Date(iso).toLocaleString('id-ID', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

const fmtAmbil = (iso: string) => {
  const d = new Date(iso);
  const hari = d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });
  return `${hari} ${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`;
};

/** Tipe pesanan untuk dicetak di nota. */
const serviceOf = (d: PrintData): 'Dine In' | 'Delivery' | 'Pick Up' =>
  d.is_dine_in ? 'Dine In' : d.is_delivery ? 'Delivery' : 'Pick Up';

/** Ongkir yang ikut di total (0 kalau diambil / gratis). */
const feeOf = (d: PrintData) => (d.is_delivery ? Math.min(Math.max(d.delivery_fee ?? 0, 0), d.total) : 0);

// ------------------------------------------------------------
// Baris ringkasan pembayaran (dipakai ESC/POS & HTML supaya sama)
// ------------------------------------------------------------
type SummaryRow = { label: string; value: string; bold?: boolean };

function paymentRows(data: PrintData): SummaryRow[] {
  const rows: SummaryRow[] = [];
  const isDP = data.payment_method === 'DP';
  const dp = Math.min(Math.max(data.dp_amount ?? 0, 0), data.total);
  const hasDp = dp > 0 && data.payment_method !== 'Belum Bayar';
  const due = hasDp ? data.total - dp : data.total;

  if (hasDp) {
    rows.push({ label: `DP (${data.dp_method || 'Cash'})`, value: rp(dp) });
    rows.push({ label: isDP ? 'SISA BAYAR' : 'Sisa dilunasi', value: rp(due), bold: true });
  }
  if (data.payment_method === 'Cash' && (data.cash_given ?? 0) > 0) {
    rows.push({ label: 'Tunai', value: rp(data.cash_given!) });
    rows.push({ label: 'Kembali', value: rp(Math.max(0, data.cash_given! - due)), bold: true });
  }
  return rows;
}

// ============================================================
// ESC/POS — untuk Web Bluetooth (HP Android)
// SEMUA teks pakai ukuran font yang sama (tidak ada GS ! besar),
// jadi lebar 32 kolom selalu pas dan tidak ada baris yang "meledak".
// ============================================================
const ESC = 0x1b;
const GS = 0x1d;
const cmd = {
  INIT:         [ESC, 0x40],
  ALIGN_LEFT:   [ESC, 0x61, 0x00],
  ALIGN_CENTER: [ESC, 0x61, 0x01],
  BOLD_ON:      [ESC, 0x45, 0x01],
  BOLD_OFF:     [ESC, 0x45, 0x00],
  FONT_NORMAL:  [GS, 0x21, 0x00], // selalu ukuran normal
  FEED_CUT:     [GS, 0x56, 0x42, 0x10],
  LF:           [0x0a],
};

function bytes(...chunks: (number[] | Uint8Array | string)[]): Uint8Array {
  const encoder = new TextEncoder();
  const parts: Uint8Array[] = chunks.map(c => {
    if (typeof c === 'string') return encoder.encode(c);
    if (c instanceof Uint8Array) return c;
    return new Uint8Array(c);
  });
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) { out.set(p, off); off += p.length; }
  return out;
}

const COL = 32;
const LINE = '-'.repeat(COL) + '\n';

function padRow(left: string, right: string): string {
  const gap = COL - left.length - right.length;
  return left + (gap > 0 ? ' '.repeat(gap) : ' ') + right;
}

function wrapText(text: string, maxLen = COL): string[] {
  const lines: string[] = [];
  let cur = '';
  for (const raw of text.split(' ')) {
    let w = raw;
    // kata yang lebih panjang dari 1 baris dipotong per baris (bukan dibuang)
    while (w.length > maxLen) {
      if (cur) { lines.push(cur); cur = ''; }
      lines.push(w.slice(0, maxLen));
      w = w.slice(maxLen);
    }
    if (!w) continue;
    if ((cur + (cur ? ' ' : '') + w).length <= maxLen) cur += (cur ? ' ' : '') + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [''];
}

export function buildReceipt(data: PrintData): Uint8Array {
  const chunks: (number[] | string)[] = [];
  const add = (...c: (number[] | string)[]) => chunks.push(...c);

  add(cmd.INIT, cmd.FONT_NORMAL, cmd.BOLD_OFF);
  add(cmd.ALIGN_CENTER, cmd.BOLD_ON);
  add('KEDAI BU SABAR\n');
  add(cmd.BOLD_OFF);
  add('Duwet Lor RT 02 RW 16 Baturetno\n');
  add('083811014351\n');
  add(LINE);

  add(cmd.ALIGN_LEFT);
  if (data.queue_no) add(cmd.BOLD_ON, `No   : #${data.queue_no}\n`, cmd.BOLD_OFF);
  add(`Tgl  : ${fmtTanggal(data.created_at)}\n`);
  add(`Nama : ${data.customer_name}\n`);
  if (data.order_note) add(`Ket  : ${data.order_note}\n`);
  const svc = serviceOf(data);
  add(cmd.BOLD_ON, `Tipe : ${svc}\n`, cmd.BOLD_OFF);
  if (svc === 'Delivery') {
    if (data.pickup_at) add(cmd.BOLD_ON, `Antar: ${fmtAmbil(data.pickup_at)}\n`, cmd.BOLD_OFF);
    if (data.delivery_address) for (const l of wrapText(`Alamat: ${data.delivery_address}`, COL)) add(l + '\n');
  } else if (svc === 'Pick Up' && data.pickup_at) add(cmd.BOLD_ON, `Ambil: ${fmtAmbil(data.pickup_at)}\n`, cmd.BOLD_OFF);
  add(LINE);

  for (const item of data.items) {
    const qty = Number(item.qty) || 1;
    const lines = wrapText(item.name, COL - 2);
    add(cmd.BOLD_ON, lines[0] + '\n', cmd.BOLD_OFF);
    for (let i = 1; i < lines.length; i++) add('  ' + lines[i] + '\n');
    if (item.note) add(`  *${item.note}*\n`);
    add(padRow(`  ${qty} x ${item.price.toLocaleString('id-ID')}`, rp(qty * item.price)) + '\n');
  }

  add(LINE);
  const fee = feeOf(data);
  if (fee > 0) {
    add(padRow('Subtotal', rp(data.total - fee)) + '\n');
    add(padRow('Ongkir', rp(fee)) + '\n');
  }
  add(cmd.BOLD_ON, padRow('TOTAL', rp(data.total)) + '\n', cmd.BOLD_OFF);

  const rows = paymentRows(data);
  if (rows.length) {
    add(LINE);
    for (const r of rows) {
      if (r.bold) add(cmd.BOLD_ON, padRow(r.label, r.value) + '\n', cmd.BOLD_OFF);
      else add(padRow(r.label, r.value) + '\n');
    }
  }

  add(cmd.ALIGN_CENTER);
  if (data.payment_method === 'DP') add(cmd.LF, cmd.BOLD_ON, '** BELUM LUNAS **\n', cmd.BOLD_OFF);
  add(cmd.LF, cmd.BOLD_ON, 'Terima Kasih!\n', cmd.BOLD_OFF);
  add(cmd.LF, cmd.LF);
  add(cmd.FONT_NORMAL, cmd.ALIGN_LEFT, cmd.FEED_CUT);
  return bytes(...chunks);
}

// ============================================================
// Web Bluetooth — HP Android Chrome
// ============================================================
const FALLBACK_SERVICES = [
  '000018f0-0000-1000-8000-00805f9b34fb',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
  '0000ff00-0000-1000-8000-00805f9b34fb',
];
const FALLBACK_CHARS = [
  '00002af1-0000-1000-8000-00805f9b34fb',
  '49535343-8841-43f4-a8d4-ecbe34729bb3',
  'bef8d6c9-9c21-4c9e-b632-bd58c1009f9f',
  '0000ff01-0000-1000-8000-00805f9b34fb',
];

let cachedDevice: BluetoothDevice | null = null;
let cachedChar: BluetoothRemoteGATTCharacteristic | null = null;
const PRINTER_KEY = 'lastPrinterId';

/** Sambung ke perangkat lalu cari karakteristik tulis milik printer. */
async function findChar(device: BluetoothDevice): Promise<BluetoothRemoteGATTCharacteristic> {
  const server = await device.gatt!.connect();
  for (const svcUUID of FALLBACK_SERVICES) {
    try {
      const service = await server.getPrimaryService(svcUUID);
      for (const charUUID of FALLBACK_CHARS) {
        try {
          const ch = await service.getCharacteristic(charUUID);
          if (ch.properties.write || ch.properties.writeWithoutResponse) return ch;
        } catch { /* lanjut */ }
      }
    } catch { /* lanjut */ }
  }
  throw new Error('Printer tidak ditemukan. Pastikan printer ON dan Bluetooth aktif.');
}

function remember(device: BluetoothDevice, ch: BluetoothRemoteGATTCharacteristic) {
  cachedDevice = device;
  cachedChar = ch;
  try { localStorage.setItem(PRINTER_KEY, device.id); } catch { /* abaikan */ }
  device.addEventListener('gattserverdisconnected', () => { cachedDevice = null; cachedChar = null; });
}

const withTimeout = <T,>(p: Promise<T>, ms: number) =>
  Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

async function getCharacteristic(): Promise<BluetoothRemoteGATTCharacteristic> {
  if (cachedChar && cachedDevice?.gatt?.connected) return cachedChar;

  // 1) Coba sambung otomatis ke printer yang terakhir dipakai (tanpa popup), kalau Chrome mendukung.
  //    Kalau gagal / tidak didukung, lanjut ke popup seperti biasa.
  const bt = navigator.bluetooth as unknown as { getDevices?: () => Promise<BluetoothDevice[]> };
  let lastId: string | null = null;
  try { lastId = localStorage.getItem(PRINTER_KEY); } catch { /* abaikan */ }
  if (lastId && typeof bt.getDevices === 'function') {
    try {
      const dev = (await bt.getDevices()).find(d => d.id === lastId);
      if (dev) {
        try {
          const ch = await withTimeout(findChar(dev), 6000);
          remember(dev, ch);
          return ch;
        } catch { try { dev.gatt?.disconnect(); } catch { /* abaikan */ } }
      }
    } catch { /* lanjut ke popup */ }
  }

  // 2) Popup pilih printer (cara lama)
  const device = await navigator.bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: FALLBACK_SERVICES,
  });
  const ch = await findChar(device);
  remember(device, ch);
  return ch;
}

async function writeInChunks(char: BluetoothRemoteGATTCharacteristic, data: Uint8Array) {
  const CHUNK = 512;
  for (let i = 0; i < data.length; i += CHUNK) {
    await char.writeValue(data.slice(i, i + CHUNK));
    await new Promise(r => setTimeout(r, 30));
  }
}

/** Tambahan yang dicetak setelah nota (mis. kartu ulasan): bytes untuk Bluetooth, HTML untuk laptop. */
export type PrintExtras = { escpos: Uint8Array; html: string };

const concat = (a: Uint8Array, b?: Uint8Array) => {
  if (!b) return a;
  const out = new Uint8Array(a.length + b.length);
  out.set(a); out.set(b, a.length);
  return out;
};

/**
 * Kepekatan cetak untuk kertas yang kurang peka. 0 = bawaan printer (tidak mengirim apa-apa).
 * Memakai ESC 7 n1 n2 n3 (titik pemanas, waktu pemanasan ×10µs, jeda): waktu pemanasan lebih lama = lebih pekat.
 * Tidak semua printer mendukung; kalau tidak, biasanya diabaikan.
 */
export type PrintDensity = 0 | 1 | 2;
const DENSITY_KEY = 'printDensity';
const DENSITY_TIME = [80, 120, 160];
export function getPrintDensity(): PrintDensity {
  try { const v = Number(localStorage.getItem(DENSITY_KEY)); return (v === 1 || v === 2 ? v : 0) as PrintDensity; } catch { return 0; }
}
export function setPrintDensity(v: PrintDensity) { try { localStorage.setItem(DENSITY_KEY, String(v)); } catch { /* abaikan */ } }
function withDensity(data: Uint8Array): Uint8Array {
  const d = getPrintDensity();
  if (d === 0) return data;
  const cmdBytes = new Uint8Array([0x1b, 0x37, 7, DENSITY_TIME[d], 2]);
  // taruh tepat setelah perintah INIT (ESC @) di awal, supaya tidak ikut di-reset
  const afterInit = data.length >= 2 && data[0] === 0x1b && data[1] === 0x40 ? 2 : 0;
  const out = new Uint8Array(data.length + cmdBytes.length);
  out.set(data.subarray(0, afterInit)); out.set(cmdBytes, afterInit); out.set(data.subarray(afterInit), afterInit + cmdBytes.length);
  return out;
}

async function sendBluetooth(data: Uint8Array, onStatus?: (msg: string | null) => void) {
  data = withDensity(data);
  // percobaan ke-2 hanya kalau koneksi lama sudah basi (printer sempat mati / jauh)
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      onStatus?.('Menyambung ke printer...');
      const char = await getCharacteristic();
      onStatus?.('Mengirim ke printer...');
      await writeInChunks(char, data);
      onStatus?.('Print berhasil! ✅');
      return;
    } catch (err: unknown) {
      const e = err as { name?: string; message?: string };
      if (e?.name === 'AbortError') { onStatus?.('Dibatalkan.'); return; }
      const hadCache = !!cachedChar;
      cachedChar = null; cachedDevice = null;
      if (attempt === 0 && hadCache) continue;
      onStatus?.(`Gagal: ${e?.message ?? 'Unknown error'} ❌`);
      return;
    }
  }
}

const canBluetoothPrint = () =>
  typeof navigator !== 'undefined' && /Android|iPhone|iPad/i.test(navigator.userAgent) && 'bluetooth' in navigator;

// ============================================================
// Print via window.print() — Laptop / USB
// Inject iframe tersembunyi berisi HTML struk, print, lalu hapus
// ============================================================
const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function printViaHTML(data: PrintData, extraHtml = ''): void {
  const itemsHTML = data.items.map(item => {
    const qty = Number(item.qty) || 1;
    const noteHTML = item.note ? `<div class="note">*${esc(item.note)}*</div>` : '';
    return `
      <div class="item">
        <div class="item-name">${esc(item.name)}</div>
        ${noteHTML}
        <div class="item-row">
          <span>${qty} x ${item.price.toLocaleString('id-ID')}</span>
          <span>${rp(qty * item.price)}</span>
        </div>
      </div>`;
  }).join('');

  const rows = paymentRows(data);
  const rowsHTML = rows.length
    ? `<div class="divider"></div>` +
      rows.map(r => `<div class="row${r.bold ? ' bold' : ''}"><span>${esc(r.label)}</span><span>${r.value}</span></div>`).join('')
    : '';
  const belumLunas = data.payment_method === 'DP' ? `<div class="footer">** BELUM LUNAS **</div>` : '';

  const svc = serviceOf(data);
  const svcHTML =
    `<div class="info-row bold">Tipe : ${svc}</div>` +
    (svc === 'Delivery'
      ? (data.pickup_at ? `<div class="info-row bold">Antar: ${fmtAmbil(data.pickup_at)}</div>` : '') +
        (data.delivery_address ? `<div class="info-row">Alamat: ${esc(data.delivery_address)}</div>` : '')
      : svc === 'Pick Up' && data.pickup_at ? `<div class="info-row bold">Ambil: ${fmtAmbil(data.pickup_at)}</div>` : '');

  // Semua teks 12px — tidak ada ukuran font yang berbeda-beda.
  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: 'Courier New', Courier, monospace;
    font-size: 12px;
    line-height: 1.3;
    width: 58mm;
    color: #000;
    background: #fff;
    padding: 4px;
  }
  .center { text-align: center; }
  .bold { font-weight: bold; }
  .store-name { font-weight: bold; text-align: center; margin: 4px 0 2px; }
  .store-info { text-align: center; }
  .divider { border-top: 1px dashed #000; margin: 6px 0; }
  .info-row { margin: 2px 0; }
  .item { margin: 4px 0; }
  .item-name { font-weight: bold; }
  .note { padding-left: 4px; }
  .item-row { display: flex; justify-content: space-between; padding-left: 4px; }
  .row { display: flex; justify-content: space-between; margin: 2px 0; }
  .total-row { display: flex; justify-content: space-between; font-weight: bold; margin: 4px 0; }
  .footer { text-align: center; font-weight: bold; margin-top: 8px; }
  @page { margin: 0; size: 58mm auto; }
</style>
</head>
<body>
  <div class="store-name">KEDAI BU SABAR</div>
  <div class="store-info">Duwet Lor RT 02 RW 16 Baturetno</div>
  <div class="store-info">083811014351</div>
  <div class="divider"></div>
  ${data.queue_no ? `<div class="info-row bold">No   : #${data.queue_no}</div>` : ''}
  <div class="info-row">Tgl  : ${fmtTanggal(data.created_at)}</div>
  <div class="info-row">Nama : ${esc(data.customer_name)}</div>
  ${data.order_note ? `<div class="info-row">Ket  : ${esc(data.order_note)}</div>` : ''}
  ${svcHTML}
  <div class="divider"></div>
  ${itemsHTML}
  <div class="divider"></div>
  ${feeOf(data) > 0 ? `<div class="row"><span>Subtotal</span><span>${rp(data.total - feeOf(data))}</span></div><div class="row"><span>Ongkir</span><span>${rp(feeOf(data))}</span></div>` : ''}
  <div class="total-row"><span>TOTAL</span><span>${rp(data.total)}</span></div>
  ${rowsHTML}
  ${belumLunas}
  <div class="footer">Terima Kasih!</div>
  ${extraHtml}
</body>
</html>`;

  printHTMLDocument(html);
}

/** Cetak dokumen HTML lewat iframe tersembunyi (laptop / printer USB). */
export function printHTMLDocument(html: string): void {
  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:58mm;height:0;border:none;';
  document.body.appendChild(iframe);
  iframe.contentDocument!.open();
  iframe.contentDocument!.write(html);
  iframe.contentDocument!.close();

  setTimeout(() => {
    iframe.contentWindow!.focus();
    iframe.contentWindow!.print();
    setTimeout(() => document.body.removeChild(iframe), 1000);
  }, 600);
}

// ============================================================
// FUNGSI UTAMA — auto-detect HP vs Laptop
// ============================================================
export async function printReceipt(
  data: PrintData,
  onStatus?: (msg: string | null) => void,
  extras?: PrintExtras
): Promise<void> {
  // HP Android → pakai Bluetooth (nota lalu potong, lalu kartu tambahan kalau ada)
  if (canBluetoothPrint()) {
    await sendBluetooth(concat(buildReceipt(data), extras?.escpos), onStatus);
    return;
  }

  // Laptop → pakai iframe print (USB printer via Windows driver)
  onStatus?.('Membuka dialog print...');
  printViaHTML(data, extras?.html);
  setTimeout(() => onStatus?.(null), 2000);
}

/** Cetak kartu saja (kontak / ulasan). */
export async function printCards(job: PrintExtras, onStatus?: (msg: string | null) => void): Promise<void> {
  if (canBluetoothPrint()) {
    await sendBluetooth(job.escpos, onStatus);
    return;
  }
  onStatus?.('Membuka dialog print...');
  printHTMLDocument(`<!DOCTYPE html><html><head><meta charset="UTF-8"><style>*{margin:0;padding:0}body{width:58mm;background:#fff}@page{margin:0;size:58mm auto}</style></head><body>${job.html}</body></html>`);
  setTimeout(() => onStatus?.(null), 2000);
}
