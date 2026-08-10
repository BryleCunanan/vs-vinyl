import {
  createMachine,
  dispatch,
  tick,
  type Machine,
} from "../../../shared/recordPlayerMachine";
import { TIMINGS } from "../../../shared/timings";
import { drawFrame, type AssetManifest, type Sheet } from "../../engine/assets";
import { demoArt, labelFromDataUri, makeLabel } from "../../engine/pixelate";
import type { PlaybackState, TransportCommand } from "../../../shared/messages";
import type { Scene } from "../Scene";
import {
  NATIVE,
  BODY,
  WINDOW,
  DISC,
  LABEL,
  TONEARM,
  BUTTONS,
  PALETTE,
} from "./layout";

/** Frame index for a one-shot sequence: t seconds into a sequence of the
 *  given duration, mapped across frameCount frames. */
function seqFrame(t: number, duration: number, frameCount: number): number {
  return Math.min(frameCount - 1, Math.floor((t / duration) * frameCount));
}

declare global {
  interface Window {
    __MEDIA_BASE__?: string;
  }
}

const asset = (name: string) =>
  window.__MEDIA_BASE__
    ? `${window.__MEDIA_BASE__}/scenes/recordPlayer/${name}.png`
    : null; // no base (tests, odd hosts) → placeholder path

export class RecordPlayerScene implements Scene {
  readonly nativeSize = NATIVE;
  // urls are resolved to webview URIs by main.ts before loadAssets; a file
  // that doesn't exist falls back to a generated placeholder automatically.
  readonly manifest: AssetManifest = [
    {
      name: "backdrop",
      url: asset("backdrop"),
      frames: 1,
      fw: NATIVE.w,
      fh: NATIVE.h,
    },
    {
      name: "window",
      url: asset("window"),
      frames: 4,
      fw: WINDOW.w,
      fh: WINDOW.h,
    },
    { name: "body", url: asset("body"), frames: 1, fw: BODY.w, fh: BODY.h },
    {
      name: "discSpin",
      url: asset("discSpin"),
      frames: 10,
      fw: DISC.w,
      fh: DISC.h,
    },
    {
      name: "discDrop",
      url: asset("discDrop"),
      frames: 8,
      fw: DISC.w,
      fh: DISC.h,
    },
    {
      name: "armEngage",
      url: asset("armEngage"),
      frames: 10,
      fw: TONEARM.w,
      fh: TONEARM.h,
    },
    {
      name: "armPauseLift",
      url: asset("armPauseLift"),
      frames: 3,
      fw: TONEARM.w,
      fh: TONEARM.h,
    },
    {
      name: "btnPrev",
      url: asset("btnPrev"),
      frames: 3,
      fw: BUTTONS.prev.w,
      fh: BUTTONS.prev.h,
    },
    {
      name: "btnPlay",
      url: asset("btnPlay"),
      frames: 3,
      fw: BUTTONS.play.w,
      fh: BUTTONS.play.h,
    },
    {
      name: "btnNext",
      url: asset("btnNext"),
      frames: 3,
      fw: BUTTONS.next.w,
      fh: BUTTONS.next.h,
    },
  ];

  private sheets!: Map<string, Sheet>;
  private machine: Machine = createMachine();
  private receivedFirst = false;
  private lastTrackId: string | null = null;

  private label: HTMLCanvasElement | null = null;
  private nextLabel: HTMLCanvasElement | null = null; // adopted on next 'dropping'
  private labelAngle = 0;
  private spinVel = 0; // revolutions per second

  private windowTime = 0;
  private buttonT: Record<"prev" | "play" | "next", number> = {
    prev: 1,
    play: 1,
    next: 1,
  };

  init(sheets: Map<string, Sheet>): void {
    this.sheets = sheets;
  }

  applyPlayback(state: PlaybackState): void {
    const trackChanged = state.trackId !== this.lastTrackId;
    this.lastTrackId = state.trackId;

    if (trackChanged && state.trackId !== null) {
      const seed = state.trackId;
      const build = state.albumArtDataUri
        ? labelFromDataUri(
            state.albumArtDataUri,
            LABEL.size,
            PALETTE,
            LABEL.holeRadius,
          )
        : Promise.resolve(
            makeLabel(demoArt(seed), LABEL.size, PALETTE, LABEL.holeRadius),
          );
      build
        .then((label) => {
          if (this.label === null) {
            this.label = label; // very first label: adopt immediately
          } else {
            this.nextLabel = label; // adopted when disc next enters 'dropping'
          }
        })
        .catch(() => {
          /* keep previous label; dedicated fallback art comes with real assets */
        });
    }

    if (!this.receivedFirst) {
      // reality wins: first state snaps the pose, no replayed history
      this.receivedFirst = true;
      this.machine = dispatch(
        this.machine,
        state.trackId === null
          ? "snapIdle"
          : state.playing
            ? "snapPlaying"
            : "snapPaused",
      );
      return;
    }
    if (trackChanged && state.trackId !== null) {
      this.machine = dispatch(this.machine, "trackChange");
    }
    this.machine = dispatch(this.machine, state.playing ? "play" : "pause");
  }

