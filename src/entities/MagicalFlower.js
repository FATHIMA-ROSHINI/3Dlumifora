import * as THREE from 'three';
import {
  COLOR_PALETTES,
  PETAL_TIERS,
  SEPAL_CONFIG,
} from '../config/flowerConfig.js';
import { createPetalGeometry } from '../geometry/petalGeometry.js';
import {
  applyPaletteToPetalMaterial,
  createPetalMaterial,
} from '../shaders/petalShader.js';

/**
 * 3D Sparkling Red Rose entity:
 * - Emerald stem with thorns, receptacle cup & pointed rose leaves
 * - Golden-ruby heart & stamens tucked inside the center whorl
 * - 4 concentric overlapping rose petal whorls driven by velvet ruby + glitter shaders
 */
export class MagicalFlower {
  constructor(paletteKey = 'crimsonRose') {
    this.group = new THREE.Group();
    this.palette = COLOR_PALETTES[paletteKey] || COLOR_PALETTES.crimsonRose;

    this.spread = 0.28;
    this.glitterIntensity = 1.0;

    this.petalMaterials = [];
    this.petalEntries = [];
    this.sepalEntries = [];
    this.stamenEntries = [];
    this.hitMeshes = [];

    this._buildStemAndLeaves();
    this._buildCoreAndStamens();
    this._buildSepals();
    this._buildPetalTiers();
  }

