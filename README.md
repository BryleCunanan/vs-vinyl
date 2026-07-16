# vs-vinyl

A pixel-art record player for VS Code, powered by Spotify (remote control +
visualizer — audio plays on your real Spotify device).

## Status

Animation engine + record player scene complete, running on generated
placeholder art and a demo mode. Spotify auth/polling not yet wired.

## Dev loop

- `npm run watch` + F5 → Extension Development Host → command
  "vs-vinyl: Start Player".
- Demo buttons under the canvas fake playback events (play/pause/next/prev)
  so every animation is testable without Spotify.
- `npm test` — unit tests for scale math, palette quantize, and the
  animation state machine.

## Dropping in art

See `media/scenes/recordPlayer/README.md`. Design spec:
`docs/superpowers/specs/2026-07-11-vinyl-animation-design.md`.
