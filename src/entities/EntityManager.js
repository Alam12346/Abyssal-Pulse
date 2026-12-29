import * as THREE from 'three';
import {
  BASE_MAX_HP,
  BASE_RADIUS,
  BASE_SWIM_SPEED,
  MAGNET_PULL_RATIO,
  SAFE_ZONE_DAMAGE_RATE,
  SEAWEED_SPEED_MULT,
  SPAWN_PROTECTION_SECONDS,
  STAGE_SPEED_MULT,
  expToNextLevel,
  growthStageForLevel,
  maxHpForLevel,
  radiusForLevel,
} from '../config/balance.js';
import { catalog } from '../config/catalog.js';

const BOT_NAMES = [
  'Nautilus', 'Lumina', 'Vesper', 'Krakel', 'Abyssal', 'Siren', 'Trench', 'Pelagic',
  'Manta', 'Benthic', 'Coralline', 'Hadal', 'Zephyr', 'Phosphor', 'Calypso', 'Nereid',
  'Cobalt', 'Orchid', 'Mirage', 'Nocturne', 'Tempest', 'Riptide', 'Vortex', 'Aurelia',
  'Drifter', 'Glacier', 'Nebula', 'Phantom', 'Pulse',
];

export class EntityManager {
  constructor({
    scene,
    arena,
    planktonManager,
    pickupManager,
    jellyfishFactory,
    audioManager = null,
    playerSkinId = 'skin_cyan_default',
    playerTrailId = 'trail_none',
    botCount = 29,
    onPlayerCoin = null,
    onPlayerHit = null,
    onPlayerEliminated = null,
    onKillFeed = null,
  }) {
    this.scene = scene;
    this.arena = arena;
    this.plankton = planktonManager;
    this.pickups = pickupManager;
    this.factory = jellyfishFactory;
    this.audio = audioManager;
    this.onPlayerCoin = onPlayerCoin;
    this.onPlayerHit = onPlayerHit;
    this.onPlayerEliminated = onPlayerEliminated;
    this.onKillFeed = onKillFeed;
    this.entities = [];
    this.eliminationOrder = [];
    this.matchTime = 0;

    this.player = this.spawnEntity({
      id: 'player',
      name: 'Player',
      isPlayer: true,
      skinId: playerSkinId,
      trailId: playerTrailId,
    });

    const clampedBots = Math.max(0, Math.min(29, botCount));
    for (let i = 0; i < clampedBots; i += 1) {
      const randomSkin = catalog.skins[i % catalog.skins.length].id;
      const randomTrail = catalog.trails[i % catalog.trails.length].id;
      this.spawnEntity({
        id: `bot_${String(i + 1).padStart(2, '0')}`,
        name: BOT_NAMES[i % BOT_NAMES.length],
        isPlayer: false,
        skinId: randomSkin,
        trailId: randomTrail,
      });
    }
  }

  spawnEntity({ id, name, isPlayer, skinId, trailId }) {
    const mesh = this.factory.createJellyfish({ name, level: 1, kills: 0, skinId, trailId });
    const spawnPos = isPlayer
      ? this.arena.randomValidPoint(BASE_RADIUS + 2)
      : this.arena.randomValidPoint(BASE_RADIUS + 2);
    if (isPlayer && spawnPos.length() > this.arena.radius * 0.45) {
      spawnPos.setLength(this.arena.radius * 0.3);
      if (this.arena.isInsideObstacle(spawnPos, BASE_RADIUS + 2)) {
        spawnPos.copy(this.arena.randomValidPoint(BASE_RADIUS + 2));
      }
    }
    mesh.position.copy(spawnPos);

    const entity = {
      id,
      name,
      isPlayer,
      alive: true,
      mesh,
      position: mesh.position,
      velocity: new THREE.Vector3(),
      radius: BASE_RADIUS,
      level: 1,
      stage: growthStageForLevel(1),
      exp: 0,
      totalPlanktonCollected: 0,
      hp: BASE_MAX_HP,
      maxHp: BASE_MAX_HP,
      kills: 0,
      maxLevelReached: 1,
      maxBiomassReached: 0,
      spawnProtectionRemaining: SPAWN_PROTECTION_SECONDS,
      skinId,
      trailId,
      activeBoosts: {
        extraStingsRemaining: 0,
        speedRemaining: 0,
        radarRemaining: 0,
        magnetRemaining: 0,
      },
      stingTargets: [],
      rank: null,
    };
    this.entities.push(entity);
    return entity;
  }

