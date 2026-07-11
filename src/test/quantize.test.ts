import * as assert from "assert";
import { nearestIndex, quantize, circleMask, RGB } from "../shared/quantize";

const PAL: readonly RGB[] = [
  [0, 0, 0],
  [255, 255, 255],
  [255, 0, 0],
];

suite("nearestIndex", () => {
  test("exact match", () => {
    assert.strictEqual(nearestIndex(255, 0, 0, PAL), 2);
  });
  test("nearest by squared distance", () => {
    assert.strictEqual(nearestIndex(200, 10, 10, PAL), 2);
    assert.strictEqual(nearestIndex(40, 40, 40, PAL), 0);
    assert.strictEqual(nearestIndex(200, 200, 200, PAL), 1);
  });
});

suite("quantize", () => {
  test("snaps colors in place, preserves alpha", () => {
    const px = new Uint8ClampedArray([200, 10, 10, 128, 40, 40, 40, 255]);
    quantize(px, PAL);
    assert.deepStrictEqual(
      Array.from(px),
      [255, 0, 0, 128, 0, 0, 0, 255],
    );
  });
});

suite("circleMask", () => {
  test("corners transparent, edge-center opaque, hole transparent", () => {
    const size = 8;
    const px = new Uint8ClampedArray(size * size * 4).fill(255);
    circleMask(px, size, 1.5);
    const alpha = (x: number, y: number) => px[(y * size + x) * 4 + 3];
    assert.strictEqual(alpha(0, 0), 0); // corner: outside circle
    assert.strictEqual(alpha(7, 7), 0); // corner
    assert.strictEqual(alpha(0, 4), 255); // left edge midline: inside
    assert.strictEqual(alpha(4, 3), 0); // near center: inside hole (dist ~0.7 < 1.5)
  });
});
