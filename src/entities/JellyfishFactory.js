import * as THREE from 'three';
import { BASE_RADIUS, growthStageForLevel, radiusForLevel } from '../config/balance.js';
import { catalog } from '../config/catalog.js';

const drawLabelCanvas = (canvas, name, level, kills) => {
  const context = canvas.getContext('2d');
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.font = 'bold 22px system-ui, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = '#dffcff';
  context.shadowColor = '#00f0ff';
  context.shadowBlur = 10;
  context.fillText(`${name} · Lv ${level} · ${kills}`, 128, 32);
};

const createLabel = (name, level, kills) => {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  drawLabelCanvas(canvas, name, level, kills);
  const texture = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
  sprite.scale.set(3.8, 0.95, 1);
  sprite.position.y = BASE_RADIUS * 1.45;
  sprite.userData = { canvas, texture };
  return sprite;
};

export class JellyfishFactory {
  constructor(scene) {
    this.scene = scene;
  }

  createJellyfish({ name = 'Player', level = 1, kills = 0, skinId = 'skin_cyan_default', trailId = 'trail_none' } = {}) {
    const skin = catalog.skins.find((item) => item.id === skinId) || catalog.skins[0];
    const trail = catalog.trails.find((item) => item.id === trailId) || catalog.trails[0];
    const radius = radiusForLevel(level);
    const root = new THREE.Group();
    root.scale.setScalar(radius / BASE_RADIUS);
    root.userData = { name, level, kills, radius, skinId: skin.id, trailId: trail.id };

    const bellMaterial = new THREE.MeshPhysicalMaterial({
      color: skin.primaryHex,
      emissive: skin.emissiveHex,
      emissiveIntensity: 1.4,
      transparent: true,
      opacity: 0.74,
      roughness: 0.18,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    const bell = new THREE.Mesh(
      new THREE.SphereGeometry(BASE_RADIUS, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
      bellMaterial,
    );
    bell.scale.y = 0.78;
    bell.castShadow = false;
    root.add(bell);

    const tentacles = [];
    const tentacleMaterial = new THREE.MeshBasicMaterial({ color: skin.primaryHex, transparent: true, opacity: 0.72 });
    for (let index = 0; index < 5; index += 1) {
      const tentacle = new THREE.Mesh(
        new THREE.CylinderGeometry(BASE_RADIUS * 0.035, BASE_RADIUS * 0.06, BASE_RADIUS * 1.6, 6),
        tentacleMaterial,
      );
      const angle = (index / 5) * Math.PI * 2;
      tentacle.position.set(Math.cos(angle) * BASE_RADIUS * 0.55, -BASE_RADIUS * 0.9, Math.sin(angle) * BASE_RADIUS * 0.55);
      tentacle.rotation.z = Math.cos(angle) * 0.18;
      tentacle.rotation.x = Math.sin(angle) * 0.18;
      tentacle.userData.baseRotation = tentacle.rotation.clone();
      root.add(tentacle);
      tentacles.push(tentacle);
    }

    const trailNodes = [];
    if (trail.id !== 'trail_none') {
      const trailMat = new THREE.MeshBasicMaterial({
        color: trail.colorHex,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const trailGeo = new THREE.SphereGeometry(BASE_RADIUS * 0.12, 6, 6);
      for (let i = 0; i < 4; i += 1) {
        const node = new THREE.Mesh(trailGeo, trailMat);
        node.position.set(0, -BASE_RADIUS * (2.0 + i * 0.55), 0);
        node.scale.setScalar(1 - i * 0.18);
        root.add(node);
        trailNodes.push(node);
      }
    }

    const label = createLabel(name, level, kills);
    root.add(label);

    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(BASE_RADIUS * 1.28, 18, 12),
      new THREE.MeshBasicMaterial({ color: 0x64ffda, transparent: true, opacity: 0.18, wireframe: true, depthWrite: false }),
    );
    halo.visible = false;
    root.add(halo);

    const baseEmissive = new THREE.Color(skin.emissiveHex);
    const hitEmissive = new THREE.Color(0xff4500);

    root.userData.parts = { bell, tentacles, label, halo, trailNodes };
    root.userData.velocity = new THREE.Vector3();
    root.userData.stage = growthStageForLevel(level);
    root.userData.hitFlash = 0;

    root.userData.updateAppearance = (nextLevel, nextKills, nextRadius) => {
      const scale = nextRadius / BASE_RADIUS;
      root.scale.setScalar(scale);
      root.userData.level = nextLevel;
      root.userData.kills = nextKills;
      root.userData.radius = nextRadius;
      root.userData.stage = growthStageForLevel(nextLevel);
      const labelScale = (3.8 + Math.min(3.5, (nextLevel - 1) * 0.18)) / scale;
      label.scale.set(labelScale, labelScale * 0.25, 1);
      drawLabelCanvas(label.userData.canvas, name, nextLevel, nextKills);
      label.userData.texture.needsUpdate = true;
    };

    root.userData.triggerHitFlash = () => {
      root.userData.hitFlash = 1.0;
    };

    root.userData.update = (time, velocity, spawnProtectionRemaining = 0, delta = 0.016) => {
      const speedFactor = velocity ? Math.min(1.5, velocity.length() * 0.08) : 0;
      const pulse = 1 + Math.sin(time * (4 + speedFactor * 2)) * 0.045;
      bell.scale.set(pulse, 0.78 * pulse, pulse);
      tentacles.forEach((tentacle, index) => {
        const base = tentacle.userData.baseRotation;
        tentacle.rotation.z = base.z + Math.sin(time * (2.2 + speedFactor) + index) * 0.09;
        tentacle.rotation.x = base.x + Math.cos(time * (1.8 + speedFactor) + index) * 0.09;
      });
      trailNodes.forEach((node, index) => {
        node.position.x = Math.sin(time * 5 + index * 0.9) * BASE_RADIUS * 0.22;
        node.position.z = Math.cos(time * 4.5 + index * 0.9) * BASE_RADIUS * 0.22;
      });
      halo.visible = spawnProtectionRemaining > 0;
      if (halo.visible) halo.rotation.y += delta * 1.2;
      if (root.userData.hitFlash > 0) {
        root.userData.hitFlash = Math.max(0, root.userData.hitFlash - delta * 5.5);
        bellMaterial.emissive.copy(baseEmissive).lerp(hitEmissive, root.userData.hitFlash);
        bellMaterial.emissiveIntensity = 1.4 + root.userData.hitFlash * 1.6;
      } else {
        bellMaterial.emissive.copy(baseEmissive);
        bellMaterial.emissiveIntensity = 1.4;
      }
      if (velocity) root.userData.velocity.copy(velocity);
    };

    this.scene.add(root);
    return root;
  }

  disposeJellyfish(root) {
    if (!root) return;
    const geometries = new Set();
    const materials = new Set();
    root.traverse((obj) => {
      if (obj.geometry) geometries.add(obj.geometry);
      if (obj.material) materials.add(obj.material);
    });
    root.userData?.parts?.label?.userData?.texture?.dispose();
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    this.scene.remove(root);
  }
}
