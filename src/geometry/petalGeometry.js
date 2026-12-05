import * as THREE from 'three';

/**
 * Generates a sculpted 3D rose petal BufferGeometry with a broad rounded upper
 * lobe, deep concave cupping, outward lip roll at the rim, and subtle veins.
 *
 * Local coordinates:
 * - Y: 0 (base) -> length (rounded rim)
 * - X: -width/2 -> +width/2
 * - Z: cupping curvature (+Z faces outward, hollow side faces flower center)
 */
export function createPetalGeometry({
  length = 1.8,
  width = 1.35,
  cupDepth = 0.34,
  widthSegments = 24,
  lengthSegments = 30,
  pointed = false,
} = {}) {
  const geometry = new THREE.PlaneGeometry(1, 1, widthSegments, lengthSegments);
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;

  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    const xNorm = (u - 0.5) * 2.0;

    let halfWidth;
    if (pointed) {
      // Tapered botanical profile for sepals & rose leaves
      const baseStem = 0.16;
      const belly = Math.pow(Math.sin(v * Math.PI), 0.75);
      const tipPinch = 1.0 - Math.pow(v, 2.8) * 0.88;
      halfWidth = (width * 0.5) * (baseStem * (1.0 - v) + belly * tipPinch);
    } else {
      // Classic rounded heart-cupped rose petal profile
      const baseNarrow = 0.16 * (1.0 - v);
      const broadTop = Math.pow(Math.sin(Math.pow(v, 0.72) * Math.PI * 0.94), 0.62);
      // Slight romantic heart-dip at the very top center (v near 1)
      const topNotch = 1.0 - 0.045 * Math.pow(v, 5.0) * Math.exp(-xNorm * xNorm * 5.0);
      halfWidth = (width * 0.5) * (baseNarrow + broadTop * 0.96) * topNotch;
    }

    const x = xNorm * halfWidth;
    const y = v * length * (pointed ? 1.0 : 1.0 - 0.04 * Math.pow(v, 4.0) * Math.exp(-xNorm * xNorm * 4.5));

    // Deep rose cupping + subtle outward roll at upper rim
    const lateralCup = (1.0 - xNorm * xNorm) * Math.sin(v * Math.PI * 0.92) * cupDepth;
    const longitudinalArch = Math.sin(v * Math.PI * 0.78) * (cupDepth * 0.48);
    const rimRoll = pointed ? 0.0 : Math.pow(Math.max(0, v - 0.72) / 0.28, 2.0) * (cupDepth * 0.34);

    // Subtle velvety petal creases
    const veinWave = Math.cos(xNorm * Math.PI * 4.0) * 0.009 * Math.sin(v * Math.PI);

    const z = lateralCup + longitudinalArch + rimRoll + veinWave;

    pos.setXYZ(i, x, y, z);
  }

  geometry.computeVertexNormals();
  return geometry;
}
