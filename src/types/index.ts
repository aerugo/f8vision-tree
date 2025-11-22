import type { Vector3, Color } from 'three';

/**
 * Person data from YAML input
 */
export interface PersonData {
  name: string;
  born?: number;
  died?: number;
  biography?: string;
  children?: PersonData[];
}

/**
 * Parsed family structure from YAML
 */
export interface FamilyData {
  name: string;
  root: PersonData;
}

/**
 * YAML file structure
 */
export interface FamilyYAML {
  family: FamilyData;
}

/**
 * Processed person with computed metrics
 */
export interface Person {
  id: string;
  name: string;
  born?: number | undefined;
  died?: number | undefined;
  biography: string;
  biographyLength: number;
  /** Normalized 0-1 based on biography length relative to family max */
  prominence: number;
  children: Person[];
  parent?: Person | undefined;
  depth: number;
}

/**
 * Tree node representing a point in 3D space with branch properties
 */
export interface TreeNode {
  id: string;
  person: Person;
  position: Vector3;
  direction: Vector3;
  radius: number;
  children: TreeNode[];
  parent?: TreeNode | undefined;
  depth: number;
}

/**
 * Parameters for tree generation algorithm
 */
export interface TreeGenerationParams {
  /** Base trunk radius */
  trunkRadius: number;
  /** How much radius decreases per generation */
  radiusDecay: number;
  /** Base branch length */
  branchLength: number;
  /** How much length decreases per generation */
  lengthDecay: number;
  /** Base branching angle in radians */
  branchAngle: number;
  /** Random variation in branch angle */
  angleVariation: number;
  /** Twist per segment in radians */
  twistFactor: number;
  /** Number of segments per branch for smoothness */
  segmentsPerBranch: number;
  /** How much prominence affects branch thickness */
  prominenceThicknessMultiplier: number;
  /** How much prominence affects glow intensity */
  prominenceGlowMultiplier: number;
}

/**
 * Branch segment for mesh generation
 */
export interface BranchSegment {
  startPoint: Vector3;
  endPoint: Vector3;
  startRadius: number;
  endRadius: number;
  /** Control points for Catmull-Rom spline */
  controlPoints: Vector3[];
  /** Twist angle for this segment */
  twist: number;
  /** Associated person data */
  person: Person;
  /** Depth in tree */
  depth: number;
}

/**
 * Glow parameters for bioluminescence effect
 */
export interface GlowParams {
  /** Base color of the glow */
  baseColor: Color;
  /** Edge/rim color */
  rimColor: Color;
  /** Intensity multiplier 0-1 */
  intensity: number;
  /** Fresnel power for rim lighting */
  fresnelPower: number;
  /** Pulse speed */
  pulseSpeed: number;
}

/**
 * Particle (firefly/orb) properties
 */
export interface Particle {
  position: Vector3;
  velocity: Vector3;
  /** Base size */
  size: number;
  /** Current glow phase 0-2PI */
  phase: number;
  /** Pulse frequency */
  frequency: number;
  /** Color */
  color: Color;
  /** Lifetime remaining */
  life: number;
}

/**
 * Growth animation state
 */
export interface GrowthState {
  /** 0-1 progress of overall growth */
  progress: number;
  /** Current phase of growth */
  phase: 'trunk' | 'primary' | 'secondary' | 'details';
  /** Per-branch growth progress */
  branchProgress: Map<string, number>;
}

/**
 * Camera configuration
 */
export interface CameraConfig {
  /** Initial distance from tree */
  distance: number;
  /** Minimum zoom distance */
  minDistance: number;
  /** Maximum zoom distance */
  maxDistance: number;
  /** Initial polar angle */
  polarAngle: number;
  /** Initial azimuthal angle */
  azimuthAngle: number;
  /** Auto-rotate speed (0 = disabled) */
  autoRotateSpeed: number;
}

/**
 * Engine configuration
 */
export interface EngineConfig {
  /** Container element ID */
  containerId: string;
  /** Background color */
  backgroundColor: number;
  /** Enable post-processing */
  postProcessing: boolean;
  /** Enable debug mode (wireframes, helpers) */
  debug: boolean;
  /** Tree generation parameters */
  treeParams: TreeGenerationParams;
  /** Camera configuration */
  camera: CameraConfig;
}

/**
 * Default tree generation parameters
 */
export const DEFAULT_TREE_PARAMS: TreeGenerationParams = {
  trunkRadius: 0.3,
  radiusDecay: 0.7,
  branchLength: 2.0,
  lengthDecay: 0.8,
  branchAngle: Math.PI / 5, // 36 degrees
  angleVariation: Math.PI / 12, // 15 degrees
  twistFactor: Math.PI / 8,
  segmentsPerBranch: 8,
  prominenceThicknessMultiplier: 0.5,
  prominenceGlowMultiplier: 1.0,
};

/**
 * Default camera configuration
 */
export const DEFAULT_CAMERA_CONFIG: CameraConfig = {
  distance: 15,
  minDistance: 5,
  maxDistance: 50,
  polarAngle: Math.PI / 3,
  azimuthAngle: 0,
  autoRotateSpeed: 0.2,
};

/**
 * Default engine configuration
 */
export const DEFAULT_ENGINE_CONFIG: EngineConfig = {
  containerId: 'canvas-container',
  backgroundColor: 0x000000,
  postProcessing: true,
  debug: false,
  treeParams: DEFAULT_TREE_PARAMS,
  camera: DEFAULT_CAMERA_CONFIG,
};
