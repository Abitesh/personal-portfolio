import * as THREE from 'three';

// Acquire the actual rendering context once. A browser declining WebGL2 is an
// expected capability fallback, not a renderer exception or a second GPU probe.
export function createReviewRenderer(alpha = false) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', {
    alpha, antialias: true, depth: true, stencil: false,
    premultipliedAlpha: true, preserveDrawingBuffer: false,
    powerPreference: 'low-power', failIfMajorPerformanceCaveat: false,
  });
  if (!context) return null;
  return new THREE.WebGLRenderer({ canvas, context, antialias: true, alpha, powerPreference: 'low-power' });
}
