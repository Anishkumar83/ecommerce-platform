export interface Shade { hex: string; hue: number; saturation: number; lightness: number }

/**
 * The colour people would name when they see the picture. Strong colours near the middle count most,
 * because that is where the product is. Without any strong colour, it is the average grey.
 */
export function shadeOf(pixels: Uint8ClampedArray, width: number, height: number): Shade {
  const bins = Array.from({ length: 24 }, () => ({ weight: 0, r: 0, g: 0, b: 0 }));
  const all = { weight: 0, r: 0, g: 0, b: 0 };
  for (let i = 0; i < width * height; i++) {
    const [r, g, b] = [pixels[i * 4], pixels[i * 4 + 1], pixels[i * 4 + 2]];
    const { hue, saturation, lightness } = toHsl(r, g, b);
    const dx = (i % width) / width - 0.5;
    const dy = Math.floor(i / width) / height - 0.5;
    const middle = Math.max(0.1, 1 - 1.9 * Math.hypot(dx, dy));
    const chroma = saturation * (1 - Math.abs(2 * lightness - 1));
    add(all, r, g, b, middle);
    if (chroma > 0.14) add(bins[Math.floor(hue / 15) % 24], r, g, b, middle * chroma);
  }
  const best = bins.reduce((a, b) => (b.weight > a.weight ? b : a));
  const winner = best.weight > all.weight * 0.012 ? best : all;
  const [r, g, b] = [winner.r, winner.g, winner.b].map((sum) => Math.round(sum / (winner.weight || 1)));
  return { hex: '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join(''), ...toHsl(r, g, b) };
}

/** Rainbow first, starting at red, then the quiet colours from light to dark. */
export function byShade(a: Shade, b: Shade): number {
  const quiet = (s: Shade) => s.saturation * (1 - Math.abs(2 * s.lightness - 1)) < 0.12;
  if (quiet(a) !== quiet(b)) return quiet(a) ? 1 : -1;
  // Reds sit on both ends of the circle, so it is cut open at pink.
  return quiet(a) ? b.lightness - a.lightness : ((a.hue + 25) % 360) - ((b.hue + 25) % 360);
}

export function readShade(url: string): Promise<Shade | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onerror = () => resolve(null);
    image.onload = () => {
      const [width, height] = [36, 48];
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const paper = canvas.getContext('2d', { willReadFrequently: true });
      if (!paper) return resolve(null);
      paper.drawImage(image, 0, 0, width, height);
      resolve(shadeOf(paper.getImageData(0, 0, width, height).data, width, height));
    };
    image.src = url;
  });
}

function add(bin: { weight: number; r: number; g: number; b: number }, r: number, g: number, b: number, weight: number): void {
  bin.weight += weight;
  bin.r += r * weight;
  bin.g += g * weight;
  bin.b += b * weight;
}

function toHsl(red: number, green: number, blue: number) {
  const [r, g, b] = [red / 255, green / 255, blue / 255];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const spread = max - min;
  const lightness = (max + min) / 2;
  const saturation = spread ? spread / (1 - Math.abs(2 * lightness - 1)) : 0;
  const turn = !spread ? 0 : max === r ? (g - b) / spread : max === g ? (b - r) / spread + 2 : (r - g) / spread + 4;
  return { hue: ((turn * 60) + 360) % 360, saturation, lightness };
}
