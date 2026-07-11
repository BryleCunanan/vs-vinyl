export interface SheetSpec {
  name: string;
  url: string | null; // null → generate placeholder
  frames: number;
  fw: number; // frame width, native px
  fh: number; // frame height, native px
}

export interface Sheet {
  spec: SheetSpec;
  image: CanvasImageSource;
}

export type AssetManifest = SheetSpec[];

const PLACEHOLDER_COLORS = [
  "#7d5ba6",
  "#5ba67d",
  "#a65b5b",
  "#5b7da6",
  "#a6935b",
  "#5ba6a3",
];

/** Colored frames with a sweeping notch so frame progression is visible. */
function makePlaceholder(spec: SheetSpec, index: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = spec.fw * spec.frames;
  c.height = spec.fh;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  for (let f = 0; f < spec.frames; f++) {
    const x = f * spec.fw;
    ctx.fillStyle = PLACEHOLDER_COLORS[index % PLACEHOLDER_COLORS.length];
    ctx.fillRect(x + 1, 1, spec.fw - 2, spec.fh - 2);
    ctx.fillStyle = "#ffffff";
    const sweep = spec.frames > 1 ? f / (spec.frames - 1) : 0;
    ctx.fillRect(x + 2 + Math.floor(sweep * (spec.fw - 6)), 3, 2, 2);
  }
  return c;
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`failed to load ${url}`));
    img.src = url;
  });
}

export async function loadAssets(
  manifest: AssetManifest,
): Promise<Map<string, Sheet>> {
  const sheets = new Map<string, Sheet>();
  await Promise.all(
    manifest.map(async (spec, i) => {
      let image: CanvasImageSource;
      if (spec.url === null) {
        image = makePlaceholder(spec, i);
      } else {
        try {
          image = await loadImage(spec.url);
        } catch {
          image = makePlaceholder(spec, i);
        }
      }
      sheets.set(spec.name, { spec, image });
    }),
  );
  return sheets;
}

export function drawFrame(
  ctx: CanvasRenderingContext2D,
  sheet: Sheet,
  frame: number,
  x: number,
  y: number,
): void {
  const { fw, fh, frames } = sheet.spec;
  const f = Math.max(0, Math.min(frames - 1, Math.floor(frame)));
  ctx.drawImage(sheet.image, f * fw, 0, fw, fh, x, y, fw, fh);
}
