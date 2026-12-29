import * as THREE from 'three';
import {
  CORPSE_DROP_MAX_ORBS,
  CORPSE_DROP_MIN_ORBS,
  CORPSE_DROP_RATIO,
  LARGE_PLANKTON_EXP,
  LARGE_PLANKTON_HP,
  LARGE_PLANKTON_RADIUS,
  LARGE_PLANKTON_RATIO,
  PLANKTON_RESPAWN_SECONDS,
  SMALL_PLANKTON_EXP,
  SMALL_PLANKTON_HP,
  SMALL_PLANKTON_RADIUS,
  planktonCountForDuration,
} from '../config/balance.js';

const CORPSE_POOL_CAPACITY = CORPSE_DROP_MAX_ORBS * 4;
const CORPSE_ORB_RADIUS = SMALL_PLANKTON_RADIUS * 1.5;

export class PlanktonManager {
  constructor(scene, arenaManager, durationMinutes = 10) {
    this.scene = scene;
    this.arena = arenaManager;
    this.smallCount = planktonCountForDuration(durationMinutes);
    this.largeCount = Math.round(this.smallCount * LARGE_PLANKTON_RATIO);
    this.respawnQueue = [];
    this.dummy = new THREE.Object3D();
    this.clock = 0;
    this.small = this.createPool(this.smallCount, SMALL_PLANKTON_RADIUS, 0x6fffe9);
    this.large = this.createPool(this.largeCount, LARGE_PLANKTON_RADIUS, 0xff66cc);
    this.createCorpsePool(CORPSE_POOL_CAPACITY);
  }

  createPool(count, radius, color) {
    const geometry = new THREE.IcosahedronGeometry(radius, 0);
    const material = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    const active = new Array(count).fill(true);
    const positions = new Array(count);
    for (let index = 0; index < count; index += 1) {
      const position = this.randomValidPosition(radius);
      positions[index] = position;
      this.setInstanceMatrix(mesh, index, position, 1);
    }
    mesh.instanceMatrix.needsUpdate = true;
    this.scene.add(mesh);
    return { mesh, active, positions, radius, count };
  }

