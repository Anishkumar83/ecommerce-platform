import { byShade, Shade, shadeOf } from './shade';

/** A 12 by 12 picture with a square of one colour on a background. */
function picture(background: number[], middle: number[]) {
  const pixels = new Uint8ClampedArray(12 * 12 * 4);
  for (let i = 0; i < 144; i++) {
    const [x, y] = [i % 12, Math.floor(i / 12)];
    pixels.set([...(x > 3 && x < 8 && y > 3 && y < 8 ? middle : background), 255], i * 4);
  }
  return shadeOf(pixels, 12, 12);
}

describe('shades', () => {
  it('names the product, not the wall behind it', () => {
    const teal = picture([240, 240, 240], [10, 120, 125]);
    expect(teal.hex).toBe('#0a787d');
  });

  it('falls back to grey when there is no strong colour', () => {
    expect(picture([250, 250, 250], [30, 30, 30]).saturation).toBeLessThan(0.05);
  });

  it('runs from red through the rainbow, then from white to black', () => {
    const shade = (hue: number, saturation: number, lightness: number) => ({ hex: `${hue}/${lightness}`, hue, saturation, lightness }) as Shade;
    const sorted = [shade(0, 0, 0.1), shade(220, 0.8, 0.4), shade(350, 0.8, 0.4), shade(0, 0, 0.9), shade(45, 0.9, 0.5)].sort(byShade);
    expect(sorted.map((s) => s.hex)).toEqual(['350/0.4', '45/0.5', '220/0.4', '0/0.9', '0/0.1']);
  });
});
