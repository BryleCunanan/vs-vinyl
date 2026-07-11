import { computeScale } from "../../shared/scale";

/**
 * Sizes the canvas CSS box to the largest integer multiple of the native
 * resolution that fits the window. reservedH = vertical px kept free for
 * UI below the canvas (demo strip).
 */
export function attachScaler(
  canvas: HTMLCanvasElement,
  nativeW: number,
  nativeH: number,
  reservedH: number,
): void {
  const apply = () => {
    const scale = computeScale(
      window.innerWidth,
      window.innerHeight - reservedH,
      nativeW,
      nativeH,
    );
    canvas.style.width = `${nativeW * scale}px`;
    canvas.style.height = `${nativeH * scale}px`;
  };
  window.addEventListener("resize", apply);
  apply();
}
