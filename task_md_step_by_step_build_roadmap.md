# Implementation Roadmap — ABYSSAL PULSE

> **Instructions for AI Agent:** Execute **one phase at a time**. Verify each checklist item in the browser before moving to the next phase.

## Phase 1: Project Setup & Core Config
- [✓] Initialize Vite + Vanilla JS + Three.js project structure matching `Architecture.md`.
- [✓] Create `src/config/balance.js`, `src/config/catalog.js`, and `src/config/i18n.js` matching `Rules.md` and `Schema.md`.
- [✓] Create `src/core/StorageManager.js` using `sessionStorage` with **30 starting demo coins**.
- [✓] **Verify:** `npm run dev` starts cleanly with zero console errors.

## Phase 2: 3D Ocean Scene, Arena & Obstacles
- [✓] Build `SceneManager.js` with deep navy fog, lighting, volumetric light shafts, marine snow, and `Low/Medium/High` quality presets.
- [x] Build `ArenaManager.js` with geodesic boundary sphere (`R = 100 / 125 / 150`), shrinking safe zone ring, solid rocks/shipwrecks (with math colliders), and non-solid seaweed.
- [x] **Verify:** Camera orbits cleanly in lobby mode; boundary glows when approaching edge.

## Phase 3: Procedural Jellyfish & 3D Controls
- [x] Build `JellyfishFactory.js` (pulsing bell dome, trailing tentacles, skin/trail cosmetic support, floating Name/Level/Kills label).
- [x] Build `InputManager.js`: non-inverted Pointer Lock, `W/S/A/D`, `Space` Speed Boost (costs `1` plankton EXP/sec), `Ctrl+C` suppressed, plus Mobile virtual joystick fallback.
- [x] Implement hard boundary clamp and obstacle sliding collision.
- [x] **Verify:** Smooth full 3D swimming in all directions without inverted mouse or page scroll.

## Phase 4: Instanced Plankton, Pickups & Corpse Drops
- [x] Build `PlanktonManager.js` using `THREE.InstancedMesh` + low-poly `IcosahedronGeometry` + object pooling for Small (`450–850`) and Large RGB (`5%`) plankton with `10s` random respawn.
- [x] Implement capped corpse drop (`60%` of collected plankton merged into max `40–60` high-value orbs).
- [x] Build `PickupManager.js` spawning `2` of each special item (`40s` respawn) and roaming coins (`Coin = 1`).
- [x] **Verify:** FPS stays smooth with 850 plankton active and after triggering a large death burst.

## Phase 5: Leveling, Auto-Sting Combat & AI Bots
- [x] Implement decoupled HP/Biomass, linear growth (`+25%` radius, `+5%` HP, `+4%` DPS), `10 * L` EXP curve, and `5s` Spawn Protection halo.
- [x] Build `CombatSystem.js`: `1/2/3` auto-sting targets, fair reach formula `1.50 + 0.15 * (L - 1)`, obstacle LOS blocking, lightning arcs, orange-red hit flash, and camera shake.
- [x] Implement **Inverted Magnet** pull radius (`350% / 220% / 130% / 100%`).
- [x] Build `BotAI.js` for up to `29` smart bots (avoid zone/obstacles, flee, hunt weak targets, rush corpse orbs, forage).
- [x] **Verify:** Small jellyfish cannot free-kite giants; hiding behind a rock blocks auto-sting arcs.

## Phase 6: Lobby, Shop, Inventory, HUD & Minimap
- [x] Build `LobbyUI.js`: centered **Play / Shop / Inventory**, Play modal (with `Online` marked `Coming Soon`), Settings (Graphics + Mouse/Touch sensitivity), Language (`EN | ID`), and Changelog.
- [x] Build `HUD.js`: HP/Biomass bars, active boost timers, `1–5` item hotbar, Top 5 Leaderboard, and `MatchSummaryUI.js` with scaled coin rewards.
- [x] Build `Minimap.js` (top-left circular 2D radar with safe zone ring and `▲`/`▼` elevation markers).
- [x] Add procedural Web Audio SFX in `AudioManager.js`.
- [x] **Verify:** Complete end-to-end flow: buy item with 30 demo coins → play match → trigger item via hotkey → finish match → receive reward coins → close/reopen tab resets to 30 coins.
