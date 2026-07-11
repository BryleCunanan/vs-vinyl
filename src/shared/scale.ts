export function computeScale(
  panelW: number,
  panelH: number,
  nativeW: number,
  nativeH: number,
): number {
  const fit = Math.min(
    Math.floor(panelW / nativeW),
    Math.floor(panelH / nativeH),
  );
  return Math.max(1, fit);
}
