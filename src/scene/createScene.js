import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/**
 * Initializes the Three.js renderer, camera, moody chiaroscuro lighting
 * on a deep obsidian dark theme, and OrbitControls.
 */
export function createScene(container) {
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x010002);
  scene.fog = new THREE.FogExp2(0x010002, 0.045);

  const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 120);
  camera.position.set(0, 3.1, 6.0);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.96;
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.target.set(0, 0.42, 0);
  controls.minDistance = 2.5;
  controls.maxDistance = 13.0;
  controls.maxPolarAngle = Math.PI * 0.62;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.38;

  // Low-key chiaroscuro lighting on a deep black backdrop
  const ambientLight = new THREE.AmbientLight(0x18040a, 0.5);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xffe6eb, 1.5);
  keyLight.position.set(3.5, 6.5, 4.5);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xa8183c, 0.9);
  rimLight.position.set(-4.5, 3.5, -4.5);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0x4d1020, 0.6);
  fillLight.position.set(2.5, -2.0, -4.0);
  scene.add(fillLight);

  // Controlled inner rose warmth (illuminates heart softly without blowing out)
  const coreLight = new THREE.PointLight(0xb81032, 0.75, 7, 2.0);
  coreLight.position.set(0, 0.48, 0);
  scene.add(coreLight);

  return {
    scene,
    camera,
    renderer,
    controls,
    coreLight,
  };
}
