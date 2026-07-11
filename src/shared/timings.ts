export const TIMINGS = {
  drop: 0.6, // disc drop sequence
  engage: 0.8, // tonearm swing in + lower
  resume: 0.4, // short engage after pause
  pauseLift: 0.5, // tonearm lift + spin decel
  swapOut: 0.7, // tonearm out + disc lift
  spinRamp: 0.5, // spin accel/decel time
  revSeconds: 1.8, // one full label revolution (~33 rpm feel)
  buttonPress: 0.15, // transport button press animation
} as const;

export type Timings = typeof TIMINGS;
