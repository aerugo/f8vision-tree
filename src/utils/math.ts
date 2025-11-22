import { Vector3, Quaternion, Matrix4 } from 'three';

/**
 * Linear interpolation between two values.
 */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Clamp a value between min and max.
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Map a value from one range to another.
 */
export function mapRange(
  value: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number
): number {
  return ((value - inMin) / (inMax - inMin)) * (outMax - outMin) + outMin;
}

/**
 * Smooth step interpolation.
 */
export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Ease in-out cubic.
 */
export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Rotate a vector around an axis by an angle.
 */
export function rotateVectorAroundAxis(
  vector: Vector3,
  axis: Vector3,
  angle: number
): Vector3 {
  const quaternion = new Quaternion().setFromAxisAngle(axis.clone().normalize(), angle);
  return vector.clone().applyQuaternion(quaternion);
}

/**
 * Get a perpendicular vector to the given vector.
 */
export function getPerpendicularVector(vector: Vector3): Vector3 {
  const absX = Math.abs(vector.x);
  const absY = Math.abs(vector.y);
  const absZ = Math.abs(vector.z);

  // Choose the axis that's least parallel to the vector
  let reference: Vector3;
  if (absX <= absY && absX <= absZ) {
    reference = new Vector3(1, 0, 0);
  } else if (absY <= absZ) {
    reference = new Vector3(0, 1, 0);
  } else {
    reference = new Vector3(0, 0, 1);
  }

  return vector.clone().cross(reference).normalize();
}

/**
 * Create rotation matrix that aligns fromDir to toDir.
 */
export function createAlignmentMatrix(fromDir: Vector3, toDir: Vector3): Matrix4 {
  const quaternion = new Quaternion().setFromUnitVectors(
    fromDir.clone().normalize(),
    toDir.clone().normalize()
  );
  return new Matrix4().makeRotationFromQuaternion(quaternion);
}

/**
 * Seeded random number generator (Mulberry32).
 */
export class SeededRandom {
  private seed: number;

  constructor(seed: number) {
    this.seed = seed;
  }

  /**
   * Get next random number between 0 and 1.
   */
  next(): number {
    let t = (this.seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /**
   * Get random number in range [min, max].
   */
  range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  /**
   * Get random number with gaussian distribution.
   */
  gaussian(mean = 0, stdDev = 1): number {
    const u1 = this.next();
    const u2 = this.next();
    const z0 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    return z0 * stdDev + mean;
  }
}
