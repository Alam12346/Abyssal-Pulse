# ABYSSAL PULSE

**3D Bioluminescent Deep-Sea Arena Survival Game** built with Vanilla JS, Three.js, Vite, and Web Audio API — 100% static with zero external assets and zero backend.

## Play Now
- **Live Demo (GitHub Pages):** https://alam12346.github.io/Abyssal-Pulse/

*(Start instantly with **30 demo coins** stored in `sessionStorage` — closing the tab resets session progress.)*

## Features
- **True 3D Swimming:** Full X/Y/Z movement inside a shrinking spherical deep-sea arena (`R = 100 / 125 / 150`) with solid rock/shipwreck cover and seaweed.
- **Anti-Lag Instanced Rendering:** `450–850` small plankton + `5%` Large RGB plankton rendered with `THREE.InstancedMesh` + capped `40–60` orb corpse drops.
- **Fair Auto-Sting Combat:** Decoupled HP & Biomass, linear growth (`10 * L` EXP), `1/2/3` targets (`+1` with Extra Stings), obstacle line-of-sight blocking, `5s` Spawn Protection halo, and Inverted Magnet scaling.
- **Smart AI Bots:** Up to `29` bots (`30` total participants) that avoid the shrinking zone and obstacles, flee, hunt weak prey, rush corpse orbs, and forage.
- **Shop, Inventory & Audio:** `5` Special Items (`1–5` hotkeys), cosmetic-only Skins & Trails, circular 2D Radar Minimap with `▲`/`▼` elevation markers, `EN | ID` language toggle, `Low / Medium / High` graphics presets, and procedural Web Audio SFX.

## Controls
- **Desktop:** Click inside the arena for Pointer Lock (non-inverted mouse aim), `WASD` swim, hold `Space` for Speed Boost (`1` plankton EXP/sec), `1–5` use items, `Esc` pause.
- **Mobile:** Automatic virtual thumbstick, right-side drag aim, Boost button, and tappable `1–5` hotbar.

## Local Development
```bash
npm install
npm run dev
```
Production build:
```bash
npm run build
```
