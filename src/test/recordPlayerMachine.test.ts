import * as assert from "assert";
import {
  createMachine,
  dispatch,
  tick,
  Machine,
  MachineEvent,
} from "../shared/recordPlayerMachine";
import { TIMINGS } from "../shared/timings";

/** Run tick with dt until just past the given duration. */
function run(m: Machine, seconds: number): Machine {
  const step = 1 / 60;
  for (let t = 0; t < seconds + step; t += step) {
    m = tick(m, step, TIMINGS);
  }
  return m;
}

function send(m: Machine, ...events: MachineEvent[]): Machine {
  return events.reduce((acc, e) => dispatch(acc, e), m);
}

suite("recordPlayerMachine", () => {
  test("starts idle", () => {
    assert.strictEqual(createMachine().state, "idle");
  });

  test("play from idle: dropping -> engaging -> playing", () => {
    let m = send(createMachine(), "play");
    m = tick(m, 1 / 60, TIMINGS);
    assert.strictEqual(m.state, "dropping");
    m = run(m, TIMINGS.drop);
    assert.strictEqual(m.state, "engaging");
    m = run(m, TIMINGS.engage);
    assert.strictEqual(m.state, "playing");
  });

  test("pause while playing: pausing -> paused; play resumes via resuming", () => {
    let m = run(send(createMachine(), "play"), TIMINGS.drop + TIMINGS.engage + 0.1);
    m = send(m, "pause");
    m = tick(m, 1 / 60, TIMINGS);
    assert.strictEqual(m.state, "pausing");
    m = run(m, TIMINGS.pauseLift);
    assert.strictEqual(m.state, "paused");
    m = send(m, "play");
    m = tick(m, 1 / 60, TIMINGS);
    assert.strictEqual(m.state, "resuming");
    m = run(m, TIMINGS.resume);
    assert.strictEqual(m.state, "playing");
  });

  test("pause during engaging latches; applied at sequence end", () => {
    let m = run(send(createMachine(), "play"), TIMINGS.drop + 0.05);
    assert.strictEqual(m.state, "engaging");
    m = send(m, "pause");
    m = tick(m, 1 / 60, TIMINGS);
    assert.strictEqual(m.state, "engaging"); // not interrupted mid-frame
    m = run(m, TIMINGS.engage);
    assert.strictEqual(m.state, "pausing"); // checkpoint applied the latch
  });

  test("trackChange while playing: swapping -> dropping -> engaging -> playing", () => {
    let m = run(send(createMachine(), "play"), TIMINGS.drop + TIMINGS.engage + 0.1);
    m = send(m, "trackChange");
    m = tick(m, 1 / 60, TIMINGS);
    assert.strictEqual(m.state, "swapping");
    m = run(m, TIMINGS.swapOut);
    assert.strictEqual(m.state, "dropping");
    m = run(m, TIMINGS.drop + TIMINGS.engage);
    assert.strictEqual(m.state, "playing");
  });

  test("spamming trackChange during swapping collapses to one swap", () => {
    let m = run(send(createMachine(), "play"), TIMINGS.drop + TIMINGS.engage + 0.1);
    m = send(m, "trackChange");
    m = tick(m, 1 / 60, TIMINGS);
    const tBefore = m.t;
    m = send(m, "trackChange", "trackChange", "trackChange");
    assert.strictEqual(m.state, "swapping");
    assert.strictEqual(m.t, tBefore); // not restarted
    assert.strictEqual(m.pendingSwap, false); // no queued extra swap
  });

  test("trackChange during dropping restarts the drop once at checkpoint", () => {
    let m = send(createMachine(), "play");
    m = run(m, 0.1); // mid-drop
    assert.strictEqual(m.state, "dropping");
    m = send(m, "trackChange");
    m = run(m, TIMINGS.drop); // reach end of current drop
    assert.strictEqual(m.state, "dropping"); // restarted, not engaging
    assert.strictEqual(m.pendingSwap, false);
    m = run(m, TIMINGS.drop);
    assert.strictEqual(m.state, "engaging");
  });

  test("trackChange from idle drops once, no double drop", () => {
    let m = send(createMachine(), "trackChange");
    m = tick(m, 1 / 60, TIMINGS);
    assert.strictEqual(m.state, "dropping");
    assert.strictEqual(m.pendingSwap, false);
    m = run(m, TIMINGS.drop);
    assert.strictEqual(m.state, "engaging");
  });

  test("trackChange while paused swaps then plays", () => {
    let m = run(send(createMachine(), "play"), TIMINGS.drop + TIMINGS.engage + 0.1);
    m = send(m, "pause");
    m = run(m, TIMINGS.pauseLift + 0.1);
    assert.strictEqual(m.state, "paused");
    m = send(m, "trackChange");
    m = tick(m, 1 / 60, TIMINGS);
    assert.strictEqual(m.state, "swapping");
  });

  test("snap events jump straight to pose (reality wins)", () => {
    assert.strictEqual(dispatch(createMachine(), "snapPlaying").state, "playing");
    assert.strictEqual(dispatch(createMachine(), "snapPaused").state, "paused");
    const m = dispatch(dispatch(createMachine(), "snapPlaying"), "snapIdle");
    assert.strictEqual(m.state, "idle");
  });
});
