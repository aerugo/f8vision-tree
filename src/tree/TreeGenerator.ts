import { Vector3 } from 'three';
import type { Person, TreeNode, TreeGenerationParams, BranchSegment } from '@/types';
import { SeededRandom, rotateVectorAroundAxis, getPerpendicularVector } from '@/utils/math';
import { fbm } from '@/utils/noise';

/**
 * Generates 3D tree structure from family person data.
 * Uses L-system inspired algorithm with organic variations.
 */
export class TreeGenerator {
  private params: TreeGenerationParams;
  private random: SeededRandom;
  private nodeIdCounter = 0;

  constructor(params: TreeGenerationParams, seed = 12345) {
    this.params = params;
    this.random = new SeededRandom(seed);
  }

  /**
   * Generate a complete tree structure from a Person hierarchy.
   */
  generateTree(person: Person): TreeNode {
    this.nodeIdCounter = 0;
    return this.generateNode(person, new Vector3(0, 0, 0), new Vector3(0, 1, 0));
  }

  /**
   * Recursively generate tree nodes.
   */
  private generateNode(
    person: Person,
    position: Vector3,
    direction: Vector3,
    parent?: TreeNode
  ): TreeNode {
    const depth = person.depth;

    // Calculate radius with depth decay and prominence boost
    const baseRadius = this.params.trunkRadius * Math.pow(this.params.radiusDecay, depth);
    const prominenceBoost = 1 + person.prominence * this.params.prominenceThicknessMultiplier;
    const radius = baseRadius * prominenceBoost;

    const node: TreeNode = {
      id: `node-${++this.nodeIdCounter}`,
      person,
      position: position.clone(),
      direction: direction.clone().normalize(),
      radius,
      children: [],
      parent,
      depth,
    };

    // Generate children
    if (person.children.length > 0) {
      const childNodes = this.generateChildNodes(node, person.children);
      node.children = childNodes;
    }

    return node;
  }

  /**
   * Generate child tree nodes with proper spacing and angles.
   */
  private generateChildNodes(parent: TreeNode, children: Person[]): TreeNode[] {
    const numChildren = children.length;
    const childNodes: TreeNode[] = [];

    // Calculate branch length with decay
    const branchLength =
      this.params.branchLength * Math.pow(this.params.lengthDecay, parent.depth);

    // Get perpendicular vectors for spreading children
    const perpendicular = getPerpendicularVector(parent.direction);

    // Calculate branch end point (where children branch from)
    const branchEndPoint = parent.position
      .clone()
      .add(parent.direction.clone().multiplyScalar(branchLength));

    // Spread children around the branch
    const baseAngleStep = (Math.PI * 2) / numChildren;
    const startAngle = this.random.range(0, Math.PI * 2);

    for (let i = 0; i < numChildren; i++) {
      const child = children[i]!;

      // Calculate angle around parent direction
      const azimuthAngle = startAngle + i * baseAngleStep + this.random.range(-0.3, 0.3);

      // Rotate perpendicular vector around parent direction
      const spreadDirection = rotateVectorAroundAxis(
        perpendicular,
        parent.direction,
        azimuthAngle
      );

      // Apply branching angle with variation
      const branchAngle =
        this.params.branchAngle +
        this.random.range(-this.params.angleVariation, this.params.angleVariation);

      // Calculate child direction by rotating parent direction toward spread direction
      const childDirection = parent.direction
        .clone()
        .applyAxisAngle(spreadDirection.cross(parent.direction).normalize(), branchAngle)
        .normalize();

      // Add some organic twist using noise
      const noiseOffset = fbm(
        branchEndPoint.x * 0.5,
        branchEndPoint.y * 0.5,
        branchEndPoint.z * 0.5
      );
      const twist = this.params.twistFactor * noiseOffset;
      const twistedDirection = rotateVectorAroundAxis(
        childDirection,
        parent.direction,
        twist
      );

      // Child starts at branch end point with slight offset
      const childPosition = branchEndPoint.clone().add(
        twistedDirection.clone().multiplyScalar(0.1 * branchLength)
      );

      const childNode = this.generateNode(
        child,
        childPosition,
        twistedDirection,
        parent
      );
      childNodes.push(childNode);
    }

    return childNodes;
  }

