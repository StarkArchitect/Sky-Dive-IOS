# Sky Dive Web — Small Magic sandbox

**Current web release: v1.5.0** — build-checked before release

Responsive browser port based on the MIT-licensed Small Magic v2.2.1 source. Target platforms: iOS, Android, Windows, macOS and desktop browsers with WebGL 2 support.

## v1.5.0 update

- Added an always-visible live FPS chip beside the game version. It measures rendered frames over a 500 ms elapsed-time window, while the Graphics panel continues to show frame time, render resolution and particle count.
- Added the Living World event director for the sandbox: Thunderstorm, Wind Surge, Earthquake and Arcane Bloom.
- Thunderstorms darken the sky, drive rain through the scene and call lightning down into the meadow, where it can scorch grass and ignite nearby trees.
- Wind surges change the wind field, bend fire spread, shake nearby trees and push the player.
- Earthquakes send expanding ground shock rings, shake the view and can loosen nearby building pieces.
- Arcane Bloom restores burned grass, quenches nearby fire and adds overgrowth marks and floating motes.
- Events occur at irregular intervals, avoid repeating the same event twice in a row, and can be paused with WORLD: ON/OFF or triggered immediately with CHAOS / J.
- Added a weather tint control to the sky; world events remain sandbox-only.

## v1.4.0 update

- Added Rift Skyfall, a sandbox-only world event summoned with the RIFT touch button or K key.
- Opens a rotating sky rift, then rains nine meteors into marked impact zones before a much larger Titan meteor crashes into the centre.
- Ground warning rings appear before each impact so players can dodge.
- Regular impacts scorch the meadow and kindle nearby trees; the final Titan strike hits the building physics and can break nearby structures.
- Impacts create shockwaves, camera shake, fire, smoke and knockback when the player is too close.
- The event follows the world clock, has a recharge period, and is reset when restoring the meadow.
- Time rewind is temporarily unavailable while the rift is active so it cannot rewind the terrain without rewinding the meteor sequence.

## v1.3.0 update

- Replaced the old three-step quality cycle with a Graphics & Performance panel.
- Added device-aware Auto quality with frame-time monitoring and hysteresis-based dynamic render scaling.
- Added High, Balanced, Performance, Battery and Custom render-scale modes, remembered on the device.
- Added live FPS, frame-time, render-resolution, particle-count and device-profile readouts.
- Added adaptive particle emission budgets that reduce transient visual effects in Performance and Battery modes without changing spell or world simulation.
- Versioned the service-worker cache as v1.3.0 so installed browser-app copies fetch the updated quality manager.

## v1.2.0 update

- Added two location-aware elemental spell combos. Fire followed by Wind through the recent fire patch creates a Firestorm that rekindles grass along the gust; Frost followed by Wind through the recent frozen patch creates a Blizzard that freezes the meadow and nearby trees while quenching flames.
- Combo patches must intersect the Wind gust's forward path and expire after a short window.
- Added clear on-screen combo notifications.

## v1.1.3 update

- Versioned the service-worker cache from `package.json` during every production build, so installed PWA copies install fresh assets and retire the previous cache.

## v1.1.2 update

- Added a hold-to-sprint touch button that works with the virtual joystick and Forward button.
- Fixed touch movement input so sprint state is cleared when the game is paused or the page is interrupted.

## v1.1.0 update

- Added an in-game pause/resume button for touchscreens; it uses the original game's pause menu.
- Added graphics presets: Auto, Balanced and Battery. The selected preset is remembered on the device.
- Added fullscreen support where the browser allows it, with a helpful iPhone/iPad fallback.
- Added an installable web-app manifest and app icon for supported browsers.
- Added a service worker that caches the app shell and same-origin assets as they are used. After the first successful online load, previously loaded game assets can be reused offline. The optional hand-camera model still needs an internet connection the first time it is loaded.
- Improved camera privacy/resource handling: camera permission remains opt-in, hand tracking stops when the app is paused or backgrounded, and the video stream is stopped when the player disables the camera.
- Fixed touch CAST so it continues to work while hand-camera mode is enabled.
- Added safe-area spacing and a hide/show control option for small screens.

