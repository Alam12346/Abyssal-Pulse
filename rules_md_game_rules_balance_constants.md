# Rules & Balance Constants — ABYSSAL PULSE

> **Single Source of Truth:** All gameplay math and balance constants MUST live in `src/config/balance.js` and match this document exactly. Do not hardcode magic numbers inside gameplay modules.

## 1. Arena Scale & Environment
Center of arena is always `(0, 0, 0)`.

| Match Duration | `ARENA_RADIUS` | Small Plankton | Large RGB Plankton (5%) | Avg. Plankton Spacing |
| :--- | :---: | :---: | :---: | :---: |
| **5 min (Fast)** | `100` units | `450` | `22` | `~11.7` units |
| **10 min (Default)** | `125` units | `650` | `32` | `~12.9` units |
| **15 min (Standard)** | `150` units | `850` | `42` | `~14.1` units |
| **Custom (`M` min)** | `clamp(80 + M * 4.5, 90, 160)` | `450–850` scaled | `round(small * 0.05)` | `~12–14` units |

* **Hard Boundary Clamp:** Every entity (player, bots, plankton, pickups) is strictly clamped to `distanceFromCenter <= ARENA_RADIUS - entityRadius`.
* **Shrinking Safe Zone:** Over the match duration, `safeRadius` shrinks in 4 stages:
  * Stage 1 (`0%–35%` time): `100%` of `ARENA_RADIUS`
  * Stage 2 (`35%–65%` time): `65%` of `ARENA_RADIUS`
  * Stage 3 (`65%–85%` time): `38%` of `ARENA_RADIUS`
  * Stage 4 (`85%–100%` time): `20%` of `ARENA_RADIUS`
  * Damage outside safe zone: `3% Max HP / sec` + pulsing red screen edge warning.
* **Obstacles:**
  * **Rocks & Shipwrecks:** Solid colliders (sphere/capsule/OBB). Block movement and block Auto-Sting line-of-sight (safe shelter for small jellyfish).
  * **Seaweed:** Non-solid visual cover; optional slight drag (`-5%` speed while inside).

## 2. Leveling, Linear Growth & Stats (Decoupled HP & Biomass)
Level is **unlimited**. HP and Biomass/Level are **separate**.

* **EXP Required per Level (Linear `10 * L`):**
  * Formula: `expToNextLevel(L) = 10 * L`
  * Examples: `L1→2`: 10 | `L3→4`: 30 (total 60) | `L6→7`: 60 (total 210) | `L9→10`: 90 (total 450) | `L12→13`: 120 (total 780).
* **Base Stats at Level 1:**
  * `BASE_RADIUS = 1.50` units
  * `BASE_MAX_HP = 100`
  * `BASE_STING_DPS = 18`
  * `BASE_SWIM_SPEED = 12.0` units/sec
* **Linear Per-Level Growth:**
  * **Radius:** `+25%` of base per level → `r(L) = 1.50 * (1 + 0.25 * (L - 1))`
    * L1: `1.50` | L3: `2.25` | L4: `2.63` | L7: `3.75` | L9: `4.50` | L10: `4.88` | L20: `8.63`
  * **Max HP:** `+5%` of base per level → `maxHP(L) = 100 * (1 + 0.05 * (L - 1))`
  * **Sting Damage (DPS):** `+4%` of base per level → `dps(L) = 18 * (1 + 0.04 * (L - 1))`
  * **Size Speed Penalty:** `-2%` per growth stage above Small (`Small`: 0%, `Medium`: -2%, `Large`: -4%, `Large+`: -6%) so smaller jellyfish remain slightly nimbler.

## 3. Growth Stages & Auto-Sting Combat
| Stage | Level Range | Max Simultaneous Targets | Sting Reach (from outer bell edge) |
| :--- | :---: | :---: | :--- |
| **Small** | `1–3` | `1` | `1.50 + 0.15 * (L - 1)` units *(~100%→80% of r)* |
| **Medium** | `4–6` | `2` | `1.50 + 0.15 * (L - 1)` units *(~74%→67% of r)* |
| **Large** | `7–8` | `3` | `1.50 + 0.15 * (L - 1)` units *(~64%→62% of r)* |
| **Large+** | `9+` | `3` | `1.50 + 0.15 * (L - 1)` units *(~60%→53% of r)* |

