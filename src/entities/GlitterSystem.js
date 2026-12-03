import * as THREE from 'three';
import { COLOR_PALETTES, PARTICLE_CONFIG } from '../config/flowerConfig.js';
import { createSparkleParticleMaterial } from '../shaders/particleShader.js';

/**
 * Dual-layer 3D sparkle system:
 * 1. Ambient stardust drifting softly around the magical flower
 * 2. Dynamic multi-colored glitter bursts emitted from the petals as they spread
 */
export class GlitterSystem {
  constructor(paletteKey = 'crimsonRose') {
    this.group = new THREE.Group();
    this.palette = COLOR_PALETTES[paletteKey] || COLOR_PALETTES.crimsonRose;

    this.ambientMaterial = createSparkleParticleMaterial();
    this.burstMaterial = createSparkleParticleMaterial();

    this._initAmbientDust();
    this._initBurstPool();
  }

  _pickRandomGlitterColor() {
    const colors = this.palette.glitterColors;
    return colors[Math.floor(Math.random() * colors.length)];
  }

  _pickBackgroundRoseColor() {
    const colors = PARTICLE_CONFIG.backgroundSparkColors;
    return colors[Math.floor(Math.random() * colors.length)];
  }

  _initAmbientDust() {
    const count = PARTICLE_CONFIG.ambientCount;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const alphas = new Float32Array(count);

    this.ambientMeta = [];

    for (let i = 0; i < count; i++) {
      const radius = 1.8 + Math.random() * 5.8;
      const angle = Math.random() * Math.PI * 2;
      const y = -2.4 + Math.random() * 5.4;

      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(angle) * radius;

      const col = this._pickBackgroundRoseColor();
      colors[i * 3] = col[0];
      colors[i * 3 + 1] = col[1];
      colors[i * 3 + 2] = col[2];

      sizes[i] = 0.045 + Math.random() * 0.075;
      phases[i] = Math.random();
      alphas[i] = 0.22 + Math.random() * 0.34;

      this.ambientMeta.push({
        radius,
        angle,
        baseY: y,
        orbitSpeed: (0.04 + Math.random() * 0.09) * (Math.random() < 0.5 ? 1 : -1),
        bobSpeed: 0.4 + Math.random() * 0.9,
      });
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geometry.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));

