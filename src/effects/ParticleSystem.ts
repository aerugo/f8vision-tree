import {
  Points,
  BufferGeometry,
  Float32BufferAttribute,
  ShaderMaterial,
  Color,
  AdditiveBlending,
} from 'three';
import type { TreeNode } from '@/types';
import { SeededRandom } from '@/utils/math';

// Import shaders as raw strings
import particlesVertexShader from '@/shaders/particles.vert.glsl?raw';
import particlesFragmentShader from '@/shaders/particles.frag.glsl?raw';

/**
 * Configuration for particle system.
 */
export interface ParticleSystemConfig {
  /** Base number of particles */
  baseCount: number;
  /** How much prominence affects particle count */
  prominenceMultiplier: number;
  /** Spawn radius around branches */
  spawnRadius: number;
  /** Base particle size */
  baseSize: number;
  /** Size variation */
  sizeVariation: number;
  /** Particle colors */
  colors: Color[];
}

const DEFAULT_CONFIG: ParticleSystemConfig = {
  baseCount: 50,
  prominenceMultiplier: 100,
  spawnRadius: 0.5,
  baseSize: 0.15,
  sizeVariation: 0.1,
  colors: [
    new Color(0.3, 0.8, 1.0),   // Cyan
    new Color(0.5, 1.0, 0.8),   // Mint
    new Color(1.0, 0.8, 0.3),   // Warm yellow
    new Color(0.8, 0.4, 1.0),   // Purple
  ],
};

/**
 * Firefly/orb particle system that spawns around tree branches.
 */
export class ParticleSystem {
  private config: ParticleSystemConfig;
  private points: Points;
  private material: ShaderMaterial;
  private random: SeededRandom;

  constructor(config: Partial<ParticleSystemConfig> = {}, seed = 54321) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.random = new SeededRandom(seed);

    // Create empty geometry (will be populated later)
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute([], 3));
    geometry.setAttribute('size', new Float32BufferAttribute([], 1));
    geometry.setAttribute('color', new Float32BufferAttribute([], 3));
    geometry.setAttribute('phase', new Float32BufferAttribute([], 1));
    geometry.setAttribute('frequency', new Float32BufferAttribute([], 1));

    // Create shader material
    this.material = new ShaderMaterial({
      vertexShader: particlesVertexShader,
      fragmentShader: particlesFragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      },
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    });

    this.points = new Points(geometry, this.material);
  }

  /**
   * Generate particles around tree nodes based on prominence.
   */
  generateFromTree(rootNode: TreeNode): void {
    const positions: number[] = [];
    const sizes: number[] = [];
    const colors: number[] = [];
    const phases: number[] = [];
    const frequencies: number[] = [];

    this.collectParticles(rootNode, positions, sizes, colors, phases, frequencies);

    // Update geometry
    const geometry = this.points.geometry;
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setAttribute('size', new Float32BufferAttribute(sizes, 1));
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
    geometry.setAttribute('phase', new Float32BufferAttribute(phases, 1));
    geometry.setAttribute('frequency', new Float32BufferAttribute(frequencies, 1));

    geometry.computeBoundingSphere();
  }

  /**
   * Recursively collect particles from tree nodes.
   */
  private collectParticles(
    node: TreeNode,
    positions: number[],
    sizes: number[],
    colors: number[],
    phases: number[],
    frequencies: number[]
  ): void {
    // Calculate particle count based on prominence
    const particleCount = Math.floor(
      this.config.baseCount * node.person.prominence * this.config.prominenceMultiplier / 100
    );

    // Spawn particles around this node
    for (let i = 0; i < particleCount; i++) {
      // Random position around node
      const theta = this.random.range(0, Math.PI * 2);
      const phi = this.random.range(0, Math.PI);
      const radius = this.random.range(0.1, this.config.spawnRadius);

      const x = node.position.x + radius * Math.sin(phi) * Math.cos(theta);
      const y = node.position.y + radius * Math.cos(phi) + this.random.range(0, 2);
      const z = node.position.z + radius * Math.sin(phi) * Math.sin(theta);

      positions.push(x, y, z);

      // Random size
      const size = this.config.baseSize + this.random.range(-1, 1) * this.config.sizeVariation;
      sizes.push(size);

      // Random color from palette
      const colorIndex = Math.floor(this.random.range(0, this.config.colors.length - 0.01));
      const color = this.config.colors[colorIndex]!;
      colors.push(color.r, color.g, color.b);

      // Random phase and frequency for variation
      phases.push(this.random.range(0, Math.PI * 2));
      frequencies.push(this.random.range(0.5, 2.0));
    }

    // Process children
    for (const child of node.children) {
      this.collectParticles(child, positions, sizes, colors, phases, frequencies);
    }
  }

  /**
   * Update particle animation.
   */
  update(time: number): void {
    this.material.uniforms['uTime']!.value = time;
  }

  /**
   * Get the Points object for adding to scene.
   */
  getObject(): Points {
    return this.points;
  }

  /**
   * Get particle count.
   */
  getParticleCount(): number {
    const positions = this.points.geometry.getAttribute('position');
    return positions ? positions.count : 0;
  }

  /**
   * Set visibility.
   */
  setVisible(visible: boolean): void {
    this.points.visible = visible;
  }

  /**
   * Dispose of resources.
   */
  dispose(): void {
    this.points.geometry.dispose();
    this.material.dispose();
  }
}
