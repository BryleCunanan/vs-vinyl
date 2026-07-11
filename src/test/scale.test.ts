import * as assert from "assert";
import { computeScale } from "../shared/scale";

suite("computeScale", () => {
  test("largest integer fit wins", () => {
    assert.strictEqual(computeScale(800, 600, 160, 144), 4); // min(5, 4)
  });
  test("width-limited", () => {
    assert.strictEqual(computeScale(320, 1000, 160, 144), 2);
  });
  test("exact fit", () => {
    assert.strictEqual(computeScale(480, 432, 160, 144), 3);
  });
  test("never below 1 even when panel smaller than native", () => {
    assert.strictEqual(computeScale(100, 100, 160, 144), 1);
  });
});
