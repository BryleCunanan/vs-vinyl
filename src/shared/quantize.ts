export type RGB = readonly [number, number, number];

export function nearestIndex(
  r: number,
  g: number,
  b: number,
  palette: readonly RGB[],
): number {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < palette.length; i++) {
    const [pr, pg, pb] = palette[i];
    const d = (r - pr) ** 2 + (g - pg) ** 2 + (b - pb) ** 2;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

export function quantize(
  pixels: Uint8ClampedArray,
  palette: readonly RGB[],
): void {
  for (let i = 0; i < pixels.length; i += 4) {
    const [r, g, b] =
      palette[nearestIndex(pixels[i], pixels[i + 1], pixels[i + 2], palette)];
    pixels[i] = r;
    pixels[i + 1] = g;
    pixels[i + 2] = b;
  }
}

export function circleMask(
  pixels: Uint8ClampedArray,
  size: number,
  holeRadius: number,
): void {
  const c = (size - 1) / 2;
  const outerR = size / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - c, y - c);
      if (d > outerR || d < holeRadius) {
        pixels[(y * size + x) * 4 + 3] = 0;
      }
    }
  }
}
