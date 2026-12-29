import * as THREE from 'three';
import { ARENA_RADIUS_BY_DURATION, SAFE_ZONE_STAGES, arenaRadiusForDuration } from '../config/balance.js';

const _rayDelta = new THREE.Vector3();
const _toCenter = new THREE.Vector3();

const randomPointInArena = (radius, margin = 4) => {
  const direction = new THREE.Vector3().randomDirection();
  return direction.multiplyScalar((radius - margin) * Math.cbrt(Math.random()));
};

export class ArenaManager {
  constructor(sceneManager, durationMinutes = 10) {
    this.sceneManager = sceneManager;
    this.scene = sceneManager.world;
    this.durationMinutes = durationMinutes;
    this.radius = arenaRadiusForDuration(durationMinutes);
    this.elapsed = 0;
    this.colliders = [];
    this.seaweeds = [];
    this.safeRadius = this.radius;
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.createBoundary();
    this.createSafeZone();
    this.createObstacles();
    this.createSeaweed();
  }

  createBoundary() {
    this.boundary = new THREE.Mesh(
      new THREE.IcosahedronGeometry(this.radius, 2),
      new THREE.MeshBasicMaterial({ color: 0x1ceaff, wireframe: true, transparent: true, opacity: 0.12, depthWrite: false }),
    );
    this.root.add(this.boundary);
  }

  createSafeZone() {
    this.safeZone = new THREE.Mesh(
      new THREE.SphereGeometry(1, 48, 24),
      new THREE.MeshBasicMaterial({ color: 0x64ffda, wireframe: true, transparent: true, opacity: 0.22, depthWrite: false }),
    );
    this.root.add(this.safeZone);
  }

  createObstacles() {
    const rockMaterial = new THREE.MeshStandardMaterial({ color: 0x183a4b, roughness: 0.95, emissive: 0x061b2a, emissiveIntensity: 0.55 });
    const wreckMaterial = new THREE.MeshStandardMaterial({ color: 0x263849, roughness: 0.85, metalness: 0.2, emissive: 0x0a1c2d, emissiveIntensity: 0.5 });
    const rockGeometry = new THREE.IcosahedronGeometry(1, 1);
    const scaleFactor = this.radius / 125;
    const layouts = [
      { position: [-34, -14, -20], scale: [12, 9, 10], type: 'rock' },
      { position: [30, -20, -36], scale: [10, 14, 9], type: 'rock' },
      { position: [36, 9, -18], scale: [8, 7, 13], type: 'shipwreck' },
      { position: [-38, 22, 26], scale: [11, 8, 9], type: 'rock' },
      { position: [14, 34, 28], scale: [9, 10, 11], type: 'rock' },
      { position: [-18, -32, 34], scale: [8, 7, 14], type: 'shipwreck' },
      { position: [44, -6, 32], scale: [10, 11, 10], type: 'rock' },
    ];
    layouts.forEach(({ position, scale, type }) => {
      const mesh = new THREE.Mesh(rockGeometry, type === 'shipwreck' ? wreckMaterial : rockMaterial);
      mesh.position.set(position[0] * scaleFactor, position[1] * scaleFactor, position[2] * scaleFactor);
      mesh.scale.set(scale[0] * scaleFactor, scale[1] * scaleFactor, scale[2] * scaleFactor);
      mesh.rotation.set(type === 'shipwreck' ? 0.25 : 0.7, 0.9, 0.4);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      this.root.add(mesh);
      const avgRadius = ((scale[0] + scale[1] + scale[2]) / 3) * scaleFactor * 0.88;
      this.colliders.push({
        type: 'sphere',
        center: mesh.position.clone(),
        radius: avgRadius,
        mesh,
        label: type,
      });
    });
  }