  createCorpsePool(count) {
    const geometry = new THREE.IcosahedronGeometry(SMALL_PLANKTON_RADIUS, 0);
    const material = new THREE.MeshBasicMaterial({
      color: 0xffb347,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    this.corpsePool = new Array(count).fill(null).map(() => ({
      active: false,
      value: 0,
      spawnOrder: 0,
      position: new THREE.Vector3(),
    }));
    this.corpseSpawnSeq = 0;
    this.corpseMesh = mesh;
    for (let index = 0; index < count; index += 1) {
      this.setInstanceMatrix(mesh, index, this.corpsePool[index].position, 0);
    }
    mesh.instanceMatrix.needsUpdate = true;
    this.scene.add(mesh);
  }

  randomValidPosition(radius) {
    return this.arena.randomValidPoint(radius + 0.5);
  }

  setInstanceMatrix(poolMesh, index, position, scale) {
    this.dummy.position.copy(position);
    this.dummy.scale.setScalar(scale);
    this.dummy.updateMatrix();
    poolMesh.setMatrixAt(index, this.dummy.matrix);
  }

  eat(type, index) {
    const pool = type === 'large' ? this.large : this.small;
    if (!pool.active[index]) return false;
    pool.active[index] = false;
    this.setInstanceMatrix(pool.mesh, index, pool.positions[index], 0);
    pool.mesh.instanceMatrix.needsUpdate = true;
    this.respawnQueue.push({ pool, index, time: PLANKTON_RESPAWN_SECONDS });
    return true;
  }

  eatCorpse(index) {
    const orb = this.corpsePool[index];
    if (!orb?.active) return 0;
    const value = orb.value;
    orb.active = false;
    orb.value = 0;
    this.setInstanceMatrix(this.corpseMesh, index, orb.position, 0);
    this.corpseMesh.instanceMatrix.needsUpdate = true;
    return value;
  }

  allocateCorpseSlot() {
    let oldestIndex = 0;
    let oldestOrder = Infinity;
    for (let i = 0; i < this.corpsePool.length; i += 1) {
      if (!this.corpsePool[i].active) return i;
      if (this.corpsePool[i].spawnOrder < oldestOrder) {
        oldestOrder = this.corpsePool[i].spawnOrder;
        oldestIndex = i;
      }
    }
    return oldestIndex;
  }

  dropCorpse(totalCollected, position) {
    const dropValue = Math.max(0, totalCollected * CORPSE_DROP_RATIO);
    if (dropValue <= 0.1) return 0;
    const orbCount =
      dropValue < CORPSE_DROP_MIN_ORBS
        ? Math.max(1, Math.min(CORPSE_DROP_MAX_ORBS, Math.round(dropValue)))
        : Math.min(CORPSE_DROP_MAX_ORBS, Math.max(CORPSE_DROP_MIN_ORBS, Math.ceil(dropValue)));
    const valuePerOrb = dropValue / orbCount;
    const spreadRadius = Math.min(8, 2.5 + Math.sqrt(orbCount) * 0.65);

    for (let index = 0; index < orbCount; index += 1) {
      const poolIndex = this.allocateCorpseSlot();
      const orb = this.corpsePool[poolIndex];
      orb.active = true;
      orb.value = valuePerOrb;
      orb.spawnOrder = ++this.corpseSpawnSeq;
      orb.position
        .copy(position)
        .add(new THREE.Vector3().randomDirection().multiplyScalar(Math.random() * spreadRadius));
      for (let c = 0; c < this.arena.colliders.length; c += 1) {
        const col = this.arena.colliders[c];
        const minDist = col.radius + CORPSE_ORB_RADIUS + 0.5;
        const distSq = orb.position.distanceToSquared(col.center);
        if (distSq < minDist * minDist) {
          const push = orb.position.clone().sub(col.center);
          if (push.lengthSq() === 0) push.set(1, 0, 0);
          orb.position.copy(col.center).add(push.setLength(minDist));
        }
      }
      this.arena.clampPosition(orb.position, CORPSE_ORB_RADIUS);
      this.setInstanceMatrix(this.corpseMesh, poolIndex, orb.position, 1.5);
    }
    this.corpseMesh.instanceMatrix.needsUpdate = true;
    return orbCount;
  }

  collectAndPullForEntity(position, eatRadius, magnetPullRadius = 0, delta = 0) {
    let gainedExp = 0;
    let gainedHp = 0;
    let ateLarge = false;
    let ateSmall = false;

    const pullFactor = delta > 0 ? Math.min(1, delta * 6) : 0;

    const processPool = (pool, type, expValue, hpValue) => {
      const eatThresholdSq = (eatRadius + pool.radius) * (eatRadius + pool.radius);
      const magnetThresholdSq = magnetPullRadius > 0 ? (magnetPullRadius + pool.radius) * (magnetPullRadius + pool.radius) : 0;
      let matrixDirty = false;

      for (let i = 0; i < pool.count; i += 1) {
        if (!pool.active[i]) continue;
        const orbPos = pool.positions[i];
        const distSq = orbPos.distanceToSquared(position);
        if (distSq <= eatThresholdSq) {
          pool.active[i] = false;
          this.setInstanceMatrix(pool.mesh, i, orbPos, 0);
          this.respawnQueue.push({ pool, index: i, time: PLANKTON_RESPAWN_SECONDS });
          matrixDirty = true;
          gainedExp += expValue;
          gainedHp += hpValue;
          if (type === 'large') ateLarge = true;
          else ateSmall = true;
        } else if (magnetThresholdSq > 0 && distSq <= magnetThresholdSq && pullFactor > 0) {
          orbPos.lerp(position, pullFactor);
          this.setInstanceMatrix(pool.mesh, i, orbPos, 1);
          matrixDirty = true;
        }
      }
      if (matrixDirty) pool.mesh.instanceMatrix.needsUpdate = true;
    };

    processPool(this.small, 'small', SMALL_PLANKTON_EXP, SMALL_PLANKTON_HP);
    processPool(this.large, 'large', LARGE_PLANKTON_EXP, LARGE_PLANKTON_HP);

    const corpseEatSq = (eatRadius + CORPSE_ORB_RADIUS) * (eatRadius + CORPSE_ORB_RADIUS);
    const corpseMagSq = magnetPullRadius > 0 ? (magnetPullRadius + CORPSE_ORB_RADIUS) * (magnetPullRadius + CORPSE_ORB_RADIUS) : 0;
    let corpseDirty = false;
    for (let i = 0; i < this.corpsePool.length; i += 1) {
      const orb = this.corpsePool[i];
      if (!orb.active) continue;
      const distSq = orb.position.distanceToSquared(position);
      if (distSq <= corpseEatSq) {
        gainedExp += orb.value;
        gainedHp += Math.min(25, orb.value * 3);
        orb.active = false;
        orb.value = 0;
        this.setInstanceMatrix(this.corpseMesh, i, orb.position, 0);
        corpseDirty = true;
        ateLarge = true;
      } else if (corpseMagSq > 0 && distSq <= corpseMagSq && pullFactor > 0) {
        orb.position.lerp(position, pullFactor);
        this.setInstanceMatrix(this.corpseMesh, i, orb.position, 1.5);
        corpseDirty = true;
      }
    }
    if (corpseDirty) this.corpseMesh.instanceMatrix.needsUpdate = true;

    return { gainedExp, gainedHp, ateLarge, ateSmall };
  }

  getActiveCorpseClusters() {
    const active = [];
    for (let i = 0; i < this.corpsePool.length; i += 1) {
      if (this.corpsePool[i].active) active.push(this.corpsePool[i]);
    }
    return active;
  }

  update(delta) {
    this.clock += delta;
    let smallDirty = false;
    let largeDirty = false;

    for (let i = this.respawnQueue.length - 1; i >= 0; i -= 1) {
      const entry = this.respawnQueue[i];
      entry.time -= delta;
      if (entry.time <= 0) {
        const nextPos = this.randomValidPosition(entry.pool.radius);
        entry.pool.positions[entry.index].copy(nextPos);
        entry.pool.active[entry.index] = true;
        this.setInstanceMatrix(entry.pool.mesh, entry.index, nextPos, 1);
        if (entry.pool === this.large) largeDirty = true;
        else smallDirty = true;
        this.respawnQueue.splice(i, 1);
      }
    }
    if (smallDirty) this.small.mesh.instanceMatrix.needsUpdate = true;
    if (largeDirty) this.large.mesh.instanceMatrix.needsUpdate = true;
    this.large.mesh.material.color.setHSL((this.clock * 0.2) % 1, 0.9, 0.62);
  }

  dispose() {
    [this.small.mesh, this.large.mesh, this.corpseMesh].forEach((mesh) => {
      if (!mesh) return;
      this.scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
    });
    this.respawnQueue = [];
  }
}
