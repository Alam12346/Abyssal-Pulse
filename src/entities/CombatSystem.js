import * as THREE from 'three';
import { STAGE_MAX_TARGETS, stingDpsForLevel, stingReachForLevel } from '../config/balance.js';

const ARC_SEGMENTS = 6;
const MAX_POOLED_ARCS = 90;

export class CombatSystem {
  constructor(scene, arenaManager, entityManager, audioManager = null) {
    this.scene = scene;
    this.arena = arenaManager;
    this.entityManager = entityManager;
    this.audio = audioManager;
    this.arcPool = [];
    this.stingSoundCooldown = 0;
    this.initArcPool();
  }

  initArcPool() {
    for (let i = 0; i < MAX_POOLED_ARCS; i += 1) {
      const positions = new Float32Array((ARC_SEGMENTS + 1) * 3);
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const material = new THREE.LineBasicMaterial({
        color: 0x38f9ff,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const line = new THREE.Line(geometry, material);
      line.frustumCulled = false;
      line.visible = false;
      this.scene.add(line);
      this.arcPool.push(line);
    }
  }

  update(delta) {
    this.stingSoundCooldown = Math.max(0, this.stingSoundCooldown - delta);
    const entities = this.entityManager.entities;
    let activeArcIndex = 0;
    let playerStinging = false;

    for (let i = 0; i < entities.length; i += 1) {
      const attacker = entities[i];
      attacker.stingTargets = [];
      if (!attacker.alive || attacker.spawnProtectionRemaining > 0) continue;

      const baseTargets = STAGE_MAX_TARGETS[attacker.stage] || 1;
      const maxTargets = baseTargets + (attacker.activeBoosts.extraStingsRemaining > 0 ? 1 : 0);
      const reach = stingReachForLevel(attacker.level);
      const dps = stingDpsForLevel(attacker.level);

      const candidates = [];
      for (let j = 0; j < entities.length; j += 1) {
        if (i === j) continue;
        const target = entities[j];
        if (!target.alive || target.spawnProtectionRemaining > 0) continue;

        const maxCenterDist = attacker.radius + target.radius + reach;
        const distSq = attacker.position.distanceToSquared(target.position);
        if (distSq > maxCenterDist * maxCenterDist) continue;
        if (!this.arena.hasLineOfSight(attacker.position, target.position)) continue;

        const surfaceGap = Math.sqrt(distSq) - (attacker.radius + target.radius);
        candidates.push({ target, surfaceGap });
      }

      if (candidates.length === 0) continue;
      candidates.sort((a, b) => a.surfaceGap - b.surfaceGap);

      const chosenCount = Math.min(maxTargets, candidates.length);
      for (let k = 0; k < chosenCount; k += 1) {
        const { target } = candidates[k];
        attacker.stingTargets.push(target.id);
        this.entityManager.applyDamage(target, dps * delta, attacker);

        if (attacker.isPlayer) playerStinging = true;

        if (activeArcIndex < this.arcPool.length) {
          this.drawArc(this.arcPool[activeArcIndex], attacker, target);
          activeArcIndex += 1;
        }
      }
    }

    for (let i = activeArcIndex; i < this.arcPool.length; i += 1) {
      this.arcPool[i].visible = false;
    }

    if (playerStinging && this.stingSoundCooldown <= 0) {
      this.audio?.playSting();
      this.stingSoundCooldown = 0.22;
    }
  }

  drawArc(line, attacker, target) {
    line.visible = true;
    line.material.color.setHex(attacker.activeBoosts.extraStingsRemaining > 0 ? 0xc77dff : 0x38f9ff);
    const attr = line.geometry.getAttribute('position');
    const arr = attr.array;
    const ax = attacker.position.x;
    const ay = attacker.position.y;
    const az = attacker.position.z;
    const bx = target.position.x;
    const by = target.position.y;
    const bz = target.position.z;

    for (let s = 0; s <= ARC_SEGMENTS; s += 1) {
      const t = s / ARC_SEGMENTS;
      const jitter = s === 0 || s === ARC_SEGMENTS ? 0 : 0.45;
      arr[s * 3] = ax + (bx - ax) * t + (Math.random() - 0.5) * jitter;
      arr[s * 3 + 1] = ay + (by - ay) * t + (Math.random() - 0.5) * jitter;
      arr[s * 3 + 2] = az + (bz - az) * t + (Math.random() - 0.5) * jitter;
    }
    attr.needsUpdate = true;
  }

  dispose() {
    this.arcPool.forEach((line) => {
      this.scene.remove(line);
      line.geometry.dispose();
      line.material.dispose();
    });
    this.arcPool = [];
  }
}
