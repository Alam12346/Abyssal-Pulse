import * as THREE from 'three';
import { BASE_BOOST_MULT, BOOST_EXP_COST_PER_SECOND, MOUSE_PITCH_LIMIT } from '../config/balance.js';

export class InputManager {
  constructor(domElement) {
    this.domElement = domElement;
    this.keys = new Set();
    this.look = new THREE.Vector2();
    this.pointerLocked = false;
    this.boosting = false;
    this.mobile = matchMedia('(pointer: coarse)').matches;
    this.joystick = new THREE.Vector2();
    this.yaw = 0;
    this.pitch = 0;
    this.dragging = false;
    this.expCost = 0;
    this.activeMatch = false;
    this.lastPointer = new THREE.Vector2();

    this.onKeyDown = (event) => {
      if (this.activeMatch && event.code === 'Space') event.preventDefault();
      if (this.activeMatch && event.ctrlKey && event.code === 'KeyC') event.preventDefault();
      this.keys.add(event.code);
      if (this.activeMatch && event.code === 'Space') this.boosting = true;
    };
    this.onKeyUp = (event) => {
      this.keys.delete(event.code);
      if (event.code === 'Space') this.boosting = false;
    };
    this.onMouseMove = (event) => {
      if (!this.activeMatch) return;
      if (!this.pointerLocked && !this.dragging) return;
      if (this.pointerLocked) {
        this.look.x += event.movementX;
        this.look.y += event.movementY;
      } else {
        this.look.x += event.clientX - this.lastPointer.x;
        this.look.y += event.clientY - this.lastPointer.y;
        this.lastPointer.set(event.clientX, event.clientY);
      }
    };
    this.onPointerDown = (event) => {
      if (!this.activeMatch || this.mobile) return;
      if (!this.pointerLocked && event.target === this.domElement) {
        this.dragging = true;
        this.lastPointer.set(event.clientX, event.clientY);
      }
    };
    this.onPointerUp = () => {
      this.dragging = false;
    };
    this.onPointerLockChange = () => {
      this.pointerLocked = document.pointerLockElement === this.domElement;
    };
    this.onBlur = () => {
      this.keys.clear();
      this.boosting = false;
      this.dragging = false;
      this.joystick.set(0, 0);
    };

    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('mousemove', this.onMouseMove);
    this.domElement.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.onPointerUp);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
  }

  setMatchActive(active) {
    this.activeMatch = active;
    if (!active) {
      this.keys.clear();
      this.boosting = false;
      this.dragging = false;
      this.joystick.set(0, 0);
      this.look.set(0, 0);
    }
  }

  setJoystick(x, y) {
    this.joystick.set(x, y).clampLength(0, 1);
  }

  addLookDelta(dx, dy) {
    this.look.x += dx;
    this.look.y += dy;
  }

  setBoosting(active) {
    this.boosting = Boolean(active);
  }

  resetLook() {
    this.yaw = 0;
    this.pitch = 0;
    this.look.set(0, 0);
  }

  requestPointerLock() {
    if (this.mobile || typeof this.domElement.requestPointerLock !== 'function') return false;
    const result = this.domElement.requestPointerLock();
    return result instanceof Promise ? result.catch(() => false) : true;
  }

  getMovement(camera) {
    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();
    const movement = new THREE.Vector3();
    if (this.keys.has('KeyW')) movement.add(forward);
    if (this.keys.has('KeyS')) movement.sub(forward);
    if (this.keys.has('KeyD')) movement.add(right);
    if (this.keys.has('KeyA')) movement.sub(right);
    if (this.joystick.lengthSq() > 0.001) {
      movement.addScaledVector(forward, this.joystick.y);
      movement.addScaledVector(right, this.joystick.x);
    }
    if (movement.lengthSq() > 0) movement.normalize();
    return movement;
  }

  updateCamera(camera, sensitivity = 1) {
    camera.rotation.order = 'YXZ';
    this.yaw -= this.look.x * sensitivity * 0.0022;
    this.pitch = Math.max(-MOUSE_PITCH_LIMIT, Math.min(MOUSE_PITCH_LIMIT, this.pitch - this.look.y * sensitivity * 0.0022));
    camera.rotation.set(this.pitch, this.yaw, 0);
    this.look.set(0, 0);
  }

  getSpeedMultiplier(exp, delta) {
    if (!this.boosting || !Number.isFinite(exp) || exp <= 0 || !Number.isFinite(delta) || delta <= 0) {
      this.expCost = 0;
      return 1;
    }
    this.expCost = Math.min(exp, BOOST_EXP_COST_PER_SECOND * delta);
    return BASE_BOOST_MULT;
  }

  dispose() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('mousemove', this.onMouseMove);
    this.domElement.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointerup', this.onPointerUp);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
  }
}