  getSwimSpeed(entity) {
    let speed = BASE_SWIM_SPEED * (STAGE_SPEED_MULT[entity.stage] || 1);
    if (entity.activeBoosts.speedRemaining > 0) speed *= 1.1;
    if (this.arena.isInsideSeaweed(entity.position)) speed *= SEAWEED_SPEED_MULT;
    return speed;
  }

  getMagnetPullRadius(entity) {
    if (entity.activeBoosts.magnetRemaining <= 0) return 0;
    const ratio = MAGNET_PULL_RATIO[entity.stage] || 1.0;
    return entity.radius * (1 + ratio);
  }

  addExp(entity, amount) {
    if (!entity.alive || amount <= 0) return;
    entity.exp += amount;
    entity.totalPlanktonCollected += amount;
    entity.maxBiomassReached = Math.max(entity.maxBiomassReached, Math.round(entity.totalPlanktonCollected));

    let leveledUp = false;
    while (entity.exp >= expToNextLevel(entity.level)) {
      entity.exp -= expToNextLevel(entity.level);
      entity.level += 1;
      leveledUp = true;
      const previousMaxHp = entity.maxHp;
      entity.maxHp = maxHpForLevel(entity.level);
      entity.hp = Math.min(entity.maxHp, entity.hp + (entity.maxHp - previousMaxHp));
      entity.radius = radiusForLevel(entity.level);
      entity.stage = growthStageForLevel(entity.level);
      entity.maxLevelReached = Math.max(entity.maxLevelReached, entity.level);
    }

    if (leveledUp) {
      entity.mesh.userData.updateAppearance(entity.level, entity.kills, entity.radius);
      if (entity.isPlayer) this.audio?.playLevelUp();
    }
  }

  activateItem(entity, itemId) {
    if (!entity?.alive) return false;
    switch (itemId) {
      case 'heal':
        if (entity.hp >= entity.maxHp) return false;
        entity.hp = Math.min(entity.maxHp, entity.hp + entity.maxHp * 0.35);
        break;
      case 'extra_stings':
        entity.activeBoosts.extraStingsRemaining = 60;
        break;
      case 'speed':
        entity.activeBoosts.speedRemaining = 60;
        break;
      case 'radar':
        entity.activeBoosts.radarRemaining = 30;
        break;
      case 'magnet':
        entity.activeBoosts.magnetRemaining = 30;
        break;
      default:
        return false;
    }
    if (entity.isPlayer) this.audio?.playPickup();
    return true;
  }

  applyDamage(target, amount, attacker = null) {
    if (!target.alive || amount <= 0) return;
    if (attacker && target.spawnProtectionRemaining > 0) return;

    target.hp -= amount;
    target.mesh.userData.triggerHitFlash();
    if (target.isPlayer) this.onPlayerHit?.(amount, attacker);

    if (target.hp <= 0) {
      target.hp = 0;
      target.alive = false;
      target.stingTargets = [];
      target.mesh.visible = false;

      const aliveBefore = this.getAliveCount() + 1;
      target.rank = aliveBefore;
      this.eliminationOrder.push(target);

      if (attacker && attacker !== target) {
        attacker.kills += 1;
        attacker.mesh.userData.updateAppearance(attacker.level, attacker.kills, attacker.radius);
        this.onKillFeed?.(attacker, target);
      }

      this.plankton.dropCorpse(target.totalPlanktonCollected, target.position);
      if (target.isPlayer) {
        this.audio?.playDeath();
        this.onPlayerEliminated?.(target, attacker);
      }
    }
  }

