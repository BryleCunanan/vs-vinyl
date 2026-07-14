import type { AssetManifest, Sheet } from "../engine/assets";
import type { PlaybackState, TransportCommand } from "../../shared/messages";

export interface Scene {
  readonly nativeSize: { readonly w: number; readonly h: number };
  readonly manifest: AssetManifest;
  init(sheets: Map<string, Sheet>): void;
  /** Called when a playbackState message arrives (or demo mode fakes one). */
  applyPlayback(state: PlaybackState): void;
  /** Called every frame before draw. dt in seconds. */
  update(dt: number): void;
  draw(ctx: CanvasRenderingContext2D): void;
  /** Native-resolution coordinates. */
  hitTest(x: number, y: number): TransportCommand | null;
  /** Start the visual press feedback for a transport button. */
  press(cmd: TransportCommand): void;
}
