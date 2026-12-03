import * as THREE from 'three';

const PARTICLE_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;

  attribute float aSize;
  attribute float aPhase;
  attribute float aAlpha;
  attribute vec3 aColor;

  varying vec3 vColor;
  varying float vPhase;
  varying float vAlpha;

  void main() {
    vColor = aColor;
    vPhase = aPhase;
    vAlpha = aAlpha;

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    float twinkle = 0.55 + 0.55 * sin(uTime * 4.5 + aPhase * 6.2831);
    gl_PointSize = aSize * twinkle * uPixelRatio * (115.0 / max(-mvPosition.z, 0.5));
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const PARTICLE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;

  varying vec3 vColor;
  varying float vPhase;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float dist = length(uv);

    // 4-point star sparkle silhouette + soft glowing halo
    float core = smoothstep(0.45, 0.02, dist);
    float starH = exp(-abs(uv.y) * 18.0) * exp(-abs(uv.x) * 4.5);
    float starV = exp(-abs(uv.x) * 18.0) * exp(-abs(uv.y) * 4.5);
    float star = (starH + starV) * 0.65;

    float intensity = core + star;
    float alpha = intensity * vAlpha;

    if (alpha < 0.01) discard;

    // White-hot pinpoint center fading into concentrated ruby/gold sparkle
    vec3 col = mix(vColor, vec3(1.0, 0.96, 0.94), smoothstep(0.45, 1.15, intensity));
    gl_FragColor = vec4(col * 1.08, min(alpha * 0.85, 1.0));
  }
`;

export function createSparkleParticleMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: PARTICLE_VERTEX_SHADER,
    fragmentShader: PARTICLE_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    },
  });
}
