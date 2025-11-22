// Particle (firefly/orb) fragment shader

varying vec3 vColor;
varying float vAlpha;

void main() {
  // Soft circular particle
  vec2 center = gl_PointCoord - vec2(0.5);
  float dist = length(center);

  // Soft falloff
  float alpha = 1.0 - smoothstep(0.0, 0.5, dist);
  alpha *= vAlpha;

  // Glow effect (brighter in center)
  float glow = exp(-dist * 4.0);
  vec3 finalColor = vColor * (1.0 + glow * 2.0);

  gl_FragColor = vec4(finalColor, alpha);
}
