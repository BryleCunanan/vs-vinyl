import { Loop } from "./engine/loop";
import { attachScaler } from "./engine/scaler";
import { loadAssets } from "./engine/assets";
import { RecordPlayerScene } from "./scenes/recordPlayer/RecordPlayerScene";
import type {
  HostToWebview,
  PlaybackState,
  WebviewToHost,
} from "../shared/messages";

declare function acquireVsCodeApi(): {
  postMessage(msg: WebviewToHost): void;
};

const DEMO_STRIP_H = 40;

async function start(): Promise<void> {
  const vscode = acquireVsCodeApi();
  const scene = new RecordPlayerScene();
  const { w, h } = scene.nativeSize;

  const canvas = document.getElementById("screen") as HTMLCanvasElement;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  attachScaler(canvas, w, h, DEMO_STRIP_H);

  scene.init(await loadAssets(scene.manifest));

  const loop = new Loop((dt) => {
    scene.update(dt);
    scene.draw(ctx);
  });
  document.addEventListener("visibilitychange", () =>
    document.hidden ? loop.stop() : loop.start(),
  );
  loop.start();

  canvas.addEventListener("click", (e) => {
    const r = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) / r.width) * w);
    const y = Math.floor(((e.clientY - r.top) / r.height) * h);
    const cmd = scene.hitTest(x, y);
    if (cmd) {
      scene.press(cmd);
      vscode.postMessage({ type: "command", command: cmd });
      demo.onTransport(cmd); // demo loopback until Spotify is wired
    }
  });

  window.addEventListener("message", (e: MessageEvent<HostToWebview>) => {
    if (e.data.type === "playbackState") {
      scene.applyPlayback(e.data.state);
    }
  });

  // ---- demo mode: fakes host playback states until Spotify exists ----
  const demo = (() => {
    let playing = false;
    let track = 0; // 0 = nothing loaded yet
    const post = () => {
      const state: PlaybackState = {
        playing,
        trackId: track === 0 ? null : `demo-${track}`,
        albumArtDataUri: null, // demoArt fallback kicks in
      };
      scene.applyPlayback(state);
    };
    post(); // initial state consumes the first-state snap → later events animate
    const onTransport = (cmd: string) => {
      if (cmd === "play") {
        playing = true;
        track = Math.max(1, track);
      } else if (cmd === "pause") {
        playing = false;
      } else if (cmd === "next") {
        track += 1;
        playing = true;
      } else if (cmd === "prev") {
        track = Math.max(1, track - 1);
        playing = true;
      }
      post();
    };
    const byId = (id: string) => document.getElementById(id) as HTMLButtonElement;
    byId("demo-play").onclick = () => onTransport(playing ? "pause" : "play");
    byId("demo-next").onclick = () => onTransport("next");
    byId("demo-prev").onclick = () => onTransport("prev");
    return { onTransport };
  })();
}

void start();
