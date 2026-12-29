# Technical Architecture — ABYSSAL PULSE

## 1. Tech Stack
* **Bundler:** Vite (fast dev server & static production build for GitHub Pages)
* **Language:** Vanilla JavaScript (ES Modules) — clean, readable, zero framework overhead
* **3D Engine:** Three.js (WebGL)
* **UI Layer:** Lightweight HTML/CSS overlays with glassmorphism styling (synced to state manager)
* **Audio:** Web Audio API procedural synthesizer
* **Persistence:** Browser `sessionStorage` (zero backend, resets on tab/browser close)

## 2. Recommended Folder Structure
```text
/
├── .clinerules
├── PRD.md
├── Architecture.md
├── Design.md
├── Rules.md
├── Schema.md
├── Task.md
├── index.html
├── package.json
└── src/
    ├── main.js                 # Entry point, bootstraps engine & UI
    ├── config/
    │   ├── balance.js          # ALL numeric constants from Rules.md
    │   ├── catalog.js          # Shop items, skins, and trails definitions
    │   └── i18n.js             # EN / ID translation strings
    ├── core/
    │   ├── GameEngine.js       # Fixed/delta loop, state transitions (LOBBY/PLAY/PAUSE/END)
    │   ├── StorageManager.js   # sessionStorage wrapper (30 demo coins default)
    │   ├── InputManager.js     # Non-inverted Pointer Lock, Space boost, mobile fallback
    │   └── AudioManager.js     # Web Audio procedural SFX
    ├── world/
    │   ├── SceneManager.js     # Three.js renderer, camera, lighting, quality presets
    │   ├── ArenaManager.js     # Boundary sphere, shrinking safe zone, seabed obstacles
    │   ├── PlanktonManager.js  # THREE.InstancedMesh + Object Pooling + corpse cap
    │   └── PickupManager.js    # Special items (2 each) & roaming coin pickups
    ├── entities/
    │   ├── JellyfishFactory.js # Procedural pulsing bell, tentacles, cosmetics, label sprite
    │   ├── EntityManager.js    # Player + 29 AI bots lifecycle, spawn protection, death drops
    │   ├── CombatSystem.js     # Auto-sting target selection, LOS raycast, lightning arcs
    │   └── BotAI.js            # Steering AI: forage, hunt, flee, obstacle & zone avoidance
    └── ui/
        ├── LobbyUI.js          # Centered Play/Shop/Inventory, Play modal, Settings, Changelog
        ├── HUD.js              # Bars, hotbar 1–5, leaderboard, floating world-label sync
        ├── Minimap.js          # 2D Canvas circular radar with ▲/▼ elevation markers
        └── MatchSummaryUI.js   # Rank, kills, max biomass, coin reward calculation
```

## 3. Mandatory Anti-Lag & Rendering Pipeline
1. **Single Draw Call for Plankton (`THREE.InstancedMesh`):** All small plankton (`450–850`) share **1** `InstancedMesh`, and all Large RGB plankton (`22–42`) share **1** `InstancedMesh`. Zero individual `THREE.Mesh` objects per plankton.
2. **Low-Poly Geometry:** Plankton uses `IcosahedronGeometry(radius, 0)` (20 triangles each).
3. **No Shadows on Food/Particles:** `castShadow = false` and `receiveShadow = false` for all plankton, pickups, and marine snow.
4. **Object Pooling:** Pre-allocate plankton and lightning arc buffers at match start. When eaten, toggle instance active flag / move scale to `0` and schedule respawn timer (`10s`)—never call `new` or `dispose()` per eaten orb.
5. **Capped Corpse Bursts:** On jellyfish death, convert `60%` of its total collected plankton value into a maximum of **`40–60` high-value orbs** pooled in the corpse buffer.
6. **Graphics Quality Presets (`Low / Medium / High`):**
   * `Low`: Disable shadows, halve marine snow particles, `pixelRatio = 1`, simpler bell material.
   * `Medium`: Soft lighting, moderate particles, `pixelRatio = min(dpr, 1.5)`.
   * `High`: Full bloom/glow feel, dense marine snow, `pixelRatio = min(dpr, 2)`.

## 4. Collision & Line-of-Sight (LOS)
* Separate visual meshes from lightweight math colliders (`SphereCollider` / `CapsuleCollider`) stored in `ArenaManager`.
* **Obstacle Collision:** Push entities smoothly out along surface normal.
* **Auto-Sting LOS:** Simple ray-vs-sphere / ray-vs-AABB intersection check before applying sting damage so small jellyfish can hide behind rocks and shipwrecks.
* **Boundary Clamp:** Executed at the end of every physics step:
  `if (pos.length() > ARENA_RADIUS - entity.radius) pos.setLength(ARENA_RADIUS - entity.radius);`

## 5. Bot AI State Machine
Priority order per tick (throttled every `100–150ms` per bot for CPU savings):
1. **Stay Inside Safe Zone / Avoid Obstacles:** Highest steering weight.
2. **Flee:** If HP `< 35%` or a much larger enemy is within sting threat range.
3. **Hunt Weakened Enemy:** If enemy HP is low and bot is similar/higher level.
4. **Rush Corpse Cluster:** Prioritize high-value dropped orbs.
5. **Forage:** Seek nearest Large RGB or small plankton.