// Branch vertex shader
// Handles position, normal transformation, and passes data to fragment shader

uniform float uTime;
uniform float uGrowthProgress;

attribute float prominence;
attribute float depth;

varying vec3 vNormal;
varying vec3 vPosition;
varying vec3 vWorldPosition;
varying vec2 vUv;
varying float vProminence;
varying float vDepth;
varying float vGrowthFactor;

// Organic displacement function
float organicDisplacement(vec3 pos, float time) {
  float wave1 = sin(pos.y * 2.0 + time * 0.5) * 0.02;
  float wave2 = sin(pos.x * 3.0 + pos.z * 2.0 + time * 0.3) * 0.01;
  return wave1 + wave2;
}

void main() {
  vNormal = normalize(normalMatrix * normal);
  vUv = uv;
  vProminence = prominence;
  vDepth = depth;

  // Calculate growth factor based on depth and progress
  float depthProgress = 1.0 - (depth * 0.2); // Earlier depths grow first
  vGrowthFactor = smoothstep(depthProgress - 0.3, depthProgress, uGrowthProgress);

  // Apply growth scale
  vec3 scaledPosition = position * vGrowthFactor;

  // Add subtle organic movement
  float displacement = organicDisplacement(position, uTime) * prominence;
  scaledPosition += normal * displacement;

  vec4 worldPosition = modelMatrix * vec4(scaledPosition, 1.0);
  vWorldPosition = worldPosition.xyz;
  vPosition = scaledPosition;

  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
