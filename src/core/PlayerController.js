import * as THREE from 'three';
import { BASE_RADIUS, BASE_SWIM_SPEED } from '../config/balance.js';

const _upAxis = new THREE.Vector3(0, 1, 0);
const _heading = new THREE.Vector3();
const _targetQuat = new THREE.Quaternion();

export class PlayerController {
  constructor(entityState, inputManager, arenaManager, camera, sensitivity = 1, entityManager = null) {
    this.entityState = entityState;
    this.entity = entityState.mesh ? entityState.mesh : entityState;
    this.input = inputManager;
    this.arena = arenaManager;
    this.camera = camera;
    this.sensitivity = sensitivity;
    this.entityManager = entityManager;
    this.velocity = new THREE.Vector3();
  }

  update(delta) {
    if (this.entityState.alive === false) return;
    const activeSensitivity = this.input.mobile ? (this.touchSensitivity || this.sensitivity) : this.sensitivity;
    this.input.updateCamera(this.camera, activeSensitivity);
    const direction = this.input.getMovement(this.camera);

    const currentExp = this.entityManager ? this.entityState.exp : 0;
    const boostMultiplier = this.input.getSpeedMultiplier(currentExp, delta);
    if (this.entityManager && this.input.expCost > 0) {
      this.entityState.exp = Math.max(0, this.entityState.exp - this.input.expCost);
    }
    this.input.expCost = 0;

    const swimSpeed = this.entityManager ? this.entityManager.getSwimSpeed(this.entityState) : BASE_SWIM_SPEED;
    this.velocity.copy(direction).multiplyScalar(swimSpeed * boostMultiplier);
    this.entity.position.addScaledVector(this.velocity, delta);

    if (this.velocity.lengthSq() > 0.04) {
      _heading.copy(this.velocity).normalize();
      _targetQuat.setFromUnitVectors(_upAxis, _heading);
      this.entity.quaternion.slerp(_targetQuat, Math.min(1, delta * 8));
    } else {
      _targetQuat.identity();
      this.entity.quaternion.slerp(_targetQuat, Math.min(1, delta * 2.5));
    }

    if (this.entityManager) {
      this.entityState.velocity.copy(this.velocity);
      this.entityManager.resolveObstacleAndBoundary(this.entityState);
    } else {
      this.resolveObstacles();
      this.arena.clampPosition(this.entity.position, this.entity.userData.radius || BASE_RADIUS);
      this.entity.userData.velocity.copy(this.velocity);
    }
  }

  resolveObstacles() {
    this.arena.colliders.forEach((collider) => {
      const offset = this.entity.position.clone().sub(collider.center);
      const minimumDistance = collider.radius + (this.entity.userData.radius || BASE_RADIUS);
      if (offset.lengthSq() < minimumDistance * minimumDistance) {
        if (offset.lengthSq() === 0) offset.set(1, 0, 0);
        offset.setLength(minimumDistance);
        this.entity.position.copy(collider.center).add(offset);
        const normal = offset.normalize();
        const dot = this.velocity.dot(normal);
        if (dot < 0) this.velocity.addScaledVector(normal, -dot);
      }
    });
  }
}
