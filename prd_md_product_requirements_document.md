# Product Requirements Document (PRD) — ABYSSAL PULSE

## 1. Product Overview
* **Title:** ABYSSAL PULSE
* **Genre:** 3D Bioluminescent Deep-Sea Arena Survival / Battle Royale
* **Platform:** Web Browser (Desktop primary, Mobile touch fallback supported)
* **Purpose:** Zero-cost static portfolio showcase demonstrating procedural 3D WebGL (Three.js), modular game architecture, real-time AI behavior, and performance optimization.
* **Hosting Model:** 100% static client-side (e.g., GitHub Pages). Zero backend, zero login, zero recurring cost.

## 2. Core Design Pillars
1. **True 3D Free Movement:** Players swim freely in X, Y, and Z axes inside a bounded spherical deep-sea arena—not a flat 2D plane.
2. **Risk vs. Reward (Separate HP & Biomass):** HP and Biomass/Level are decoupled. A large jellyfish with low HP still looks massive and threatening, creating comeback opportunities for smaller players.
3. **Fair Scaling:** Linear growth, diminishing percentage sting reach, slight speed penalty for large jellyfish, and inverted magnet scaling prevent runaway "unstoppable giant" snowballing.
4. **Instant Portfolio Accessibility:** No sign-up wall. Users land on an animated 3D deep-sea lobby, start with **30 demo coins** stored in `sessionStorage`, and can immediately test the Shop, Inventory, and Solo vs. Bots match.

## 3. Scope Breakdown

### Phase 1 — MVP (Active Build Target)
* **Landing Lobby:** Clean centered UI over a live animated 3D ocean scene with **Play**, **Shop**, and **Inventory** buttons.
* **Solo vs. Bots Battle Royale:** Up to **30 total participants** (1 player + up to 29 AI bots).
* **Match Duration Options:** `5 min`, `10 min`, `15 min`, or `Custom` (minutes).
* **Core Systems:**
  * Spherical bounded arena (`R = 100 / 125 / 150` based on duration) with shrinking safe zone.
  * Solid underwater obstacles (rocks, shipwrecks) that block movement and auto-sting line-of-sight, plus non-solid seaweed.
  * 5-second Spawn Protection at match start.
  * 3-stage Auto-Sting combat with lightning arcs and visual hit feedback.
  * Small Plankton + Large RGB Plankton + capped corpse burst drops (*Slither.io* style).
  * 5 Special Items (world pickups + purchasable in Shop, usable via hotkeys `1–5`).
  * Cosmetic-only Skins & Trails (non-pay-to-win).
  * Circular 2D Minimap (top-left) with elevation indicators (`▲` / `▼`).
  * Settings modal: Graphics Quality (`Low / Medium / High`), separate Mouse & Touch sensitivity, Audio Mute, and Language (`EN | ID`).
  * `sessionStorage` persistence (resets when tab/browser closes, survives accidental page refresh).

### Phase 2 — Future Scope (Out of Scope for MVP)
* **Online Multiplayer:** Displayed in the Play modal as a disabled/badged **`Coming Soon`** option. No live networking backend is built in Phase 1.
* **Cloud Accounts / Leaderboards:** Excluded to preserve zero-cost static hosting.

## 4. Acceptance Criteria
* Game loads and runs cleanly with zero console errors and **zero external image/audio asset dependencies**.
* Maintains smooth frame rate with 30 active jellyfish, 850 plankton orbs (via `InstancedMesh`), and multiple simultaneous corpse bursts.
* Players can buy at least one item or cosmetic with the **30 starting demo coins**, view it in Inventory, equip/use it, and earn match-end reward coins.
* Closing and reopening the browser tab cleanly resets session coins, inventory, and cosmetics back to defaults.
* Clicking `Space` activates Speed Boost (1 plankton worth of EXP/sec cost) and never scrolls the page; `Ctrl+C` shortcut is suppressed in-game.