    this.ambientPoints = new THREE.Points(geometry, this.ambientMaterial);
    this.group.add(this.ambientPoints);
  }

  _initBurstPool() {
    const count = PARTICLE_CONFIG.glitterBurstPool;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const alphas = new Float32Array(count);

    this.burstVelocities = new Float32Array(count * 3);
    this.burstLifes = new Float32Array(count);
    this.burstMaxLifes = new Float32Array(count);
    this.burstCursor = 0;

    for (let i = 0; i < count; i++) {
      phases[i] = Math.random();
      sizes[i] = 0.14 + Math.random() * 0.24;
      alphas[i] = 0;
      this.burstLifes[i] = 0;
      this.burstMaxLifes[i] = 1;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geometry.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));

    this.burstPoints = new THREE.Points(geometry, this.burstMaterial);
    this.burstPoints.frustumCulled = false;
    this.group.add(this.burstPoints);
  }

  setPalette(paletteKey) {
    const next = COLOR_PALETTES[paletteKey];
    if (!next) return;
    this.palette = next;
  }

  /**
   * Emits colorful glitter particles from random points on the flower petals.
   */
  emitFromFlower(flower, count = 12, speedScale = 1.0) {
    const posAttr = this.burstPoints.geometry.attributes.position;
    const colAttr = this.burstPoints.geometry.attributes.aColor;
    const sizeAttr = this.burstPoints.geometry.attributes.aSize;
    const poolSize = PARTICLE_CONFIG.glitterBurstPool;

    const spawnPos = new THREE.Vector3();

    for (let n = 0; n < count; n++) {
      const i = this.burstCursor;
      this.burstCursor = (this.burstCursor + 1) % poolSize;

      flower.getRandomPetalWorldPosition(spawnPos);
      posAttr.setXYZ(i, spawnPos.x, spawnPos.y, spawnPos.z);

      const col = this._pickRandomGlitterColor();
      colAttr.setXYZ(i, col[0], col[1], col[2]);
      sizeAttr.setX(i, 0.14 + Math.random() * 0.28);

      // Outward radial drift + upward magical float
      const radial = new THREE.Vector2(spawnPos.x, spawnPos.z);
      if (radial.lengthSq() > 0.0001) {
        radial.normalize();
      } else {
        radial.set(Math.cos(Math.random() * Math.PI * 2), Math.sin(Math.random() * Math.PI * 2));
      }

      const outward = (0.35 + Math.random() * 0.9) * speedScale;
      this.burstVelocities[i * 3] = radial.x * outward + (Math.random() - 0.5) * 0.35;
      this.burstVelocities[i * 3 + 1] = (0.45 + Math.random() * 0.95) * speedScale;
      this.burstVelocities[i * 3 + 2] = radial.y * outward + (Math.random() - 0.5) * 0.35;

      const maxLife = 1.4 + Math.random() * 1.6;
      this.burstMaxLifes[i] = maxLife;
      this.burstLifes[i] = maxLife;
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    sizeAttr.needsUpdate = true;
  }

  update(dt, elapsedTime, flower, spreadDelta) {
    this.ambientMaterial.uniforms.uTime.value = elapsedTime;
    this.burstMaterial.uniforms.uTime.value = elapsedTime;

    // 1. Gently orbit ambient stardust
    const ambPos = this.ambientPoints.geometry.attributes.position;
    for (let i = 0; i < this.ambientMeta.length; i++) {
      const m = this.ambientMeta[i];
      const a = m.angle + elapsedTime * m.orbitSpeed;
      const y = m.baseY + Math.sin(elapsedTime * m.bobSpeed + i) * 0.22;
      ambPos.setXYZ(i, Math.cos(a) * m.radius, y, Math.sin(a) * m.radius);
    }
    ambPos.needsUpdate = true;

    // 2. Emit glitter particles continuously when flower is spread, and extra when actively spreading
    if (flower.spread > 0.25 && Math.random() < flower.spread * 0.65) {
      this.emitFromFlower(flower, Math.ceil(flower.spread * 3), 0.75);
    }
    if (spreadDelta > 0.002) {
      const burstCount = Math.min(36, Math.ceil(spreadDelta * 450));
      this.emitFromFlower(flower, burstCount, 1.35);
    }

    // 3. Integrate active burst particles with gentle swirl & fade
    const posAttr = this.burstPoints.geometry.attributes.position;
    const alphaAttr = this.burstPoints.geometry.attributes.aAlpha;
    const poolSize = PARTICLE_CONFIG.glitterBurstPool;

    for (let i = 0; i < poolSize; i++) {
      const life = this.burstLifes[i];
      if (life <= 0) {
        alphaAttr.setX(i, 0);
        continue;
      }

      const nextLife = life - dt;
      this.burstLifes[i] = nextLife;

      if (nextLife <= 0) {
        alphaAttr.setX(i, 0);
        continue;
      }

      const vx = this.burstVelocities[i * 3];
      const vy = this.burstVelocities[i * 3 + 1];
      const vz = this.burstVelocities[i * 3 + 2];

      // Subtle air drag + swirl
      const x = posAttr.getX(i) + vx * dt;
      const y = posAttr.getY(i) + vy * dt;
      const z = posAttr.getZ(i) + vz * dt;
      posAttr.setXYZ(i, x, y, z);

      this.burstVelocities[i * 3] = vx * 0.985 - vz * 0.012;
      this.burstVelocities[i * 3 + 1] = vy * 0.985 + 0.08 * dt;
      this.burstVelocities[i * 3 + 2] = vz * 0.985 + vx * 0.012;

      const normLife = nextLife / this.burstMaxLifes[i];
      const fade = Math.sin(normLife * Math.PI);
      alphaAttr.setX(i, fade * Math.min(1.2, 0.4 + flower.glitterIntensity * 0.7));
    }

    posAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;
  }

  setPixelRatio(pixelRatio) {
    this.ambientMaterial.uniforms.uPixelRatio.value = pixelRatio;
    this.burstMaterial.uniforms.uPixelRatio.value = pixelRatio;
  }
}
