import * as THREE from 'three';
import { BLOOM_CONFIG } from './config/flowerConfig.js';
import { GlitterSystem } from './entities/GlitterSystem.js';
import { MagicalFlower } from './entities/MagicalFlower.js';
import { createScene } from './scene/createScene.js';
import { createPostProcessing } from './scene/postProcessing.js';

function bootstrap() {
  const container = document.getElementById('canvas-container');
  const { scene, camera, renderer, controls, coreLight } = createScene(container);
  const { composer, bloomPass, resize: resizePost } = createPostProcessing(
    renderer,
    scene,
    camera
  );

  const flower = new MagicalFlower('crimsonRose');
  flower.setGlitterIntensity(1.0);
  scene.add(flower.group);

  const glitterSystem = new GlitterSystem('crimsonRose');
  scene.add(glitterSystem.group);

  const state = {
    targetSpread: 0.28,
    currentSpread: 0.28,
  };

  function toggleSpread(emitBurst = true) {
    state.targetSpread = state.targetSpread > 0.6 ? 0.06 : 1.0;
    if (emitBurst) {
      glitterSystem.emitFromFlower(flower, 75, 1.4);
    }
  }

  // Click directly on the flower (or double-click anywhere) to spread / close
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let pointerDownPos = { x: 0, y: 0 };

  renderer.domElement.addEventListener('pointerdown', (e) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
  });

  renderer.domElement.addEventListener('pointerup', (e) => {
    const dx = e.clientX - pointerDownPos.x;
    const dy = e.clientY - pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) return;

    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(flower.hitMeshes, false);

    if (hits.length > 0) {
      toggleSpread(true);
    }
  });

  renderer.domElement.addEventListener('dblclick', () => {
    toggleSpread(true);
  });

  // Keyboard shortcuts: Space to toggle spread, ArrowUp/ArrowDown to adjust gradually
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      e.preventDefault();
      toggleSpread(true);
    } else if (e.code === 'ArrowUp') {
      state.targetSpread = Math.min(1.0, state.targetSpread + 0.12);
    } else if (e.code === 'ArrowDown') {
      state.targetSpread = Math.max(0.0, state.targetSpread - 0.12);
    }
  });

  function handleResize() {
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const pixelRatio = Math.min(window.devicePixelRatio, 2);

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    renderer.setSize(width, height);
    renderer.setPixelRatio(pixelRatio);
    resizePost(width, height);
    glitterSystem.setPixelRatio(pixelRatio);
  }
  window.addEventListener('resize', handleResize);

  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsedTime = clock.getElapsedTime();

    const prevSpread = state.currentSpread;
    state.currentSpread = THREE.MathUtils.lerp(
      state.currentSpread,
      state.targetSpread,
      1.0 - Math.exp(-dt * 4.5)
    );
    const spreadDelta = state.currentSpread - prevSpread;

    flower.setSpread(state.currentSpread);
    flower.update(elapsedTime);

    coreLight.intensity = 0.35 + state.currentSpread * 0.95;
    bloomPass.strength =
      BLOOM_CONFIG.strength * (0.75 + state.currentSpread * 0.4);

    glitterSystem.update(dt, elapsedTime, flower, spreadDelta);

    controls.update();
    composer.render();
  }

  animate();
}

bootstrap();
