import {
  BufferGeometry,
  Float32BufferAttribute,
  Vector3,
  Quaternion,
} from 'three';
import type { BranchSegment } from '@/types';
import { generateSplinePath, generateSplineTangents } from '@/utils/splines';
import { lerp } from '@/utils/math';
import { fbm } from '@/utils/noise';

/**
 * Configuration for branch mesh generation.
 */
export interface BranchGeometryConfig {
  /** Number of radial segments around each branch ring */
  radialSegments: number;
  /** Number of rings along each branch */
  ringsPerBranch: number;
  /** UV tiling factor */
  uvTiling: number;
  /** Organic noise strength for surface variation */
  noiseStrength: number;
  /** Noise frequency */
  noiseFrequency: number;
}

const DEFAULT_CONFIG: BranchGeometryConfig = {
  radialSegments: 8,
  ringsPerBranch: 12,
  uvTiling: 1.0,
  noiseStrength: 0.05,
  noiseFrequency: 2.0,
};

/**
 * Generates organic branch mesh geometry from branch segments.
 */
export class BranchGeometry {
  private config: BranchGeometryConfig;

  constructor(config: Partial<BranchGeometryConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Generate combined geometry for all branch segments.
   */
  generateGeometry(segments: BranchSegment[]): BufferGeometry {
    const allPositions: number[] = [];
    const allNormals: number[] = [];
    const allUvs: number[] = [];
    const allIndices: number[] = [];
    const allProminence: number[] = [];
    const allDepth: number[] = [];

    let indexOffset = 0;

    for (const segment of segments) {
      const {
        positions,
        normals,
        uvs,
        indices,
        prominence,
        depth,
      } = this.generateSegmentGeometry(segment, indexOffset);

      allPositions.push(...positions);
      allNormals.push(...normals);
      allUvs.push(...uvs);
      allIndices.push(...indices);
      allProminence.push(...prominence);
      allDepth.push(...depth);

      indexOffset += positions.length / 3;
    }

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(allPositions, 3));
    geometry.setAttribute('normal', new Float32BufferAttribute(allNormals, 3));
    geometry.setAttribute('uv', new Float32BufferAttribute(allUvs, 2));
    geometry.setAttribute('prominence', new Float32BufferAttribute(allProminence, 1));
    geometry.setAttribute('depth', new Float32BufferAttribute(allDepth, 1));
    geometry.setIndex(allIndices);

    geometry.computeBoundingSphere();
    geometry.computeBoundingBox();

    return geometry;
  }

  /**
   * Generate geometry for a single branch segment.
   */
  private generateSegmentGeometry(
    segment: BranchSegment,
    indexOffset: number
  ): {
    positions: number[];
    normals: number[];
    uvs: number[];
    indices: number[];
    prominence: number[];
    depth: number[];
  } {
    const { radialSegments, ringsPerBranch, uvTiling, noiseStrength, noiseFrequency } =
      this.config;

    // Generate smooth path along the branch
    const pathPoints = generateSplinePath(segment.controlPoints, ringsPerBranch);
    const pathTangents = generateSplineTangents(segment.controlPoints, ringsPerBranch);

    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const prominence: number[] = [];
    const depth: number[] = [];

    // Generate rings along the branch
    for (let ring = 0; ring < ringsPerBranch; ring++) {
      const t = ring / (ringsPerBranch - 1);
      const center = pathPoints[ring]!;
      const tangent = pathTangents[ring]!;

      // Interpolate radius
      const radius = lerp(segment.startRadius, segment.endRadius, t);

      // Calculate rotation to align with tangent
      const up = new Vector3(0, 1, 0);
      const quaternion = new Quaternion().setFromUnitVectors(up, tangent);

      // Apply twist
      const twistAngle = segment.twist * t;
      const twistQuat = new Quaternion().setFromAxisAngle(tangent, twistAngle);
      quaternion.premultiply(twistQuat);

      // Generate vertices around the ring
      for (let i = 0; i <= radialSegments; i++) {
        const angle = (i / radialSegments) * Math.PI * 2;

        // Base position on unit circle
        const basePos = new Vector3(Math.cos(angle), 0, Math.sin(angle));

        // Apply rotation
        basePos.applyQuaternion(quaternion);

        // Add organic noise
        const noiseVal = fbm(
          center.x * noiseFrequency + angle,
          center.y * noiseFrequency,
          center.z * noiseFrequency + t
        );
        const noiseOffset = 1 + noiseVal * noiseStrength;

        // Scale by radius and apply noise
        basePos.multiplyScalar(radius * noiseOffset);

        // Translate to center
        const finalPos = center.clone().add(basePos);

        positions.push(finalPos.x, finalPos.y, finalPos.z);

        // Normal points outward from center
        const normal = basePos.clone().normalize();
        normals.push(normal.x, normal.y, normal.z);

        // UVs
        const u = i / radialSegments;
        const v = t * uvTiling;
        uvs.push(u, v);

        // Custom attributes for shader
        prominence.push(segment.person.prominence);
        depth.push(segment.depth);
      }
    }

    // Generate indices for triangles
    for (let ring = 0; ring < ringsPerBranch - 1; ring++) {
      for (let i = 0; i < radialSegments; i++) {
        const a = ring * (radialSegments + 1) + i + indexOffset;
        const b = a + radialSegments + 1;
        const c = a + 1;
        const d = b + 1;

        // Two triangles per quad
        indices.push(a, b, c);
        indices.push(c, b, d);
      }
    }

    return { positions, normals, uvs, indices, prominence, depth };
  }

