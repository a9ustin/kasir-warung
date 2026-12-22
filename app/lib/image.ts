/** Kecilkan foto dari HP (maks 900 px, WebP/JPEG) supaya menu publik cepat dibuka dan hemat kuota. */
export async function resizeToBlob(file: File, maxSide = 900, quality = 0.82): Promise<Blob> {
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
  } catch {
    bmp = await createImageBitmap(file);
  }
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * scale));
  const h = Math.max(1, Math.round(bmp.height * scale));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak tersedia');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close?.();
  const toBlob = (type: string) => new Promise<Blob | null>(res => c.toBlob(res, type, quality));
  const webp = await toBlob('image/webp');
  if (webp && webp.type === 'image/webp') return webp;
  const jpg = await toBlob('image/jpeg');
  if (!jpg) throw new Error('Gagal memproses foto');
  return jpg;
}
