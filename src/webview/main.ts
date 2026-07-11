import { Loop } from "./engine/loop";
import { attachScaler } from "./engine/scaler";
import { loadAssets, drawFrame, type AssetManifest } from "./engine/assets";
import { makeLabel, demoArt } from "./engine/pixelate";

const DEMO_STRIP_H = 40;
const NATIVE_W = 160;
const NATIVE_H = 144;

const TEST_PALETTE = [
  [26, 28, 44],
  [93, 39, 93],
  [239, 125, 87],
  [255, 205, 117],
  [56, 183, 100],
  [65, 166, 246],
  [244, 244, 244],
] as const;

async function start(): Promise<void> {
  const canvas = document.getElementById("screen") as HTMLCanvasElement;
  canvas.width = NATIVE_W;
  canvas.height = NATIVE_H;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  attachScaler(canvas, NATIVE_W, NATIVE_H, DEMO_STRIP_H);

  const manifest: AssetManifest = [
    { name: "strip", url: null, frames: 8, fw: 32, fh: 24 },
  ];
  const sheets = await loadAssets(manifest);
  const strip = sheets.get("strip")!;
  const label = makeLabel(demoArt("test-pattern"), 32, TEST_PALETTE, 2);

  let time = 0;
  let angle = 0;
  const loop = new Loop((dt) => {
    time += dt;
    angle += dt * ((Math.PI * 2) / 1.8);
    ctx.fillStyle = "#1a1c2c";
    ctx.fillRect(0, 0, NATIVE_W, NATIVE_H);
    // frame loop at 8 fps
    drawFrame(ctx, strip, Math.floor(time * 8) % strip.spec.frames, 8, 8);
    // squash-then-rotate label spin (the perspective trick from the spec)
    ctx.save();
    ctx.translate(80, 90);
    ctx.scale(1, 0.58);
    ctx.rotate(angle);
    ctx.drawImage(label, -16, -16);
    ctx.restore();
  });
  document.addEventListener("visibilitychange", () =>
    document.hidden ? loop.stop() : loop.start(),
  );
  loop.start();
}

void start();