## Controls

**Desktop:** WASD to move, mouse to look, left-click to cast, 1–9 or the mouse wheel to change spells, Space to jump, Shift to dash, K to summon Rift Skyfall, J to trigger a random world event, R to restore the meadow, V to change view, P to pause.

**Touch:** left virtual joystick to steer, hold FORWARD to move ahead, and hold SPRINT to run faster. Forward and Sprint can be held with separate fingers while steering. Drag the right side of the screen to look, and use CAST / JUMP / DASH / SPELL / RESTORE. Tap **RIFT** to summon the meteor storm or **CHAOS** to trigger a random world event. Use the top **WORLD: ON/OFF** button to enable or pause automatic world events. The top toolbar includes Pause, a Graphics & Performance panel, fullscreen, and control visibility. The quality panel reports live FPS, frame time, render resolution and active particles; Auto can lower or gradually restore resolution based on sustained frame pacing.

**FPS display:** live FPS is now shown in a small badge beside the version number at the top of the screen. The Graphics & Performance panel also shows FPS and frame time.

**Living World:** random weather and hazard events occur in the sandbox every 24–46 seconds after the calm interval. The same event will not repeat immediately. Use **WORLD: ON/OFF** to pause/resume automatic events, or **J** on desktop / **CHAOS** on touch to trigger one now.

**Rift Skyfall:** use K on desktop or the RIFT touch button in the sandbox. A sky portal opens, nine marked meteor strikes rain down, then a Titan meteor hits the centre. Watch the ground warning rings and keep moving. Regular impacts scorch the meadow and kindle trees; the final impact can smash nearby buildings. The rift recharges after use. Time rewind is locked while the event is active.

**Elemental combos:** cast Fire, then select Wind and release it through the recent fire burst to create a Firestorm. Cast Frost, then send Wind through the frozen patch to create a Blizzard. The combo only triggers when the affected patch lies in the gust's forward path and the elemental charge is still fresh.

**Optional hand camera:** choose ENABLE HAND CAMERA and grant browser permission. Pinch thumb and index to cast; move the palm to aim; open palm selects the next spell; make a fist for the previous spell; two fingers change view; thumbs-up jumps. Camera access is never requested before the player chooses it. Video frames are processed in the browser; this project does not upload or record them. The camera is stopped when the game is paused or the page is backgrounded.

Camera access requires HTTPS or localhost. The hand-tracking runtime and model are downloaded on demand from their public hosting locations, so the first camera start needs an internet connection.

## Install and offline play

- **iPhone/iPad:** open the game in Safari, tap Share, then choose **Add to Home Screen**.
- **Android/desktop:** use the browser's **Install app** prompt or **Add to Home Screen** option when offered.
- After the first successful online launch, the service worker pre-caches the complete production build (including game artwork, sound and bundled scripts) on that device. Once the cache is ready, the sandbox can be reopened offline. The optional hand-camera model/runtime still needs an internet connection.

## Assets and licence

This imports the MIT-licensed v2.2.1 code from https://github.com/alan313313/small-magic, which identifies itself as a mirror of the last MIT-licensed upstream tag. Later proprietary Patch releases are not copied. Retain LICENSE, LICENCE-NOTES.md, MISSING_ASSETS.md, public/CREDITS.md and third-party notices.

The default experience is the sandbox. Mixamo wizard/animation files and Sonniss recordings are omitted because their terms do not allow redistribution as standalone files. The built-in procedural sound, licensed music and UI artwork remain with their source credits.

The responsive touch and camera adapter in src/web-controls.js, its stylesheet in public/sky-controls.css, and the install/offline support are additions for this web port.

## Build and publish

Run `npm ci` then `npm run build`; output is written to `dist/`. Pull requests run a separate build validation workflow. Pushes to `main` build and deploy to GitHub Pages.

For first-time GitHub Pages publishing, open this repository's **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**, and save.
