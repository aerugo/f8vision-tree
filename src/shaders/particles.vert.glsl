// Particle (firefly/orb) vertex shader

uniform float uTime;
uniform float uPixelRatio;

attribute float size;
attribute vec3 color;
attribute float phase;
attribute float frequency;

varying vec3 vColor;
varying float vAlpha;

void main() {
  vColor = color;

  // Pulsing glow
  float pulse = sin(uTime * frequency + phase) * 0.5 + 0.5;
  vAlpha = 0.3 + pulse * 0.7;

  // Floating motion
  vec3 pos = position;
  pos.y += sin(uTime * 0.5 + phase) * 0.2;
  pos.x += sin(uTime * 0.3 + phase * 2.0) * 0.1;
  pos.z += cos(uTime * 0.4 + phase * 1.5) * 0.1;

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);

  // Size attenuation
  float sizeAttenuation = size * uPixelRatio * (300.0 / -mvPosition.z);
  gl_PointSize = sizeAttenuation * (0.5 + pulse * 0.5);

  gl_Position = projectionMatrix * mvPosition;
}
