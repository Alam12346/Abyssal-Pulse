# Data Schema & Storage Contracts — ABYSSAL PULSE

All runtime data, `sessionStorage` persistence, and future multiplayer contracts follow these schemas.

## 1. `sessionStorage` Key (`abyssal_pulse_session_v1`)
Initialized automatically on first load in a new browser tab. Cleared naturally when the tab/browser closes.

```json
{
  "coins": 30,
  "selectedSkinId": "skin_cyan_default",
  "selectedTrailId": "trail_none",
  "ownedSkins": ["skin_cyan_default"],
  "ownedTrails": ["trail_none"],
  "itemInventory": {
    "heal": 0,
    "extra_stings": 0,
    "speed": 0,
    "radar": 0,
    "magnet": 0
  },
  "settings": {
    "language": "en",
    "graphicsQuality": "medium",
    "mouseSensitivity": 1.0,
    "touchSensitivity": 1.0,
    "masterVolume": 0.7,
    "muted": false
  }
}
```

## 2. Shop Catalog Schema (`src/config/catalog.js`)
```json
{
  "items": [
    { "id": "heal", "hotkey": "1", "price": 9, "durationSec": 0, "effect": "+35% Max HP" },
    { "id": "extra_stings", "hotkey": "2", "price": 11, "durationSec": 60, "effect": "+1 sting target" },
    { "id": "speed", "hotkey": "3", "price": 7, "durationSec": 60, "effect": "+10% swim speed" },
    { "id": "radar", "hotkey": "4", "price": 5, "durationSec": 30, "effect": "5 nearest enemies" },
    { "id": "magnet", "hotkey": "5", "price": 13, "durationSec": 30, "effect": "Inverted pull radius" }
  ],
  "skins": [
    { "id": "skin_cyan_default", "name": "Abyssal Cyan", "price": 0, "primaryHex": "#00f0ff", "emissiveHex": "#0088aa" },
    { "id": "skin_solar_gold", "name": "Solar Crown", "price": 25, "primaryHex": "#ffd54f", "emissiveHex": "#ff8f00" },
    { "id": "skin_void_violet", "name": "Void Orchid", "price": 20, "primaryHex": "#c77dff", "emissiveHex": "#7b2cbf" }
  ],
  "trails": [
    { "id": "trail_none", "name": "Default Current", "price": 0, "colorHex": "#00f0ff" },
    { "id": "trail_aurora", "name": "Aurora Ribbon", "price": 18, "colorHex": "#64ffda" },
    { "id": "trail_ember", "name": "Thermal Spark", "price": 22, "colorHex": "#ff7043" }
  ]
}
```

## 3. Runtime Jellyfish Entity State
```json
{
  "id": "player_or_bot_01",
  "name": "Player",
  "isPlayer": true,
  "alive": true,
  "position": { "x": 0, "y": 0, "z": 0 },
  "velocity": { "x": 0, "y": 0, "z": 0 },
  "radius": 1.5,
  "level": 1,
  "exp": 0,
  "totalPlanktonCollected": 0,
  "hp": 100,
  "maxHp": 100,
  "kills": 0,
  "spawnProtectionRemaining": 5.0,
  "skinId": "skin_cyan_default",
  "trailId": "trail_none",
  "activeBoosts": {
    "extraStingsRemaining": 0,
    "speedRemaining": 0,
    "radarRemaining": 0,
    "magnetRemaining": 0
  },
  "stingTargets": []
}
```

## 4. Match Configuration & Summary Schema
```json
{
  "config": {
    "mode": "solo_bots",
    "durationMinutes": 10,
    "arenaRadius": 125,
    "totalParticipants": 30
  },
  "summary": {
    "rank": 1,
    "totalParticipants": 30,
    "kills": 6,
    "maxLevel": 11,
    "maxBiomass": 540,
    "survivalSeconds": 600,
    "coinsEarned": 30
  }
}
```