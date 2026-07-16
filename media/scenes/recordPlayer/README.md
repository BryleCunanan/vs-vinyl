# Record player assets — drop-in guide

Place hand-drawn sprite sheets here as PNG, transparent background,
horizontal strips (frame 0 leftmost). Missing files fall back to generated
placeholders, so partial art is fine.

Filenames, frame sizes, and frame counts must match the manifest in
`src/webview/scenes/recordPlayer/RecordPlayerScene.ts`. Current expectations
(fw×fh per frame @ native 160×144):

| file             | frames | frame size | content                                  |
| ---------------- | ------ | ---------- | ---------------------------------------- |
| backdrop.png     | 4      | 160×144    | ambient loop (any frame count works)     |
| body.png         | 1      | 160×144    | player body, platter hole empty          |
| discSpin.png     | 10     | 96×56      | groove loop; label area flat solid color |
| discDrop.png     | 8      | 96×56      | above platter → settle (reversed = lift) |
| armEngage.png    | 10     | 44×64      | parked → over disc → lowered             |
| armPauseLift.png | 3      | 44×64      | slight lift from playing pose            |
| btnPrev.png      | 3      | 16×12      | frame 0 rest, 1+ pressed                 |
| btnPlay.png      | 3      | 16×12      | frame 0 rest, 1+ pressed                 |
| btnNext.png      | 3      | 16×12      | frame 0 rest, 1+ pressed                 |

Frame counts/sizes are adjustable — change the manifest entry to match the
art, not the other way around. Geometry (positions, label ellipse, squash)
lives in `src/webview/scenes/recordPlayer/layout.ts`.
