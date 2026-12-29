# ABYSSAL PULSE — Agent Coding Rules

1. **Read First:** Always treat `Rules.md` as the single source of truth for all numbers/balance, `Architecture.md` for folder structure, and `Schema.md` for data shapes. Never invent conflicting constants.
2. **Modular Code Only:** Follow the folder layout in `Architecture.md`. Never dump the entire game into a single `index.html` or monolithic JS file.
3. **Zero External Assets:** Do NOT load external textures, GLB/OBJ models, fonts, or MP3/WAV audio URLs that could 404. Use procedural Three.js geometry, Canvas sprites, and Web Audio API.
4. **Mandatory Performance Rules:**
   - Render all small plankton in **1** `THREE.InstancedMesh` and all Large RGB plankton in **1** `THREE.InstancedMesh`.
   - Use low-poly `IcosahedronGeometry(r, 0)` for plankton with shadows disabled.
   - Use object pooling; never instantiate/dispose plankton meshes per eat event.
   - Hard-cap death corpse bursts at **40–60 orbs** max.
5. **Strict Controls & UX:**
   - Mouse aiming MUST NOT be inverted.
   - `Space` is Speed Boost (`1` plankton EXP/sec cost) and must call `preventDefault()`.
   - Never add Login, Exit, Seasonal Theme, or live multiplayer server code. Keep Online badged as `Coming Soon`.
   - Persist session state strictly in `sessionStorage` with **30 starting demo coins**.
6. **Work Incrementally:** Complete only the phase requested in `Task.md`, keep edits minimal and clean, and verify zero runtime/console errors before finishing.