  _buildStemAndLeaves() {
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.1, 0),
      new THREE.Vector3(0.05, -0.9, 0.04),
      new THREE.Vector3(-0.07, -1.9, -0.04),
      new THREE.Vector3(0.02, -3.2, 0.02),
    ]);

    const stemGeo = new THREE.TubeGeometry(stemCurve, 28, 0.075, 12, false);
    const stemMat = new THREE.MeshStandardMaterial({
      color: 0x0b2a14,
      emissive: 0x020a04,
      emissiveIntensity: 0.25,
      roughness: 0.48,
      metalness: 0.12,
    });
    const stemMesh = new THREE.Mesh(stemGeo, stemMat);
    this.group.add(stemMesh);

    // Rose thorns along the stem
    const thornGeo = new THREE.ConeGeometry(0.032, 0.14, 8);
    thornGeo.rotateX(Math.PI * 0.42);
    const thornMat = new THREE.MeshStandardMaterial({
      color: 0x3b1b1d,
      emissive: 0x1a0709,
      roughness: 0.45,
      metalness: 0.2,
    });
    const thornTs = [0.24, 0.42, 0.61, 0.78];
    thornTs.forEach((t, idx) => {
      const point = stemCurve.getPointAt(t);
      const angle = idx * 2.15;
      const thorn = new THREE.Mesh(thornGeo, thornMat);
      thorn.position.set(
        point.x + Math.cos(angle) * 0.07,
        point.y,
        point.z + Math.sin(angle) * 0.07
      );
      thorn.rotation.y = -angle + Math.PI / 2;
      this.group.add(thorn);
    });

    // Rose hip / calyx base beneath petals
    const cupGeo = new THREE.SphereGeometry(0.28, 16, 12);
    cupGeo.scale(1.0, 0.85, 1.0);
    const cupMesh = new THREE.Mesh(cupGeo, stemMat);
    cupMesh.position.y = -0.22;
    this.group.add(cupMesh);

    // Pointed emerald rose leaves
    const leafGeo = createPetalGeometry({
      length: 1.15,
      width: 0.52,
      cupDepth: 0.1,
      widthSegments: 10,
      lengthSegments: 14,
      pointed: true,
    });
    const leafMat = new THREE.MeshStandardMaterial({
      color: 0x103b1c,
      emissive: 0x031107,
      emissiveIntensity: 0.25,
      roughness: 0.42,
      metalness: 0.18,
      side: THREE.DoubleSide,
    });

    const leafSpecs = [
      { y: -1.1, rotY: 0.6, tilt: 1.08 },
      { y: -1.72, rotY: 3.7, tilt: 1.16 },
    ];

    for (const spec of leafSpecs) {
      const slot = new THREE.Group();
      slot.position.y = spec.y;
      slot.rotation.y = spec.rotY;

      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.position.z = 0.06;
      leaf.rotation.x = spec.tilt;
      slot.add(leaf);
      this.group.add(slot);
    }
  }

  _buildCoreAndStamens() {
    // Warm ruby-gold rose heart (tucked inside center bud, revealed on full spread)
    const coreGeo = new THREE.IcosahedronGeometry(0.14, 2);
    this.coreMaterial = new THREE.MeshStandardMaterial({
      color: 0x6b0b1d,
      emissive: this.palette.coreGlow,
      emissiveIntensity: 0.65,
      roughness: 0.28,
      metalness: 0.25,
    });
    this.coreMesh = new THREE.Mesh(coreGeo, this.coreMaterial);
    this.coreMesh.position.y = 0.28;
    this.group.add(this.coreMesh);
    this.hitMeshes.push(this.coreMesh);

    const haloGeo = new THREE.TorusGeometry(0.2, 0.008, 12, 48);
    haloGeo.rotateX(Math.PI / 2);
    this.haloMaterial = new THREE.MeshBasicMaterial({
      color: 0x991632,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
    });
    this.haloMesh = new THREE.Mesh(haloGeo, this.haloMaterial);
    this.haloMesh.position.y = 0.26;
    this.group.add(this.haloMesh);

    // Golden-tipped stamens inside the rose heart
    const stamenCount = 14;
    const stalkGeo = new THREE.CylinderGeometry(0.007, 0.012, 0.46, 6);
    stalkGeo.translate(0, 0.23, 0);
    const tipGeo = new THREE.SphereGeometry(0.026, 8, 8);

    const stalkMat = new THREE.MeshStandardMaterial({
      color: 0xffd699,
      emissive: 0xff8844,
      emissiveIntensity: 0.55,
      roughness: 0.28,
    });
    this.stamenTipMat = new THREE.MeshBasicMaterial({
      color: 0xffe48f,
    });

    for (let i = 0; i < stamenCount; i++) {
      const angle = (i / stamenCount) * Math.PI * 2;
      const slot = new THREE.Group();
      slot.rotation.y = angle;

      const pivot = new THREE.Group();
      pivot.position.set(0, 0.14, 0.08);

      const stalk = new THREE.Mesh(stalkGeo, stalkMat);
      const tip = new THREE.Mesh(tipGeo, this.stamenTipMat);
      tip.position.y = 0.46;

      pivot.add(stalk);
      pivot.add(tip);
      slot.add(pivot);
      this.group.add(slot);

      this.stamenEntries.push({
        pivot,
        phase: (i / stamenCount) * Math.PI * 2,
        baseTilt: 0.12 + (i % 2) * 0.08,
      });
    }
  }

  _buildSepals() {
    const sepalGeo = createPetalGeometry({
      length: SEPAL_CONFIG.length,
      width: SEPAL_CONFIG.width,
      cupDepth: 0.1,
      widthSegments: 10,
      lengthSegments: 14,
      pointed: true,
    });

    const sepalMat = new THREE.MeshStandardMaterial({
      color: 0x0f381a,
      emissive: 0x031107,
      emissiveIntensity: 0.25,
      roughness: 0.42,
      metalness: 0.15,
      side: THREE.DoubleSide,
    });

    for (let i = 0; i < SEPAL_CONFIG.count; i++) {
      const angle = (i / SEPAL_CONFIG.count) * Math.PI * 2 + Math.PI / 5;
      const slot = new THREE.Group();
      slot.rotation.y = angle;

      const pivot = new THREE.Group();
      pivot.position.set(0, SEPAL_CONFIG.yOffset, SEPAL_CONFIG.radius);

      const mesh = new THREE.Mesh(sepalGeo, sepalMat);
      pivot.add(mesh);
      slot.add(pivot);
      this.group.add(slot);

      this.sepalEntries.push({ pivot, angle });
    }
  }

  _buildPetalTiers() {
    const tierCount = PETAL_TIERS.length;

    PETAL_TIERS.forEach((tier, tierIdx) => {
      const geometry = createPetalGeometry({
        length: tier.length,
        width: tier.width,
        cupDepth: tier.cupDepth,
      });

      const material = createPetalMaterial(this.palette, {
        curlAmount: tier.curlAmount,
        petalSeed: tier.tierSeed,
        tierDepth: tier.tierDepth ?? 1.0,
      });
      this.petalMaterials.push(material);

      for (let i = 0; i < tier.count; i++) {
        // Golden-angle-like stagger so rose petals overlap naturally
        const angle = (i / tier.count) * Math.PI * 2 + tier.phaseOffset;

        const slot = new THREE.Group();
        slot.rotation.y = angle;

        const pivot = new THREE.Group();
        pivot.position.set(0, tier.yOffset, tier.radius);

        const petalMesh = new THREE.Mesh(geometry, material);
        // Subtle radial offset per petal prevents overlapping faces from Z-fighting in the tight rose bud
        petalMesh.position.z = (i % 3) * 0.008;

        pivot.add(petalMesh);
        slot.add(pivot);
        this.group.add(slot);

        this.hitMeshes.push(petalMesh);
        this.petalEntries.push({
          tierIdx,
          tierCount,
          tier,
          pivot,
          mesh: petalMesh,
          angle,
          seed: i / tier.count,
        });
      }
    });
  }

  setPalette(paletteKey) {
    const next = COLOR_PALETTES[paletteKey];
    if (!next) return;
    this.palette = next;

    for (const mat of this.petalMaterials) {
      applyPaletteToPetalMaterial(mat, next);
    }

    this.coreMaterial.emissive.setHex(next.coreGlow);
  }

  setSpread(value) {
    this.spread = THREE.MathUtils.clamp(value, 0, 1);
  }

  setGlitterIntensity(value) {
    this.glitterIntensity = THREE.MathUtils.clamp(value, 0, 1.5);
  }

  getRandomPetalWorldPosition(target = new THREE.Vector3()) {
    const idx = Math.floor(Math.random() * this.petalEntries.length);
    const entry = this.petalEntries[idx];
    const along = 0.25 + Math.random() * 0.72;
    const across = (Math.random() - 0.5) * entry.tier.width * 0.65;

    target.set(across, entry.tier.length * along, 0.14);
    entry.mesh.localToWorld(target);
    return target;
  }

  update(elapsedTime) {
    this.group.position.y = Math.sin(elapsedTime * 1.15) * 0.06;

    for (const mat of this.petalMaterials) {
      mat.uniforms.uTime.value = elapsedTime;
      mat.uniforms.uSpread.value = this.spread;
      mat.uniforms.uGlitterIntensity.value = this.glitterIntensity;
    }

    // Cascade opening from outer whorls inward like a blooming rose
    for (const entry of this.petalEntries) {
      const tierDelay = (entry.tierCount - 1 - entry.tierIdx) * 0.085;
      const localSpread = THREE.MathUtils.smoothstep(
        this.spread,
        tierDelay,
        Math.min(1.0, tierDelay + 0.8)
      );

      const breathe = Math.sin(elapsedTime * 1.25 + entry.seed * Math.PI * 2) * 0.018;
      const tilt = THREE.MathUtils.lerp(
        entry.tier.closedTilt,
        entry.tier.openTilt,
        localSpread
      );

      entry.pivot.rotation.x = tilt + breathe * (0.35 + localSpread * 0.65);

      // Spiral rose overlap: stronger twist when closed, relaxing gently as petals unfurl
      entry.mesh.rotation.y =
        (entry.tier.spiralTwist || 0.15) * (1.0 - localSpread * 0.55);
    }

    for (const sepal of this.sepalEntries) {
      sepal.pivot.rotation.x = THREE.MathUtils.lerp(
        SEPAL_CONFIG.closedTilt,
        SEPAL_CONFIG.openTilt,
        this.spread
      );
    }

    for (const st of this.stamenEntries) {
      const sway = Math.sin(elapsedTime * 2.0 + st.phase) * 0.03;
      st.pivot.rotation.x = st.baseTilt + this.spread * 0.32 + sway;
    }

    this.coreMesh.rotation.y = elapsedTime * 0.45;
    const pulse = 0.85 + Math.sin(elapsedTime * 2.4) * 0.06 + this.spread * 0.25;
    this.coreMesh.scale.setScalar(pulse);
    this.coreMaterial.emissiveIntensity =
      0.45 + this.spread * 0.75 + Math.sin(elapsedTime * 2.8) * 0.12;

    this.haloMesh.scale.setScalar(0.55 + this.spread * 0.7);
    this.haloMaterial.opacity = 0.04 + this.spread * 0.22;
  }
}
