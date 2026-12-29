import * as THREE from 'three';

const QUALITY_PRESETS = Object.freeze({
  low: { pixelRatio: 1, snowCount: 350, shadows: false, fogDensity: 0.012 },
  medium: { pixelRatio: 1.5, snowCount: 700, shadows: false, fogDensity: 0.009 },
  high: { pixelRatio: 2, snowCount: 1200, shadows: true, fogDensity: 0.007 },
});

export class SceneManager {
  constructor(container, quality = 'medium') {
    this.container = container;
    this.quality = quality;
    this.clock = new THREE.Clock();
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 500);
    this.camera.position.set(0, 10, 42);
    this.camera.lookAt(0, 0, 0);
    this.scene.background = new THREE.Color(0x020b1b);

    const preset = QUALITY_PRESETS[quality] || QUALITY_PRESETS.medium;
    this.scene.fog = new THREE.FogExp2(0x04172f, preset.fogDensity);
    this.renderer = new THREE.WebGLRenderer({ antialias: quality !== 'low', powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, preset.pixelRatio));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = preset.shadows;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.world = new THREE.Group();
    this.scene.add(this.world);
    this.followTarget = null;
    this.followOffset = new THREE.Vector3(0, -0.9, 15.5);
    this.followScale = 1;
    this.shakeIntensity = 0;
    this.addLighting(preset.shadows);
    this.addMarineSnow(preset.snowCount);
    window.addEventListener('resize', this.handleResize);
  }

  setQuality(quality) {
    const preset = QUALITY_PRESETS[quality] || QUALITY_PRESETS.medium;
    this.quality = quality;
    this.scene.fog.density = preset.fogDensity;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, preset.pixelRatio));
    this.renderer.shadowMap.enabled = preset.shadows;
    if (this.keyLight) this.keyLight.castShadow = preset.shadows;
    if (this.snow) {
      this.world.remove(this.snow);
      this.snow.geometry.dispose();
      this.snow.material.dispose();
      this.snow = null;
    }
    this.addMarineSnow(preset.snowCount);
  }

  setFollowTarget(target, scale = 1) {
    this.followTarget = target;
    this.followScale = scale;
  }

  setFollowScale(scale = 1) {
    this.followScale = Math.max(1, scale);
  }

  setLobbyCamera(active) {
    if (active) this.followTarget = null;
  }

  triggerShake(intensity = 0.45) {
    this.shakeIntensity = Math.min(0.85, Math.max(this.shakeIntensity, intensity));
  }

  addLighting(shadowsEnabled) {
    this.scene.add(new THREE.HemisphereLight(0x8bdcff, 0x020617, 1.4));
    this.keyLight = new THREE.DirectionalLight(0x8be9ff, 2.2);
    this.keyLight.position.set(-30, 60, 20);
    this.keyLight.castShadow = shadowsEnabled;
    this.scene.add(this.keyLight);

    this.shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(4, 12, 60, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x38cfff, transparent: true, opacity: 0.035, side: THREE.DoubleSide, depthWrite: false }),
    );
    this.shaft.position.set(-24, 20, -20);
    this.shaft.rotation.z = -0.2;
    this.world.add(this.shaft);
  }

  addMarineSnow(count) {
    const positions = new Float32Array(count * 3);
    for (let index = 0; index < count; index += 1) {
      const radius = 160 * Math.cbrt(Math.random());
      const direction = new THREE.Vector3().randomDirection();
      positions[index * 3] = direction.x * radius;
      positions[index * 3 + 1] = direction.y * radius;
      positions[index * 3 + 2] = direction.z * radius;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.snow = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({ color: 0x8be9ff, size: 0.16, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    this.world.add(this.snow);
  }

  handleResize = () => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  };

  update(delta) {
    if (this.snow) {
      this.snow.rotation.y += delta * 0.008;
      this.snow.rotation.x += delta * 0.003;
    }
    if (this.followTarget) {
      const scaledOffset = this.followOffset
        .clone()
        .multiplyScalar(1 + (this.followScale - 1) * 0.55)
        .applyQuaternion(this.camera.quaternion)
        .add(this.followTarget.position);
      this.camera.position.lerp(scaledOffset, Math.min(1, delta * 6));
      if (this.shakeIntensity > 0) {
        this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
        this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity;
        this.shakeIntensity = Math.max(0, this.shakeIntensity - delta * 3.5);
      }
    } else {
      const t = this.clock.getElapsedTime();
      this.camera.position.x = Math.sin(t * 0.08) * 14;
      this.camera.position.y = 10 + Math.sin(t * 0.13) * 3;
      this.camera.position.z = Math.cos(t * 0.08) * 42;
      this.camera.lookAt(0, 0, 0);
    }
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    window.removeEventListener('resize', this.handleResize);
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

export { QUALITY_PRESETS };
