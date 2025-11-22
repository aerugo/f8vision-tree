import { ShaderMaterial, Color, Vector3, DoubleSide } from 'three';

// Import shaders as raw strings
import branchVertexShader from '@/shaders/branch.vert.glsl?raw';
import branchFragmentShader from '@/shaders/branch.frag.glsl?raw';

/**
 * Configuration for branch material.
 */
export interface BranchMaterialConfig {
  baseColor: Color;
  glowColor: Color;
  rimColor: Color;
  glowIntensity: number;
  pulseSpeed: number;
}

const DEFAULT_CONFIG: BranchMaterialConfig = {
  baseColor: new Color(0.4, 0.2, 0.15), // Warm brown
  glowColor: new Color(1.0, 0.4, 0.2),  // Orange glow
  rimColor: new Color(0.3, 0.6, 1.0),   // Blue rim
  glowIntensity: 1.5,
  pulseSpeed: 1.0,
};

/**
 * Custom shader material for bioluminescent tree branches.
 */
export class BranchMaterial extends ShaderMaterial {
  constructor(config: Partial<BranchMaterialConfig> = {}) {
    const mergedConfig = { ...DEFAULT_CONFIG, ...config };

    super({
      vertexShader: branchVertexShader,
      fragmentShader: branchFragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uGrowthProgress: { value: 1.0 },
        uBaseColor: { value: mergedConfig.baseColor },
        uGlowColor: { value: mergedConfig.glowColor },
        uRimColor: { value: mergedConfig.rimColor },
        uGlowIntensity: { value: mergedConfig.glowIntensity },
        uPulseSpeed: { value: mergedConfig.pulseSpeed },
        uCameraPosition: { value: new Vector3() },
      },
      transparent: true,
      side: DoubleSide,
      depthWrite: true,
    });
  }

  /**
   * Update time uniform for animation.
   */
  updateTime(time: number): void {
    this.uniforms['uTime']!.value = time;
  }

  /**
   * Update growth progress (0-1).
   */
  setGrowthProgress(progress: number): void {
    this.uniforms['uGrowthProgress']!.value = Math.max(0, Math.min(1, progress));
  }

  /**
   * Update camera position for Fresnel effect.
   */
  updateCameraPosition(position: Vector3): void {
    this.uniforms['uCameraPosition']!.value.copy(position);
  }

  /**
   * Set glow intensity.
   */
  setGlowIntensity(intensity: number): void {
    this.uniforms['uGlowIntensity']!.value = intensity;
  }

  /**
   * Set colors.
   */
  setColors(base: Color, glow: Color, rim: Color): void {
    this.uniforms['uBaseColor']!.value = base;
    this.uniforms['uGlowColor']!.value = glow;
    this.uniforms['uRimColor']!.value = rim;
  }
}
