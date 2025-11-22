import { describe, it, expect, beforeEach } from 'vitest';
import { TreeGenerator } from '@/tree/TreeGenerator';
import { FamilyParser } from '@/family/FamilyParser';
import { DEFAULT_TREE_PARAMS } from '@/types';

describe('TreeGenerator', () => {
  let generator: TreeGenerator;
  let parser: FamilyParser;

  beforeEach(() => {
    generator = new TreeGenerator(DEFAULT_TREE_PARAMS, 12345);
    parser = new FamilyParser();
  });

  describe('generateTree', () => {
    it('should generate a tree node from a single person', () => {
      const { root } = parser.parse(`
family:
  name: "Test"
  root:
    name: "Person"
`);
      const treeNode = generator.generateTree(root);

      expect(treeNode).toBeDefined();
      expect(treeNode.person.name).toBe('Person');
      expect(treeNode.children).toHaveLength(0);
    });

    it('should place root node at origin with upward direction', () => {
      const { root } = parser.parse(`
family:
  name: "Test"
  root:
    name: "Person"
`);
      const treeNode = generator.generateTree(root);

      expect(treeNode.position.x).toBeCloseTo(0);
      expect(treeNode.position.y).toBeCloseTo(0);
      expect(treeNode.position.z).toBeCloseTo(0);
      expect(treeNode.direction.y).toBeGreaterThan(0.9); // Mostly upward
    });

    it('should generate children at higher positions than parent', () => {
      const { root } = parser.parse(`
family:
  name: "Test"
  root:
    name: "Parent"
    children:
      - name: "Child"
`);
      const treeNode = generator.generateTree(root);

      expect(treeNode.children).toHaveLength(1);
      expect(treeNode.children[0]!.position.y).toBeGreaterThan(treeNode.position.y);
    });

    it('should spread multiple children at different angles', () => {
      const { root } = parser.parse(`
family:
  name: "Test"
  root:
    name: "Parent"
    children:
      - name: "Child 1"
      - name: "Child 2"
`);
      const treeNode = generator.generateTree(root);

      expect(treeNode.children).toHaveLength(2);

      // Children should be at different horizontal positions
      const child1 = treeNode.children[0]!;
      const child2 = treeNode.children[1]!;

      // They should be spread apart (at least a small distance given branch geometry)
      const distance = child1.position.distanceTo(child2.position);
      expect(distance).toBeGreaterThan(0.1);
    });

    it('should reduce branch radius with depth', () => {
      const { root } = parser.parse(`
family:
  name: "Test"
  root:
    name: "Grandparent"
    children:
      - name: "Parent"
        children:
          - name: "Child"
`);
      const treeNode = generator.generateTree(root);

      const parent = treeNode.children[0]!;
      const child = parent.children[0]!;

      expect(treeNode.radius).toBeGreaterThan(parent.radius);
      expect(parent.radius).toBeGreaterThan(child.radius);
    });

    it('should increase radius based on prominence', () => {
      const { root } = parser.parse(`
family:
  name: "Test"
  root:
    name: "Parent"
    biography: "A very long biography that increases prominence significantly"
    children:
      - name: "Child"
        biography: "Short"
`);
      const treeNode = generator.generateTree(root);
      const child = treeNode.children[0]!;

      // Root should have higher radius due to prominence
      // (relative to what it would be with same depth)
      expect(treeNode.radius).toBeGreaterThan(child.radius * 1.5);
    });

    it('should set correct depth for each node', () => {
      const { root } = parser.parse(`
family:
  name: "Test"
  root:
    name: "A"
    children:
      - name: "B"
        children:
          - name: "C"
`);
      const treeNode = generator.generateTree(root);

      expect(treeNode.depth).toBe(0);
      expect(treeNode.children[0]!.depth).toBe(1);
      expect(treeNode.children[0]!.children[0]!.depth).toBe(2);
    });

    it('should set parent references correctly', () => {
      const { root } = parser.parse(`
family:
  name: "Test"
  root:
    name: "Parent"
    children:
      - name: "Child"
`);
      const treeNode = generator.generateTree(root);

      expect(treeNode.parent).toBeUndefined();
      expect(treeNode.children[0]!.parent).toBe(treeNode);
    });
  });

  describe('generateBranchSegments', () => {
    it('should generate segments for all branches', () => {
      const { root } = parser.parse(`
family:
  name: "Test"
  root:
    name: "Parent"
    children:
      - name: "Child 1"
      - name: "Child 2"
`);
      const treeNode = generator.generateTree(root);
      const segments = generator.generateBranchSegments(treeNode);

      // Should have trunk segment + 2 child branch segments
      expect(segments.length).toBeGreaterThanOrEqual(3);
    });

    it('should generate control points for smooth curves', () => {
      const { root } = parser.parse(`
family:
  name: "Test"
  root:
    name: "Parent"
    children:
      - name: "Child"
`);
      const treeNode = generator.generateTree(root);
      const segments = generator.generateBranchSegments(treeNode);

      // Each segment should have control points
      for (const segment of segments) {
        expect(segment.controlPoints.length).toBeGreaterThanOrEqual(2);
      }
    });

    it('should connect segment endpoints properly', () => {
      const { root } = parser.parse(`
family:
  name: "Test"
  root:
    name: "Parent"
    children:
      - name: "Child"
`);
      const treeNode = generator.generateTree(root);
      const segments = generator.generateBranchSegments(treeNode);

      // Find trunk and child branch segments
      const trunkSegment = segments.find(s => s.depth === 0);
      const childSegment = segments.find(s => s.depth === 1);

      expect(trunkSegment).toBeDefined();
      expect(childSegment).toBeDefined();

      // Child segment should start near trunk endpoint
      // (with some tolerance for organic variation)
      const distance = childSegment!.startPoint.distanceTo(trunkSegment!.endPoint);
      expect(distance).toBeLessThan(1.0);
    });
  });

  describe('getTotalNodeCount', () => {
    it('should count all nodes in tree', () => {
      const { root } = parser.parse(`
family:
  name: "Test"
  root:
    name: "A"
    children:
      - name: "B"
      - name: "C"
        children:
          - name: "D"
`);
      const treeNode = generator.generateTree(root);
      expect(generator.getTotalNodeCount(treeNode)).toBe(4);
    });
  });

  describe('deterministic generation', () => {
    it('should produce same results with same seed', () => {
      const yaml = `
family:
  name: "Test"
  root:
    name: "Parent"
    children:
      - name: "Child 1"
      - name: "Child 2"
`;
      const { root } = parser.parse(yaml);

      const generator1 = new TreeGenerator(DEFAULT_TREE_PARAMS, 42);
      const generator2 = new TreeGenerator(DEFAULT_TREE_PARAMS, 42);

      const tree1 = generator1.generateTree(root);
      const tree2 = generator2.generateTree(root);

      expect(tree1.children[0]!.position.x).toBeCloseTo(tree2.children[0]!.position.x);
      expect(tree1.children[0]!.position.y).toBeCloseTo(tree2.children[0]!.position.y);
      expect(tree1.children[0]!.position.z).toBeCloseTo(tree2.children[0]!.position.z);
    });

    it('should produce different results with different seeds', () => {
      const yaml = `
family:
  name: "Test"
  root:
    name: "Parent"
    children:
      - name: "Child"
`;
      const { root: root1 } = parser.parse(yaml);
      const { root: root2 } = parser.parse(yaml);

      const generator1 = new TreeGenerator(DEFAULT_TREE_PARAMS, 42);
      const generator2 = new TreeGenerator(DEFAULT_TREE_PARAMS, 999);

      const tree1 = generator1.generateTree(root1);
      const tree2 = generator2.generateTree(root2);

      // At least one coordinate should be different
      const child1 = tree1.children[0]!;
      const child2 = tree2.children[0]!;

      const positionsDifferent =
        Math.abs(child1.position.x - child2.position.x) > 0.01 ||
        Math.abs(child1.position.z - child2.position.z) > 0.01;

      expect(positionsDifferent).toBe(true);
    });
  });
});
