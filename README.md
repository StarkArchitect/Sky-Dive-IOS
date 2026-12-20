# Sky Dive Web — Small Magic sandbox

Responsive browser port based on the MIT-licensed Small Magic v2.2.1 source. Target platforms: iOS, Android, Windows, macOS and desktop browsers with WebGL 2.

## Controls
Desktop: WASD move, mouse look, left click cast, 1–9 or wheel change spell, Space jump, Shift dash, R restore meadow, V change view, P pause.
Touch: left virtual joystick to move, drag the right side to look, CAST / JUMP / DASH / SPELL / RESTORE controls.
Optional hand camera: choose ENABLE HAND CAMERA and grant permission. Pinch thumb and index to cast; move the palm to aim; open palm selects the next spell; fist selects the previous spell; two fingers change view; thumbs-up jumps. Camera is opt-in. Frames are processed in the browser and are not uploaded or recorded by this project. Camera access requires HTTPS or localhost.

## Assets and licence
This imports the MIT-licensed v2.2.1 code from https://github.com/alan313313/small-magic, which identifies itself as a mirror of the last MIT-licensed upstream tag. Later proprietary Patch releases are not copied. Retain LICENSE, LICENCE-NOTES.md, MISSING_ASSETS.md, public/CREDITS.md and third-party notices.
The default experience is the sandbox. Mixamo wizard/animation files and Sonniss recordings are omitted because their terms do not allow redistribution as standalone files. The built-in procedural game sound, licensed music and UI artwork remain with source credits.
The responsive touch and optional camera adapter in src/web-controls.js is an original addition for this web port.

## Build and publish
Run `npm ci` then `npm run build`; output is written to `dist/`.

For first-time GitHub Pages publishing, open this repository's **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**, and save. Then open **Actions → Deploy Sky Dive Web to GitHub Pages → Run workflow**. Future manual deployments can be started there as well.
