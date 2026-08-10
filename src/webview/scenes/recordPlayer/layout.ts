import type { RGB } from "../../../shared/quantize";

export const NATIVE = { w: 240, h: 288 } as const;

/** Player body sprite box within the canvas. Everything below (DISC, LABEL,
 *  TONEARM, BUTTONS) is expressed in BODY-RELATIVE coords — the scene
 *  translates by BODY.x/y before drawing those layers, and hitTest subtracts
 *  it back out. Reposition the whole player by editing BODY alone. */
export const BODY = { x: 40, y: 136, w: 160, h: 144 } as const;

/** Animated weather window, drawn in canvas coords over the static backdrop.
 *  Split from the backdrop so a weather frame redraws only this region
 *  instead of the whole room. */
export const WINDOW = { x: 56, y: 24, w: 64, h: 48 } as const;

/** Platter/disc sprite box (per-frame size of discSpin/discDrop sheets). */
export const DISC = { x: 24, y: 40, w: 96, h: 56 } as const;

/** Album-art label: center, diameter, perspective squash, spindle hole. */
export const LABEL = { cx: 72, cy: 68, size: 32, squash: 0.58, holeRadius: 2 } as const;

export const TONEARM = { x: 108, y: 28, w: 44, h: 64 } as const;

export const BUTTONS = {
  prev: { x: 40, y: 116, w: 16, h: 12 },
  play: { x: 72, y: 116, w: 16, h: 12 },
  next: { x: 104, y: 116, w: 16, h: 12 },
} as const;

/** Placeholder palette (Sweetie-16). Swap for the real asset palette when
 *  the hand-drawn art lands — single source of truth for label quantize. */
export const PALETTE: readonly RGB[] = [
  [26, 28, 44],
  [93, 39, 93],
  [177, 62, 83],
  [239, 125, 87],
  [255, 205, 117],
  [167, 240, 112],
  [56, 183, 100],
  [37, 113, 121],
  [41, 54, 111],
  [59, 93, 201],
  [65, 166, 246],
  [115, 239, 247],
  [244, 244, 244],
  [148, 176, 194],
  [86, 108, 134],
  [51, 60, 87],
] as const;
