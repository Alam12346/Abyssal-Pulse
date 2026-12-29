# Visual, UX & Control Design — ABYSSAL PULSE

## 1. Visual Direction: Bioluminescent Deep Sea
* **Atmosphere:** Deep navy-to-abyssal-black gradient background with exponential depth fog (`FogExp2`), subtle volumetric light shafts from above, and drifting glowing **marine snow** particles to convey 3D speed and depth.
* **Seabed Environment:** Procedural deep-ocean terrain cluster with mossy rock formations, swaying seaweed ribbons, and sunken shipwreck silhouettes that serve as both landmarks and tactical cover.
* **Procedural Jellyfish:** Translucent pulsing bell dome (`MeshPhysicalMaterial` / `MeshStandardMaterial` with emissive glow) + animated curved tentacles trailing dynamically behind velocity. No external image textures.
* **Boundary Sphere:** Geodesic wireframe / hex-grid sphere at `ARENA_RADIUS` that subtly pulses and brightens when the player is within `15` units of the edge.
* **Visual Feedback:**
  * **Auto-Sting Arcs:** Jagged bioluminescent lightning splines connecting tentacles between attacker and target(s).
  * **Damage Hit:** Brief orange-red emissive flash + subtle camera micro-shake.
  * **Spawn Protection:** Soft cyan shimmering bubble halo for the first `5` seconds.

## 2. Lobby Layout (Clean, Minimalist, No Login / No Exit)
Rendered over the live animated 3D deep-sea ocean camera drift.
* **Center:**
  * Bold glowing title: **`ABYSSAL PULSE`**
  * 1-line tagline: *"Swim, grow, sting and outlast the deep."*
  * Stacked rounded primary buttons:
    1. **`PLAY`** (Golden Yellow)
    2. **`SHOP`** (Electric Cyan / Glass)
    3. **`INVENTORY`** (White / Glass)
* **Top-Right:** Language toggle (`EN | ID`), Help (`?`), Settings (`⚙`), Fullscreen toggle, Audio Mute.
* **Bottom-Left:** `Changelog` button + optional `Credits / GitHub` link.
* **Removed Intentionally:** `Exit`, `Login`, `Guest Profile Card`, `Seasonal Theme`, duplicate `Shop/Inventory` links, and dead social/mail icons.

## 3. Modals
* **Play Setup Modal:**
  * Mode selector: **`Solo (vs Bots)`** (active) and **`Online Multiplayer`** (badged **`Coming Soon`**, disabled).
  * Duration: `5 min` / `10 min` / `15 min` / `Custom`.
  * Bot Count slider: `1` to `29` (max `30` total participants).
* **Shop & Inventory Modals:**
  * Displays current **Coin balance** (starting demo balance: `30`).
  * Tabs: `Special Items`, `Skins`, `Trails`.
  * Clear label: *"Skins & Trails are purely cosmetic."*
* **Settings Modal:**
  * Graphics Quality: `Low` (shadows off, reduced particles, lower fog detail) / `Medium` / `High`.
  * **Mouse Sensitivity** slider (PC) & **Touch/Joystick Sensitivity** slider (Mobile).
  * Master Audio Volume & Mute toggle.

## 4. In-Game HUD (Glassmorphism Dark-Transparent Panels)
* **Top-Left:** Circular **2D Minimap** showing arena radius, shrinking safe zone ring, player directional arrow, dense corpse clusters, and (when Radar boost is active) the **5 nearest enemies** with elevation indicators (`▲` above / `▼` below player altitude).
* **Top-Center:** Match countdown timer (`MM:SS`) and Alive counter (e.g., `24/30`).
* **Top-Right:** Compact **Leaderboard** (Top 5 showing **Name, Level, and Kills**) + Pause/Mute button.
* **Above Every Jellyfish (World-Space Sprite):** Minimal floating label showing **Name, Level, and Total Kills**.
* **Bottom-Center:** HP bar, Biomass/Level progress bar (showing Stage + active sting slots e.g., `2/3`), and **Item Hotbar (`1–5`)** with stock count and active boost countdown rings.

## 5. 3D Controls
* **Desktop (V1.3 Spec):**
  * **Pointer Lock (Non-Inverted):** Moving the mouse left/right/up/down directly steers the jellyfish's 3D swim direction (including vertical pitch).
  * **`W / S`:** Forward / Backward throttle along look direction.
  * **`A / D`:** Strafe Left / Right.
  * **`Space`:** Hold for **Speed Boost** (costs `1` plankton EXP per second). Page scroll prevented.
  * **`Ctrl + C`:** Suppressed during active match.
  * **`1–5`:** Activate owned Special Item from Inventory.
  * **`Esc`:** Release pointer lock & open Pause menu.
* **Mobile Fallback:** Automatically enables a left-side **virtual thumbstick** for movement, right-side **drag area** for 3D camera aim, and dedicated **Boost** + **Item** touch buttons.

## 6. Procedural Audio (Web Audio API)
Zero external MP3 files. Synthesized lightweight SFX:
* Soft bubbly chime on eating plankton (higher pitch for Large RGB).
* Electric crackle pulse during active auto-sting.
* Rising harmonic swell on level-up / item pickup.
* Low sub-bass burst on jellyfish death.