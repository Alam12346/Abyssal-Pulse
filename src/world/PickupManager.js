import * as THREE from 'three';
import {
  COIN_RESPAWN_SECONDS,
  COIN_SPAWN_COUNT,
  COIN_VALUE,
  SPECIAL_ITEM_RESPAWN_SECONDS,
  SPECIAL_ITEM_SPAWN_COUNT,
} from '../config/balance.js';
import { catalog } from '../config/catalog.js';

const colors = Object.freeze({
  heal: 0x36f27b,
  extra_stings: 0xa855f7,
  speed: 0x22d3ee,
  radar: 0xfacc15,
  magnet: 0xec4899,
  coin: 0xffd54f,
});

export class PickupManager {
  constructor(scene, arenaManager) {
    this.scene = scene;
    this.arena = arenaManager;
    this.pickups = [];
    catalog.items.forEach((item) => {
      for (let index = 0; index < SPECIAL_ITEM_SPAWN_COUNT; index += 1) {
        this.spawn(item.id, item.id, colors[item.id]);
      }
    });
    for (let index = 0; index < COIN_SPAWN_COUNT; index += 1) {
      this.spawn('coin', 'coin', colors.coin);
    }
  }

  spawn(id, type, color) {
    const radius = type === 'coin' ? 0.45 : 0.68;
    const mesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(radius, 0),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    mesh.position.copy(this.arena.randomValidPoint(radius + 1.5));
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.userData = {
      id,
      type,
      radius,
      active: true,
      respawnAt: 0,
      value: type === 'coin' ? COIN_VALUE : 0,
      drift: type === 'coin' ? new THREE.Vector3().randomDirection().multiplyScalar(1.6) : null,
    };
    this.scene.add(mesh);
    this.pickups.push(mesh);
    return mesh;
  }

  collect(pickup) {
    if (!pickup?.userData.active) return null;
    pickup.userData.active = false;
    pickup.visible = false;
    pickup.userData.respawnAt = pickup.userData.type === 'coin' ? COIN_RESPAWN_SECONDS : SPECIAL_ITEM_RESPAWN_SECONDS;
    return { id: pickup.userData.id, type: pickup.userData.type, value: pickup.userData.value };
  }

  collectInRange(position, entityRadius) {
    const collected = [];
    for (let i = 0; i < this.pickups.length; i += 1) {
      const pickup = this.pickups[i];
      if (!pickup.userData.active) continue;
      const threshold = entityRadius + pickup.userData.radius;
      if (pickup.position.distanceToSquared(position) <= threshold * threshold) {
        const result = this.collect(pickup);
        if (result) collected.push(result);
      }
    }
    return collected;
  }

  update(delta) {
    this.pickups.forEach((pickup) => {
      if (!pickup.userData.active) {
        pickup.userData.respawnAt -= delta;
        if (pickup.userData.respawnAt <= 0) {
          pickup.position.copy(this.arena.randomValidPoint(pickup.userData.radius + 1.5));
          pickup.userData.active = true;
          pickup.visible = true;
        }
        return;
      }
      if (pickup.userData.drift) {
        pickup.position.addScaledVector(pickup.userData.drift, delta);
        if (pickup.position.length() > this.arena.radius - 3 || this.arena.isInsideObstacle(pickup.position, 1.5)) {
          pickup.userData.drift.negate();
          this.arena.clampPosition(pickup.position, 2);
        }
      }
      pickup.rotation.y += delta * 1.1;
      pickup.rotation.x += delta * 0.6;
    });
  }

  dispose() {
    this.pickups.forEach((pickup) => {
      this.scene.remove(pickup);
      pickup.geometry.dispose();
      pickup.material.dispose();
    });
    this.pickups = [];
  }
}
