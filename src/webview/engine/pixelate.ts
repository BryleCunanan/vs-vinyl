import { quantize, circleMask, type RGB } from "../../shared/quantize";

/** Downscale to size×size (nearest-neighbor), quantize to palette, mask to a
 *  circle with a spindle hole. Returns the finished label canvas. */
export function makeLabel(
  source: CanvasImageSource,
  size: number,
  palette: readonly RGB[],
  holeRadius: number,
): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(source, 0, 0, size, size);
  const data = ctx.getImageData(0, 0, size, size);
  quantize(data.data, palette);
  circleMask(data.data, size, holeRadius);
  ctx.putImageData(data, 0, 0);
  return c;
}

export async function labelFromDataUri(
  uri: string,
  size: number,
  palette: readonly RGB[],
  holeRadius: number,
): Promise<HTMLCanvasElement> {
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("failed to decode album art"));
    img.src = uri;
  });
  return makeLabel(img, size, palette, holeRadius);
}

/** Demo mode: deterministic fake album art derived from a seed string. */
export function demoArt(seed: string, size = 64): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  let h = 0;
  for (const ch of seed) {
    h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  }
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, `hsl(${h % 360} 70% 55%)`);
  g.addColorStop(1, `hsl(${(h >> 3) % 360} 70% 35%)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = `hsl(${(h >> 6) % 360} 80% 70%)`;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 4, 0, Math.PI * 2);
  ctx.fill();
  return c;
}
