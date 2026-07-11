export interface PlaybackState {
  playing: boolean;
  trackId: string | null;
  albumArtDataUri: string | null;
}

export type HostToWebview = { type: "playbackState"; state: PlaybackState };

export type TransportCommand = "play" | "pause" | "next" | "prev";

export type WebviewToHost = { type: "command"; command: TransportCommand };
