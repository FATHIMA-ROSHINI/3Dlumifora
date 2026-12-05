import * as THREE from 'three';

const PETAL_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uSpread;
  uniform float uCurlAmount;
  uniform float uPetalSeed;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;
  varying vec3 vViewPosition;

  void main() {
    vUv = uv;
    vec3 transformed = position;

    float v = uv.y;
    float spreadCurve = smoothstep(0.0, 1.0, uSpread);

    // Graceful outward curl as the rose spreads open
    float archStrength = spreadCurve * uCurlAmount * pow(v, 1.85);
    transformed.z += archStrength;
    transformed.y -= archStrength * 0.24 * v;

    // Subtle organic micro-sway at petal tips
    float sway = sin(uTime * 1.35 + uPetalSeed * 6.2831 + v * 2.2) * (0.015 + 0.02 * spreadCurve) * v;
    transformed.z += sway;
    transformed.x += cos(uTime * 1.0 + uPetalSeed * 4.5) * 0.012 * v * v;

    vec3 bentNormal = normal;
    float slope = spreadCurve * uCurlAmount * 1.85 * pow(max(v, 0.001), 0.85) * 0.35;
    bentNormal.y -= slope;
    bentNormal = normalize(bentNormal);

    vec4 worldPos = modelMatrix * vec4(transformed, 1.0);
    vWorldPosition = worldPos.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * bentNormal);

    vec4 mvPosition = viewMatrix * worldPos;
    vViewPosition = -mvPosition.xyz;
    vNormal = normalize(normalMatrix * bentNormal);

    gl_Position = projectionMatrix * mvPosition;
  }