  createSeaweed() {
    const material = new THREE.MeshStandardMaterial({ color: 0x145f65, emissive: 0x063b43, emissiveIntensity: 0.7, side: THREE.DoubleSide });
    for (let index = 0; index < 18; index += 1) {
      const group = new THREE.Group();
      const position = randomPointInArena(this.radius, 15);
      position.y = -this.radius * 0.58 + Math.random() * 10;
      group.position.copy(position);
      for (let bladeIndex = 0; bladeIndex < 3; bladeIndex += 1) {
        const blade = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 6), material);
        blade.position.x = (bladeIndex - 1) * 0.7;
        blade.rotation.y = bladeIndex * 0.6;
        group.add(blade);
      }
      group.userData.phase = Math.random() * Math.PI * 2;
      this.seaweeds.push({ center: position.clone(), radius: 3.6 });
      this.root.add(group);
    }
  }

  isInsideObstacle(position, margin = 0) {
    for (let i = 0; i < this.colliders.length; i += 1) {
      const collider = this.colliders[i];
      const minDist = collider.radius + margin;
      if (position.distanceToSquared(collider.center) < minDist * minDist) return true;
    }
    return false;
  }

  isInsideSeaweed(position) {
    for (let i = 0; i < this.seaweeds.length; i += 1) {
      const weed = this.seaweeds[i];
      if (position.distanceToSquared(weed.center) < weed.radius * weed.radius) return true;
    }
    return false;
  }

  randomValidPoint(margin = 2) {
    const point = new THREE.Vector3();
    for (let attempt = 0; attempt < 12; attempt += 1) {
      point.randomDirection().multiplyScalar((this.radius - margin) * Math.cbrt(Math.random()));
      if (!this.isInsideObstacle(point, margin)) return point;
    }
    this.colliders.forEach((collider) => {
      const minDist = collider.radius + margin;
      const offset = point.clone().sub(collider.center);
      if (offset.lengthSq() < minDist * minDist) {
        if (offset.lengthSq() === 0) offset.set(1, 0, 0);
        offset.setLength(minDist);
        point.copy(collider.center).add(offset);
      }
    });
    return this.clampPosition(point, margin);
  }

  hasLineOfSight(from, to) {
    _rayDelta.subVectors(to, from);
    const lenSq = _rayDelta.lengthSq();
    if (lenSq < 1e-6) return true;
    for (let i = 0; i < this.colliders.length; i += 1) {
      const collider = this.colliders[i];
      _toCenter.subVectors(collider.center, from);
      const t = Math.max(0, Math.min(1, _toCenter.dot(_rayDelta) / lenSq));
      const closestX = from.x + _rayDelta.x * t - collider.center.x;
      const closestY = from.y + _rayDelta.y * t - collider.center.y;
      const closestZ = from.z + _rayDelta.z * t - collider.center.z;
      const r = collider.radius * 0.92;
      if (closestX * closestX + closestY * closestY + closestZ * closestZ < r * r) return false;
    }
    return true;
  }

  update(delta, matchProgress = 0, playerPosition = null) {
    this.elapsed += delta;
    this.playerPosition = playerPosition;
    const progress = Math.min(1, Math.max(0, matchProgress));
    const stage = SAFE_ZONE_STAGES.find((item) => progress >= item.start && progress <= item.end) || SAFE_ZONE_STAGES[SAFE_ZONE_STAGES.length - 1];
    this.boundary.scale.setScalar(1 + Math.sin(this.elapsed * 1.6) * 0.008);
    const edgeDistance = playerPosition ? this.radius - playerPosition.length() : Infinity;
    this.boundary.material.opacity = edgeDistance < 15 ? 0.28 : 0.1 + Math.sin(this.elapsed * 1.2) * 0.025;
    this.boundary.material.color.setHex(edgeDistance < 15 ? 0x64ffda : 0x1ceaff);
    this.safeRadius = this.radius * stage.multiplier;
    this.safeZone.scale.setScalar(this.safeRadius);
    this.safeZone.material.opacity = 0.12 + Math.sin(this.elapsed * 2) * 0.04;
    this.root.children.forEach((child) => {
      if (child.userData.phase !== undefined) child.rotation.z = Math.sin(this.elapsed * 1.4 + child.userData.phase) * 0.12;
    });
  }

  clampPosition(position, entityRadius = 0) {
    const limit = Math.max(0, this.radius - entityRadius);
    if (position.length() > limit) position.setLength(limit);
    return position;
  }

  isInsideSafeZone(position, entityRadius = 0) {
    return position.length() + entityRadius <= this.safeRadius;
  }

  getArenaRadiusForDuration(minutes) {
    return ARENA_RADIUS_BY_DURATION[minutes] || arenaRadiusForDuration(minutes);
  }

  dispose() {
    const geometries = new Set();
    const materials = new Set();
    this.root.traverse((obj) => {
      if (obj.geometry) geometries.add(obj.geometry);
      if (obj.material) materials.add(obj.material);
    });
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    this.scene.remove(this.root);
    this.colliders = [];
    this.seaweeds = [];
  }
}