  /**
   * Generate branch segments for mesh creation.
   * Each segment represents a piece of branch with control points for smooth curves.
   */
  generateBranchSegments(rootNode: TreeNode): BranchSegment[] {
    const segments: BranchSegment[] = [];
    this.collectBranchSegments(rootNode, segments);
    return segments;
  }

  /**
   * Recursively collect branch segments from tree nodes.
   */
  private collectBranchSegments(node: TreeNode, segments: BranchSegment[]): void {
    // Calculate branch length
    const branchLength =
      this.params.branchLength * Math.pow(this.params.lengthDecay, node.depth);

    // Calculate end point
    const endPoint = node.position
      .clone()
      .add(node.direction.clone().multiplyScalar(branchLength));

    // Generate control points for organic curve
    const controlPoints = this.generateControlPoints(
      node.position,
      endPoint,
      node.direction,
      branchLength
    );

    // Calculate radii
    const startRadius = node.radius;
    const endRadius = node.radius * this.params.radiusDecay;

    // Calculate twist for this segment
    const twist =
      this.params.twistFactor *
      this.random.range(-1, 1) *
      Math.pow(0.8, node.depth);

    const segment: BranchSegment = {
      startPoint: node.position.clone(),
      endPoint: endPoint.clone(),
      startRadius,
      endRadius,
      controlPoints,
      twist,
      person: node.person,
      depth: node.depth,
    };

    segments.push(segment);

    // Recursively process children
    for (const child of node.children) {
      this.collectBranchSegments(child, segments);
    }
  }

  /**
   * Generate control points for smooth organic branch curves.
   */
  private generateControlPoints(
    start: Vector3,
    end: Vector3,
    direction: Vector3,
    length: number
  ): Vector3[] {
    const numPoints = Math.max(3, this.params.segmentsPerBranch);
    const points: Vector3[] = [];

    // Get perpendicular for organic wobble
    const perpendicular = getPerpendicularVector(direction);
    const perpendicular2 = direction.clone().cross(perpendicular).normalize();

    for (let i = 0; i < numPoints; i++) {
      const t = i / (numPoints - 1);

      // Base position along line
      const basePos = new Vector3().lerpVectors(start, end, t);

      // Add organic displacement using noise
      if (i > 0 && i < numPoints - 1) {
        const noiseScale = 0.3;
        const displacementStrength = length * 0.1 * Math.sin(t * Math.PI);

        const noiseX = fbm(basePos.x * noiseScale, basePos.y * noiseScale, t);
        const noiseZ = fbm(basePos.z * noiseScale, basePos.y * noiseScale, t + 100);

        basePos.add(perpendicular.clone().multiplyScalar(noiseX * displacementStrength));
        basePos.add(perpendicular2.clone().multiplyScalar(noiseZ * displacementStrength));
      }

      points.push(basePos);
    }

    return points;
  }

  /**
   * Count total nodes in tree.
   */
  getTotalNodeCount(node: TreeNode): number {
    let count = 1;
    for (const child of node.children) {
      count += this.getTotalNodeCount(child);
    }
    return count;
  }

  /**
   * Get maximum depth in tree.
   */
  getMaxDepth(node: TreeNode): number {
    if (node.children.length === 0) {
      return node.depth;
    }
    return Math.max(...node.children.map(child => this.getMaxDepth(child)));
  }

  /**
   * Find node by ID.
   */
  findNodeById(root: TreeNode, id: string): TreeNode | null {
    if (root.id === id) {
      return root;
    }
    for (const child of root.children) {
      const found = this.findNodeById(child, id);
      if (found) {
        return found;
      }
    }
    return null;
  }

  /**
   * Get all nodes as flat array.
   */
  getAllNodes(root: TreeNode): TreeNode[] {
    const nodes: TreeNode[] = [root];
    for (const child of root.children) {
      nodes.push(...this.getAllNodes(child));
    }
    return nodes;
  }
}
