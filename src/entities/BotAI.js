import * as THREE from 'three';
import { BASE_BOOST_MULT, BOOST_EXP_COST_PER_SECOND, stingReachForLevel } from '../config/balance.js';

const _dir = new THREE.Vector3();
const _steer = new THREE.Vector3();
const _targetQuat = new THREE.Quaternion();
const _upAxis = new THREE.Vector3(0, 1, 0);

export class BotAI {
  constructor(arenaManager, planktonManager, entityManager) {
    this.arena = arenaManager;
    this.plankton = planktonManager;
    this.entityManager = entityManager;
    this.botStates = new Map();
    let index = 0;
    this.entityManager.entities.forEach((entity) => {
      if (entity.isPlayer) return;
      this.botStates.set(entity.id, {
        decisionTimer: (index % 6) * 0.022,
        desiredDir: new THREE.Vector3().randomDirection(),
        boosting: false,
        wanderSeed: Math.random() * Math.PI * 2,
      });
      index += 1;
    });
  }

  chooseDirection(bot, state) {
    _steer.set(0, 0, 0);
    state.boosting = false;

    const safeLimit = this.arena.safeRadius - bot.radius - 6;
    const distFromCenter = bot.position.length();
    if (distFromCenter > safeLimit && distFromCenter > 0.01) {
      _dir.copy(bot.position).normalize().negate();
      _steer.addScaledVector(_dir, 4.5);
      state.boosting = bot.exp > 3;
    }

    for (let i = 0; i < this.arena.colliders.length; i += 1) {
      const col = this.arena.colliders[i];
      const safeDist = col.radius + bot.radius + 5;
      const distSq = bot.position.distanceToSquared(col.center);
      if (distSq < safeDist * safeDist && distSq > 1e-4) {
        _dir.subVectors(bot.position, col.center).normalize();
        const weight = 3.5 * (1 - Math.sqrt(distSq) / safeDist);
        _steer.addScaledVector(_dir, weight);
      }
    }

    const lowHp = bot.hp / bot.maxHp < 0.35;
    let nearestThreat = null;
    let nearestThreatDistSq = Infinity;
    let nearestPrey = null;
    let nearestPreyScore = -Infinity;

    const entities = this.entityManager.entities;
    for (let i = 0; i < entities.length; i += 1) {
      const other = entities[i];
      if (!other.alive || other === bot || other.spawnProtectionRemaining > 0) continue;

      const distSq = bot.position.distanceToSquared(other.position);
      const otherThreatRange = bot.radius + other.radius + stingReachForLevel(other.level) + 8;

      if ((lowHp || other.level > bot.level + 1) && distSq < otherThreatRange * otherThreatRange) {
        if (distSq < nearestThreatDistSq) {
          nearestThreatDistSq = distSq;
          nearestThreat = other;
        }
      }

      if (!lowHp && bot.spawnProtectionRemaining <= 0 && distSq < 42 * 42) {
        const preyHpRatio = other.hp / other.maxHp;
        if (preyHpRatio < 0.55 || (bot.level >= other.level && bot.hp / bot.maxHp > 0.55)) {
          const score = (1 - preyHpRatio) * 30 + (bot.level - other.level) * 5 - Math.sqrt(distSq) * 0.4;
          if (score > nearestPreyScore && this.arena.hasLineOfSight(bot.position, other.position)) {
            nearestPreyScore = score;
            nearestPrey = other;
          }
        }
      }
    }

    if (nearestThreat) {
      _dir.subVectors(bot.position, nearestThreat.position).normalize();
      _steer.addScaledVector(_dir, 3.2);
      state.boosting = bot.exp > 2;
    } else if (nearestPrey) {
      _dir.subVectors(nearestPrey.position, bot.position).normalize();
      _steer.addScaledVector(_dir, 2.1);
      state.boosting = bot.exp > 4 && nearestPrey.hp / nearestPrey.maxHp < 0.35;
    } else {
      const targetPos = this.findBestFood(bot);
      if (targetPos) {
        _dir.subVectors(targetPos, bot.position).normalize();
        _steer.addScaledVector(_dir, 1.6);
      } else {
        state.wanderSeed += 0.4;
        _steer.add(new THREE.Vector3(Math.cos(state.wanderSeed), Math.sin(state.wanderSeed * 0.7) * 0.35, Math.sin(state.wanderSeed)));
      }
    }

    if (_steer.lengthSq() > 1e-4) {
      state.desiredDir.copy(_steer).normalize();
    }
  }

  findBestFood(bot) {
    let bestPos = null;
    let bestDistSq = 40 * 40;

    const corpses = this.plankton.corpsePool;
    for (let i = 0; i < corpses.length; i += 1) {
      const orb = corpses[i];
      if (!orb.active) continue;
      const distSq = bot.position.distanceToSquared(orb.position);
      if (distSq < bestDistSq) {
        bestDistSq = distSq;
        bestPos = orb.position;
      }
    }
    if (bestPos) return bestPos;

    bestDistSq = 45 * 45;
    const large = this.plankton.large;
    for (let i = 0; i < large.count; i += 1) {
      if (!large.active[i]) continue;
      const distSq = bot.position.distanceToSquared(large.positions[i]);
      if (distSq < bestDistSq) {
        bestDistSq = distSq;
        bestPos = large.positions[i];
      }
    }
    if (bestPos) return bestPos;

    bestDistSq = 32 * 32;
    const small = this.plankton.small;
    for (let i = 0; i < small.count; i += 3) {
      if (!small.active[i]) continue;
      const distSq = bot.position.distanceToSquared(small.positions[i]);
      if (distSq < bestDistSq) {
        bestDistSq = distSq;
        bestPos = small.positions[i];
      }
    }
    return bestPos;
  }

  update(delta) {
    const entities = this.entityManager.entities;
    for (let i = 0; i < entities.length; i += 1) {
      const bot = entities[i];
      if (bot.isPlayer || !bot.alive) continue;

      const state = this.botStates.get(bot.id);
      if (!state) continue;

      state.decisionTimer -= delta;
      if (state.decisionTimer <= 0) {
        state.decisionTimer = 0.12 + Math.random() * 0.03;
        this.chooseDirection(bot, state);
      }

      let boostMult = 1;
      if (state.boosting && bot.exp > 0) {
        bot.exp = Math.max(0, bot.exp - BOOST_EXP_COST_PER_SECOND * delta);
        boostMult = BASE_BOOST_MULT;
      }

      const speed = this.entityManager.getSwimSpeed(bot) * boostMult;
      const desiredVel = _dir.copy(state.desiredDir).multiplyScalar(speed);
      bot.velocity.lerp(desiredVel, Math.min(1, delta * 5));
      bot.position.addScaledVector(bot.velocity, delta);

      this.entityManager.resolveObstacleAndBoundary(bot);

      if (bot.velocity.lengthSq() > 0.05) {
        _dir.copy(bot.velocity).normalize();
        _targetQuat.setFromUnitVectors(_upAxis, _dir);
        bot.mesh.quaternion.slerp(_targetQuat, Math.min(1, delta * 7));
      }
    }
  }
}