`;

const PETAL_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uSpread;
  uniform float uGlitterIntensity;
  uniform float uPetalSeed;
  uniform float uTierDepth;

  uniform vec3 uBaseColor;
  uniform vec3 uMidColor;
  uniform vec3 uTipColor;
  uniform vec3 uGlitterColor0;
  uniform vec3 uGlitterColor1;
  uniform vec3 uGlitterColor2;
  uniform vec3 uGlitterColor3;
  uniform vec3 uGlitterColor4;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;
  varying vec3 vViewPosition;

  vec3 hash32(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yxz + 33.33);
    return fract((p3.xxy + p3.yzz) * p3.zyx);
  }

  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash32(i).x;
    float b = hash32(i + vec2(1.0, 0.0)).x;
    float c = hash32(i + vec2(0.0, 1.0)).x;
    float d = hash32(i + vec2(1.0, 1.0)).x;
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  vec3 roseShimmerPalette(float t) {
    vec3 deepRuby = vec3(0.55, 0.015, 0.06);
    vec3 crimson = vec3(0.85, 0.05, 0.16);
    vec3 warmGold = vec3(1.0, 0.72, 0.36);
    float s = 0.5 + 0.5 * cos(6.28318 * t);
    float s2 = 0.5 + 0.5 * sin(6.28318 * t * 0.7);
    return mix(mix(deepRuby, crimson, s), warmGold, s2 * 0.18);
  }

  vec3 pickGlitterColor(float idx) {
    float selector = floor(mod(idx * 5.0, 5.0));
    if (selector < 1.0) return uGlitterColor0;
    if (selector < 2.0) return uGlitterColor1;
    if (selector < 3.0) return uGlitterColor2;
    if (selector < 4.0) return uGlitterColor3;
    return uGlitterColor4;
  }

  // Sharp, concentrated micro-facet crystal glitter
  vec3 computeGlitterLayer(
    vec2 uvScaled,
    vec3 normal,
    vec3 viewDir,
    float spreadActivation,
    float speedScale,
    float densityThreshold,
    float fleckRadius
  ) {
    vec2 cell = floor(uvScaled);
    vec2 local = fract(uvScaled) - 0.5;
    vec3 rnd = hash32(cell + uPetalSeed * 37.0);

    if (rnd.x < densityThreshold) {
      return vec3(0.0);
    }

    vec2 offset = (rnd.yz - 0.5) * 0.6;
    float dist = length(local - offset);
    float fleckShape = smoothstep(fleckRadius, fleckRadius * 0.12, dist);

    if (fleckShape <= 0.001) {
      return vec3(0.0);
    }

    vec3 facetOffset = normalize(vec3(rnd.y - 0.5, rnd.z - 0.5, 0.42)) * 0.78;
    vec3 facetNormal = normalize(normal + facetOffset);

    vec3 lightDirA = normalize(vec3(sin(uTime * 0.65), 0.88, cos(uTime * 0.65)));
    vec3 lightDirB = normalize(vec3(-cos(uTime * 0.5), 0.52, sin(uTime * 0.6)));

    vec3 halfA = normalize(lightDirA + viewDir);
    vec3 halfB = normalize(lightDirB + viewDir);

    float specA = pow(max(dot(facetNormal, halfA), 0.0), 34.0);
    float specB = pow(max(dot(facetNormal, halfB), 0.0), 28.0);
    float glint = specA + specB * 0.8;

    float twinkle = pow(0.5 + 0.5 * sin(uTime * (2.8 + rnd.y * 4.5) * speedScale + rnd.z * 6.2831), 4.0);

    vec3 paletteColor = pickGlitterColor(rnd.x * 13.7 + rnd.y);
    vec3 prism = roseShimmerPalette(rnd.z + uTime * 0.1 + vUv.y * 0.5);
    vec3 glitterCol = mix(paletteColor, prism, 0.25);

    // Only peak aligned facets cross the bloom threshold (>0.9) for pinpoint sparkle
    float sparkPeak = smoothstep(0.32, 1.15, glint * twinkle);
    vec3 finalSpark = mix(glitterCol, vec3(1.0, 0.96, 0.94), sparkPeak * 0.65);

    return finalSpark * fleckShape * (0.14 + glint * 2.6) * (0.25 + twinkle * 1.1) * spreadActivation;
  }

  void main() {
    vec3 normal = normalize(vNormal);
    vec3 worldNormal = normalize(vWorldNormal);
    if (!gl_FrontFacing) {
      normal = -normal;
      worldNormal = -worldNormal;
    }

    vec3 viewDir = normalize(vViewPosition);
    float NdotV = max(dot(normal, viewDir), 0.0);

    // 1. Botanical surface micro-detailing: branching veins + velvet nap grain
    float v = vUv.y;
    float centeredX = vUv.x - 0.5;
    float edgeDist = abs(centeredX) * 2.0;

    // Fan-shaped botanical veins radiating up the petal
    float veinCoord = centeredX * (18.0 - v * 6.0);
    float mainVeins = pow(0.5 + 0.5 * cos(veinCoord * 3.14159), 10.0);
    float fineVeins = pow(0.5 + 0.5 * cos(veinCoord * 7.5 + sin(v * 14.0) * 0.6), 8.0);
    float velvetNap = valueNoise(vec2(vUv.x * 95.0, vUv.y * 140.0));
    float creaseDetail = mix(0.84, 1.08, velvetNap) - mainVeins * 0.14 - fineVeins * 0.07;

    // 2. Concentrated dark-velvet crimson gradient & inner-bud shadow occlusion
    vec3 petalGrad = mix(uBaseColor, uMidColor, smoothstep(0.06, 0.58, v));
    petalGrad = mix(petalGrad, uTipColor, smoothstep(0.58, 0.98, v));

    // Deep chiaroscuro occlusion inside the rose cup & inner whorls
    float cupAO = mix(0.24, 1.0, smoothstep(0.02, 0.68, v)) * mix(0.58, 1.0, uTierDepth);
    // Subtle dark-velvet outline around petal margin for crisp layer separation
    float marginShadow = 1.0 - smoothstep(0.88, 1.0, edgeDist) * 0.35;

    // 3. Directional studio shading + soft velvet retro-reflection
    vec3 keyDir = normalize(vec3(0.5, 0.85, 0.6));
    vec3 rimDir = normalize(vec3(-0.7, 0.45, -0.6));
    float keyWrap = clamp((dot(worldNormal, keyDir) + 0.35) / 1.35, 0.0, 1.0);
    float rimWrap = pow(clamp(dot(worldNormal, rimDir) * 0.5 + 0.5, 0.0, 1.0), 2.2);

    // Velvet sheen peaks at grazing angles without blowing out to white
    float velvetRim = pow(1.0 - NdotV, 2.8);

    vec3 litBase = petalGrad * creaseDetail * cupAO * marginShadow;
    vec3 bodyColor = litBase * (0.28 + keyWrap * 0.85) + uMidColor * rimWrap * 0.18;
    bodyColor += mix(uTipColor, vec3(0.85, 0.12, 0.24), 0.5) * velvetRim * 0.34 * cupAO;

    // Subtle deep ruby reveal when spread open (keeps body rich & dark, never neon)
    float spreadWave = smoothstep(0.05, 0.95, uSpread);
    float colorReveal = smoothstep(v * 0.72 - 0.12, v * 0.72 + 0.26, spreadWave * 1.12);
    vec3 rubyShift = roseShimmerPalette(v * 0.55 - uTime * 0.06 + uPetalSeed * 0.4);
    bodyColor = mix(bodyColor, bodyColor * 0.7 + rubyShift * 0.28 * cupAO, colorReveal * 0.35);

    // 4. Concentrated pinpoint glitter activated when petals spread
    float spreadGlitterFactor = mix(0.03, 1.0, pow(spreadWave, 0.85)) * colorReveal;

    vec2 aspectUv = vec2(vUv.x * 1.0, vUv.y * 1.85);
    vec3 fineGlitter = computeGlitterLayer(
      aspectUv * 54.0,
      normal,
      viewDir,
      spreadGlitterFactor,
      1.1,
      0.48,
      0.19
    );
    vec3 jewelSequins = computeGlitterLayer(
      aspectUv * 26.0 + vec2(4.3, 8.7),
      normal,
      viewDir,
      spreadGlitterFactor,
      0.8,
      0.72,
      0.16
    );

    vec3 totalGlitter = (fineGlitter * 1.15 + jewelSequins * 1.45) * uGlitterIntensity;

    vec3 finalColor = bodyColor + totalGlitter;
    gl_FragColor = vec4(finalColor, 0.98);
  }
`;