  /**
   * Generate a cap geometry at the end of a branch.
   */
  generateCap(
    center: Vector3,
    normal: Vector3,
    radius: number,
    prominence: number,
    depthValue: number
  ): BufferGeometry {
    const { radialSegments } = this.config;

    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const prominenceArr: number[] = [];
    const depthArr: number[] = [];

    // Center vertex
    positions.push(center.x, center.y, center.z);
    normals.push(normal.x, normal.y, normal.z);
    uvs.push(0.5, 0.5);
    prominenceArr.push(prominence);
    depthArr.push(depthValue);

    // Calculate perpendicular vectors
    const up = new Vector3(0, 1, 0);
    const right = up.clone().cross(normal).normalize();
    if (right.length() < 0.01) {
      right.set(1, 0, 0).cross(normal).normalize();
    }
    const forward = normal.clone().cross(right).normalize();

    // Ring vertices
    for (let i = 0; i <= radialSegments; i++) {
      const angle = (i / radialSegments) * Math.PI * 2;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      const vertex = center
        .clone()
        .add(right.clone().multiplyScalar(x))
        .add(forward.clone().multiplyScalar(z));

      positions.push(vertex.x, vertex.y, vertex.z);
      normals.push(normal.x, normal.y, normal.z);
      uvs.push(0.5 + Math.cos(angle) * 0.5, 0.5 + Math.sin(angle) * 0.5);
      prominenceArr.push(prominence);
      depthArr.push(depthValue);
    }

    // Indices (fan from center)
    for (let i = 0; i < radialSegments; i++) {
      indices.push(0, i + 1, i + 2);
    }

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
    geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
    geometry.setAttribute('prominence', new Float32BufferAttribute(prominenceArr, 1));
    geometry.setAttribute('depth', new Float32BufferAttribute(depthArr, 1));
    geometry.setIndex(indices);

    return geometry;
  }

  /**
   * Get vertex count estimate for a set of segments.
   */
  estimateVertexCount(segments: BranchSegment[]): number {
    const { radialSegments, ringsPerBranch } = this.config;
    const verticesPerSegment = ringsPerBranch * (radialSegments + 1);
    return segments.length * verticesPerSegment;
  }

  /**
   * Get triangle count estimate for a set of segments.
   */
  estimateTriangleCount(segments: BranchSegment[]): number {
    const { radialSegments, ringsPerBranch } = this.config;
    const trianglesPerSegment = (ringsPerBranch - 1) * radialSegments * 2;
    return segments.length * trianglesPerSegment;
  }
}