  resolveObstacleAndBoundary(entity) {
    for (let i = 0; i < this.arena.colliders.length; i += 1) {
      const collider = this.arena.colliders[i];
      const offset = entity.position.clone().sub(collider.center);
      const minimumDistance = collider.radius + entity.radius;
      if (offset.lengthSq() < minimumDistance * minimumDistance) {
        if (offset.lengthSq() === 0) offset.set(1, 0, 0);
        offset.setLength(minimumDistance);
        entity.position.copy(collider.center).add(offset);
        const normal = offset.normalize();
        const dot = entity.velocity.dot(normal);
        if (dot < 0) entity.velocity.addScaledVector(normal, -dot);
      }
    }
    this.arena.clampPosition(entity.position, entity.radius);
  }

  update(delta, timeSec) {
    this.matchTime += delta;
    for (let i = 0; i < this.entities.length; i += 1) {
      const entity = this.entities[i];
      if (!entity.alive) continue;

      if (entity.spawnProtectionRemaining > 0) {
        entity.spawnProtectionRemaining = Math.max(0, entity.spawnProtectionRemaining - delta);
      }

      const boosts = entity.activeBoosts;
      if (boosts.extraStingsRemaining > 0) boosts.extraStingsRemaining = Math.max(0, boosts.extraStingsRemaining - delta);
      if (boosts.speedRemaining > 0) boosts.speedRemaining = Math.max(0, boosts.speedRemaining - delta);
      if (boosts.radarRemaining > 0) boosts.radarRemaining = Math.max(0, boosts.radarRemaining - delta);
      if (boosts.magnetRemaining > 0) boosts.magnetRemaining = Math.max(0, boosts.magnetRemaining - delta);

      const magnetRadius = this.getMagnetPullRadius(entity);
      const eaten = this.plankton.collectAndPullForEntity(entity.position, entity.radius, magnetRadius, delta);
      if (eaten.gainedExp > 0) {
        this.addExp(entity, eaten.gainedExp);
        entity.hp = Math.min(entity.maxHp, entity.hp + eaten.gainedHp);
        if (entity.isPlayer) this.audio?.playEat(eaten.ateLarge);
      }

      const picked = this.pickups.collectInRange(entity.position, entity.radius);
      for (let p = 0; p < picked.length; p += 1) {
        const item = picked[p];
        if (item.type === 'coin') {
          if (entity.isPlayer) {
            this.onPlayerCoin?.(item.value);
            this.audio?.playPickup();
          }
        } else {
          this.activateItem(entity, item.id);
        }
      }

      if (!this.arena.isInsideSafeZone(entity.position, entity.radius * 0.5)) {
        this.applyDamage(entity, entity.maxHp * SAFE_ZONE_DAMAGE_RATE * delta, null);
      }

      if (entity.alive) {
        entity.mesh.userData.update(timeSec, entity.velocity, entity.spawnProtectionRemaining, delta);
      }
    }
  }

  getAliveEntities() {
    return this.entities.filter((entity) => entity.alive);
  }

  getAliveCount() {
    let count = 0;
    for (let i = 0; i < this.entities.length; i += 1) {
      if (this.entities[i].alive) count += 1;
    }
    return count;
  }

  getLeaderboard(limit = 5) {
    return this.entities
      .slice()
      .sort((a, b) => {
        if (a.alive !== b.alive) return a.alive ? -1 : 1;
        if (b.level !== a.level) return b.level - a.level;
        if (b.totalPlanktonCollected !== a.totalPlanktonCollected) return b.totalPlanktonCollected - a.totalPlanktonCollected;
        return b.kills - a.kills;
      })
      .slice(0, limit);
  }

  getPlayerFinalRank() {
    if (!this.player.alive && this.player.rank !== null) return this.player.rank;
    const sorted = this.getLeaderboard(this.entities.length);
    return sorted.indexOf(this.player) + 1;
  }

  dispose() {
    this.entities.forEach((entity) => this.factory.disposeJellyfish(entity.mesh));
    this.entities = [];
  }
}
