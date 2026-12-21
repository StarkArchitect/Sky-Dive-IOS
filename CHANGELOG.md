# Changelog

## 1.5.0 — Living World and always-visible FPS

- Added a persistent FPS chip beside the version badge; FPS is calculated from actual rendered frame count over a measured 500 ms window.
- Added four irregular sandbox events: Thunderstorm, Wind Surge, Earthquake and Arcane Bloom.
- Added dark storm skies, rain, jagged lightning, fire ignition, wind-driven fire spread, tree shake, player knockback, quake shock rings, mild structure damage and meadow regrowth.
- Added WORLD: ON/OFF automatic event control and CHAOS / J manual event trigger.
- Added event scheduling tests to prevent immediate repeats and keep automatic intervals within the defined range.
- Added tests for measured FPS calculation and integration checks for the live overlay and world event hooks.
- Bumped web release and PWA cache to v1.5.0.


## 1.4.0 — Rift Skyfall world event

- Added a summonable meteor storm to the sandbox: a sky rift opens, nine marked meteors fall, then a Titan meteor strikes the centre.
- Added warning rings, falling meteor models, ember trails, impact shockwaves and camera shake.
- Impacts scar and ignite the meadow; the Titan strike can shatter nearby structures and knock the player back.
- Added the RIFT touch button and K keyboard shortcut; duels remain unaffected.
- Added a cooldown and reset integration; time rewind is locked during the event to keep meteor timing and world history consistent.
- Added regression tests for the meteor plan and event wiring.


## 1.3.0 — Smart performance and graphics management

- Added device-aware Auto quality with sustained-frame-time monitoring and safe adaptive render scaling.
- Added High, Balanced, Performance, Battery and Custom resolution modes.
- Added a live graphics panel with FPS, frame time, render resolution, particle count and device profile.
- Added preset-specific particle emission budgets while leaving gameplay and world simulation unchanged.
- Kept quality choices and custom resolution across launches; versioned PWA cache refreshes installed copies.


## 1.2.0 — Elemental combos

- Added Firestorm: Wind can carry a recent Fire burst forward, igniting burnable meadow along its path.
- Added Blizzard: Wind can carry a recent Frost patch forward, freezing the ground and nearby trees while extinguishing fire.
- Combos require the recent elemental patch to intersect the forward gust path and expire after seven seconds.
- Added on-screen combo notifications and regression tests for path matching and expiry.


## 1.1.3 — Installed-app update reliability

- Generate the service-worker cache name from the package version on every build.
- Ensure installed PWA copies receive new controls and styles instead of continuing to serve an older release cache.


## 1.1.2 — Mobile sprint

- Added a dedicated hold-to-sprint touch control beside Forward.
- Connected touch sprint to the existing movement-speed system; releasing the button returns to normal speed.
- Sprint works while steering with the virtual joystick and holding Forward.
- Movement inputs are cleared safely when the app loses focus, is backgrounded, or is paused.


## 1.1.1 — Mobile movement controls

- Restored the visible on-screen movement joystick by aligning its HTML class with the stylesheet.
- Added a dedicated hold-to-move-forward button for touch devices.
- Allowed forward movement and joystick steering to work together.
- Kept movement input active only while the relevant control is held.


## 1.1.0 — Mobile and installability update

- Added touch-first Pause/Resume, graphics quality presets, fullscreen, and show/hide controls.
- Added a PWA manifest, application icon, and same-origin runtime cache for previously loaded assets.
- Added camera shutdown on game pause and when the page is backgrounded.
- Fixed touch casting while camera hand tracking is active.
- Preserved the MIT Small Magic 2.2.1 sandbox engine and existing spell mechanics.