export function createPetalMaterial(
  palette,
  { curlAmount = 0.4, petalSeed = 0.0, tierDepth = 1.0 } = {}
) {
  return new THREE.ShaderMaterial({
    vertexShader: PETAL_VERTEX_SHADER,
    fragmentShader: PETAL_FRAGMENT_SHADER,
    side: THREE.DoubleSide,
    transparent: false,
    depthWrite: true,
    uniforms: {
      uTime: { value: 0 },
      uSpread: { value: 0.28 },
      uGlitterIntensity: { value: 1.0 },
      uCurlAmount: { value: curlAmount },
      uPetalSeed: { value: petalSeed },
      uTierDepth: { value: tierDepth },

      uBaseColor: { value: new THREE.Color(...palette.baseColor) },
      uMidColor: { value: new THREE.Color(...palette.midColor) },
      uTipColor: { value: new THREE.Color(...palette.tipColor) },

      uGlitterColor0: { value: new THREE.Color(...palette.glitterColors[0]) },
      uGlitterColor1: { value: new THREE.Color(...palette.glitterColors[1]) },
      uGlitterColor2: { value: new THREE.Color(...palette.glitterColors[2]) },
      uGlitterColor3: { value: new THREE.Color(...palette.glitterColors[3]) },
      uGlitterColor4: { value: new THREE.Color(...palette.glitterColors[4]) },
    },
  });
}

export function applyPaletteToPetalMaterial(material, palette) {
  const u = material.uniforms;
  u.uBaseColor.value.setRGB(...palette.baseColor);
  u.uMidColor.value.setRGB(...palette.midColor);
  u.uTipColor.value.setRGB(...palette.tipColor);
  u.uGlitterColor0.value.setRGB(...palette.glitterColors[0]);
  u.uGlitterColor1.value.setRGB(...palette.glitterColors[1]);
  u.uGlitterColor2.value.setRGB(...palette.glitterColors[2]);
  u.uGlitterColor3.value.setRGB(...palette.glitterColors[3]);
  u.uGlitterColor4.value.setRGB(...palette.glitterColors[4]);
}