  update(dt: number): void {
    this.windowTime += dt;

    const before = this.machine.state;
    this.machine = tick(this.machine, dt, TIMINGS);
    if (
      before !== "dropping" &&
      this.machine.state === "dropping" &&
      this.nextLabel
    ) {
      this.label = this.nextLabel; // disc is off-platter: safe to swap art
      this.nextLabel = null;
    }

    // spin velocity ramps linearly toward target over spinRamp seconds
    const s = this.machine.state;
    const spinning =
      s === "playing" ||
      s === "resuming" ||
      (s === "engaging" && this.machine.t > TIMINGS.engage / 2);
    const maxVel = 1 / TIMINGS.revSeconds;
    const target = spinning ? maxVel : 0;
    const maxStep = (maxVel / TIMINGS.spinRamp) * dt;
    const delta = target - this.spinVel;
    this.spinVel +=
      Math.abs(delta) <= maxStep ? delta : Math.sign(delta) * maxStep;
    this.labelAngle =
      (this.labelAngle + this.spinVel * dt * Math.PI * 2) % (Math.PI * 2);

    for (const k of Object.keys(
      this.buttonT,
    ) as (keyof typeof this.buttonT)[]) {
      this.buttonT[k] = Math.min(1, this.buttonT[k] + dt / TIMINGS.buttonPress);
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const { state, t } = this.machine;
    const sheet = (name: string) => this.sheets.get(name)!;

    // 1. backdrop — static room, full canvas
    drawFrame(ctx, sheet("backdrop"), 0, 0, 0);

    // 2. window — ambient weather loop at 7 fps
    const win = sheet("window");
    drawFrame(
      ctx,
      win,
      Math.floor(this.windowTime * 7) % win.spec.frames,
      WINDOW.x,
      WINDOW.y,
    );

    // layers 3-6 are authored in body-local coords
    ctx.save();
    ctx.translate(BODY.x, BODY.y);

    // 3. player body
    drawFrame(ctx, sheet("body"), 0, 0, 0);

    // 4. disc
    const discSpin = sheet("discSpin");
    const discDrop = sheet("discDrop");
    if (state === "dropping") {
      drawFrame(
        ctx,
        discDrop,
        seqFrame(t, TIMINGS.drop, discDrop.spec.frames),
        DISC.x,
        DISC.y,
      );
    } else if (state === "swapping") {
      // drop sequence reversed: disc lifts off
      const f =
        discDrop.spec.frames -
        1 -
        seqFrame(t, TIMINGS.swapOut, discDrop.spec.frames);
      drawFrame(ctx, discDrop, f, DISC.x, DISC.y);
    } else if (state !== "idle") {
      // groove frame tied to label angle: grooves and label rotate together
      const f =
        Math.floor((this.labelAngle / (Math.PI * 2)) * discSpin.spec.frames) %
        discSpin.spec.frames;
      drawFrame(ctx, discSpin, f, DISC.x, DISC.y);
    }

    // 5. label — squash-then-rotate ellipse spin (perspective trick)
    const discOnPlatter =
      state !== "idle" && state !== "dropping" && state !== "swapping";
    if (discOnPlatter && this.label) {
      ctx.save();
      ctx.translate(LABEL.cx, LABEL.cy);
      ctx.scale(1, LABEL.squash);
      ctx.rotate(this.labelAngle);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.label, -LABEL.size / 2, -LABEL.size / 2);
      ctx.restore();
    }

    // 6. tonearm
    const arm = sheet("armEngage");
    const lift = sheet("armPauseLift");
    const last = arm.spec.frames - 1;
    if (state === "idle" || state === "dropping") {
      drawFrame(ctx, arm, 0, TONEARM.x, TONEARM.y); // parked
    } else if (state === "engaging") {
      drawFrame(
        ctx,
        arm,
        seqFrame(t, TIMINGS.engage, arm.spec.frames),
        TONEARM.x,
        TONEARM.y,
      );
    } else if (state === "resuming") {
      drawFrame(
        ctx,
        lift,
        lift.spec.frames - 1 - seqFrame(t, TIMINGS.resume, lift.spec.frames),
        TONEARM.x,
        TONEARM.y,
      );
    } else if (state === "swapping") {
      drawFrame(
        ctx,
        arm,
        last - seqFrame(t, TIMINGS.swapOut, arm.spec.frames),
        TONEARM.x,
        TONEARM.y,
      );
    } else if (state === "pausing") {
      drawFrame(
        ctx,
        lift,
        seqFrame(t, TIMINGS.pauseLift, lift.spec.frames),
        TONEARM.x,
        TONEARM.y,
      );
    } else if (state === "paused") {
      drawFrame(ctx, lift, lift.spec.frames - 1, TONEARM.x, TONEARM.y);
    } else {
      drawFrame(ctx, arm, last, TONEARM.x, TONEARM.y); // playing
    }

    // 7. transport buttons — frame 0 rest, frames 1+ pressed
    for (const key of ["prev", "play", "next"] as const) {
      const b = BUTTONS[key];
      const s6 = sheet(`btn${key[0].toUpperCase()}${key.slice(1)}`);
      const p = this.buttonT[key];
      const frame =
        p >= 1
          ? 0
          : 1 +
            Math.min(s6.spec.frames - 2, Math.floor(p * (s6.spec.frames - 1)));
      drawFrame(ctx, s6, frame, b.x, b.y);
    }

    ctx.restore();
  }

  hitTest(x: number, y: number): TransportCommand | null {
    // pointer arrives in canvas coords; button boxes are body-relative
    x -= BODY.x;
    y -= BODY.y;
    const hit = (b: { x: number; y: number; w: number; h: number }) =>
      x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h;
    if (hit(BUTTONS.prev)) {
      return "prev";
    }
    if (hit(BUTTONS.next)) {
      return "next";
    }
    if (hit(BUTTONS.play)) {
      return this.machine.desiredPlaying ? "pause" : "play";
    }
    return null;
  }

  press(cmd: TransportCommand): void {
    const key = cmd === "pause" ? "play" : cmd;
    if (key === "prev" || key === "play" || key === "next") {
      this.buttonT[key] = 0;
    }
  }
}
