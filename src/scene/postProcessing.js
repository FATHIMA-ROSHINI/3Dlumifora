import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { BLOOM_CONFIG } from '../config/flowerConfig.js';

/**
 * Sets up post-processing pipeline with UnrealBloomPass so glitter flecks
 * and bioluminescent petal edges radiate a soft magical glow.
 */
export function createPostProcessing(renderer, scene, camera) {
  const width = renderer.domElement.clientWidth || window.innerWidth;
  const height = renderer.domElement.clientHeight || window.innerHeight;

  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(width, height),
    BLOOM_CONFIG.strength,
    BLOOM_CONFIG.radius,
    BLOOM_CONFIG.threshold
  );
  composer.addPass(bloomPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  function resize(newWidth, newHeight) {
    composer.setSize(newWidth, newHeight);
    bloomPass.resolution.set(newWidth, newHeight);
  }

  return {
    composer,
    bloomPass,
    resize,
  };
}
