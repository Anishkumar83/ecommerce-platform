const MAX_SIDE = 1600;

/** Phone photos are far larger than any page shows them. Sends them at a sensible size, so pages stay fast. */
export async function shrinkImage(file: Blob, max = MAX_SIDE): Promise<Blob> {
  const picture = await createImageBitmap(file);
  try {
    const { width, height } = fit(picture.width, picture.height, max);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d')!;
    // JPEG has no transparency, and would turn it black.
    context.fillStyle = '#fff';
    context.fillRect(0, 0, width, height);
    context.drawImage(picture, 0, 0, width, height);
    return await new Promise((done, failed) => canvas.toBlob((blob) => (blob ? done(blob) : failed(new Error('No picture'))), 'image/jpeg', 0.86));
  } finally {
    picture.close();
  }
}

export function fit(width: number, height: number, max = MAX_SIDE): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}
