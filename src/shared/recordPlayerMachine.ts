import type { Timings } from "./timings";

export type MachineState =
  | "idle"
  | "dropping"
  | "engaging"
  | "playing"
  | "pausing"
  | "paused"
  | "resuming"
  | "swapping";

export interface Machine {
  state: MachineState;
  t: number; // seconds elapsed in current state
  desiredPlaying: boolean; // latest wish from playback events
  pendingSwap: boolean; // latched track change
}

export function createMachine(): Machine {
  return { state: "idle", t: 0, desiredPlaying: false, pendingSwap: false };
}

export type MachineEvent =
  | "play"
  | "pause"
  | "trackChange"
  | "snapPlaying"
  | "snapPaused"
  | "snapIdle";

export function dispatch(m: Machine, e: MachineEvent): Machine {
  switch (e) {
    case "play":
      return { ...m, desiredPlaying: true };
    case "pause":
      return { ...m, desiredPlaying: false };
    case "trackChange":
      // an in-flight swap already ends in a fresh drop; repeats collapse
      return m.state === "swapping"
        ? m
        : { ...m, pendingSwap: true, desiredPlaying: true };
    case "snapPlaying":
      return { state: "playing", t: 0, desiredPlaying: true, pendingSwap: false };
    case "snapPaused":
      return { state: "paused", t: 0, desiredPlaying: false, pendingSwap: false };
    case "snapIdle":
      return createMachine();
  }
}

function enter(m: Machine, state: MachineState): Machine {
  return { ...m, state, t: 0 };
}

export function tick(m: Machine, dt: number, tm: Timings): Machine {
  m = { ...m, t: m.t + dt };
  switch (m.state) {
    case "idle":
      return m.desiredPlaying
        ? enter({ ...m, pendingSwap: false }, "dropping")
        : m;
    case "dropping":
      if (m.t < tm.drop) {
        return m;
      }
      // disc not engaged yet: a latched track change just restarts the drop
      if (m.pendingSwap) {
        return enter({ ...m, pendingSwap: false }, "dropping");
      }
      return enter(m, "engaging");
    case "engaging":
      if (m.t < tm.engage) {
        return m;
      }
      if (m.pendingSwap) {
        return enter({ ...m, pendingSwap: false }, "swapping");
      }
      return enter(m, m.desiredPlaying ? "playing" : "pausing");
    case "playing":
      if (m.pendingSwap) {
        return enter({ ...m, pendingSwap: false }, "swapping");
      }
      return m.desiredPlaying ? m : enter(m, "pausing");
    case "pausing":
      return m.t >= tm.pauseLift ? enter(m, "paused") : m;
    case "paused":
      if (m.pendingSwap) {
        return enter({ ...m, pendingSwap: false }, "swapping");
      }
      return m.desiredPlaying ? enter(m, "resuming") : m;
    case "resuming":
      return m.t >= tm.resume ? enter(m, "playing") : m;
    case "swapping":
      return m.t >= tm.swapOut ? enter(m, "dropping") : m;
  }
}