* **Why This Formula:** Smaller jellyfish can never "free-kite" a larger jellyfish from outside the giant's sting range, while percentage reach still drops sharply with level so giants never become unfair.
* **Spawn Protection:** Every participant is invulnerable and cannot deal sting damage for the first **`5.0` seconds** of the match (shown with a translucent cyan shield halo).
* **Line of Sight (LOS):** Auto-sting lightning arcs require an unobstructed ray between the two jellyfish; solid rocks and shipwrecks block sting damage.
* **Spacebar Speed Boost:** Holding `Space` increases speed by `+35%` (`BASE_BOOST_MULT = 1.35`). Every `1.0` second held deducts **1 plankton worth of EXP** (cannot drop below `0` EXP at Level 1).

## 4. Food, Corpse Drops & Respawn
* **Small Plankton:**
  * Radius: `0.30` units (low-poly `IcosahedronGeometry(0.3, 0)`).
  * Value: `+1` EXP, `+4` HP.
  * Respawn: **`10` seconds** after being eaten at a new random valid position inside the arena.
* **Large RGB Plankton:**
  * Radius: `0.90` units (`3x` small plankton), animated RGB emissive cycle.
  * Population: `5%` of small plankton count.
  * Value: `+10` EXP, `+25` HP.
  * Respawn: **`10` seconds** after being eaten at a new random valid position.
* **Corpse Drop on Death (Capped Anti-Lag):**
  * Killed jellyfish drops **`60%`** of its total collected plankton value.
  * **Hard Cap:** Drops are merged into a maximum of **`40–60` high-value glowing orbs** (never hundreds of individual meshes) to preserve FPS.

## 5. Inverted Magnet Scaling
Active while **Magnet** special item is running (`30` seconds). Pull radius is measured **from the outer bell edge**:

| Stage | Level Range | Pull % of Outer Radius | Example Added Pull Distance |
| :--- | :---: | :---: | :--- |
| **Small** | `1–3` | **`350%`** | `+5.25` to `+7.88` units |
| **Medium** | `4–6` | **`220%`** | `+5.78` to `+7.43` units |
| **Large** | `7–8` | **`130%`** | `+4.88` to `+5.36` units |
| **Large+** | `9+` | **`100%`** | `+4.50` to `+6.75` units |

## 6. Special Items, World Pickups & Economy
* **World Spawn Rules:** At match start, spawn **`2` instances of each special item** (`Heal`, `Extra Stings`, `Speed`, `Radar`, `Magnet`) plus roaming **`Coin`** pickups (`Coin = 1`). Special items respawn **`40` seconds** after collection at a new random valid position.
* **Demo Starting Balance:** **`30` Coins** (stored in `sessionStorage` so recruiters/testers can immediately try the Shop).
* **Shop Items (Usable in-match via hotkeys `1–5`):**

| Key | Item | Effect | Duration | Shop Price |
| :---: | :--- | :--- | :---: | :---: |
| `1` | **Heal** (Emerald Green) | Instantly restores **`+35%` Max HP** | Instant | **`9` coins** |
| `2` | **Extra Stings** (Electric Purple) | **`+1` simultaneous auto-sting target** | `60` sec | **`11` coins** |
| `3` | **Speed** (Cyan Blue) | **`+10%` movement speed** | `60` sec | **`7` coins** |
| `4` | **Radar** (Golden Yellow) | Shows **5 nearest enemies** on minimap + `▲`/`▼` elevation | `30` sec | **`5` coins** |
| `5` | **Magnet** (Rose Magenta) | Pulls plankton within inverted Magnet radius | `30` sec | **`13` coins** |

* **Cosmetics:** Skins and Trails are **100% cosmetic** (zero stat bonuses / non-pay-to-win).
* **Match-End Coin Rewards (scaled proportionally if total participants < 30):**
  * Rank `1`: **`30` coins**
  * Rank `2`: **`20` coins**
  * Rank `3–4`: **`15` coins**
  * Rank `5–9`: **`11` coins**
  * Rank `10–19`: **`5` coins**
  * Rank `20–30`: **`2` coins**