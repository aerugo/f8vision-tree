import { describe, it, expect, beforeEach } from 'vitest';
import { FamilyParser } from '@/family/FamilyParser';

describe('FamilyParser', () => {
  let parser: FamilyParser;

  beforeEach(() => {
    parser = new FamilyParser();
  });

  describe('parseYAML', () => {
    it('should parse a minimal family YAML', () => {
      const yaml = `
family:
  name: "Test Family"
  root:
    name: "Root Person"
`;
      const result = parser.parseYAML(yaml);
      expect(result.name).toBe('Test Family');
      expect(result.root.name).toBe('Root Person');
    });

    it('should parse children recursively', () => {
      const yaml = `
family:
  name: "Test Family"
  root:
    name: "Parent"
    children:
      - name: "Child 1"
      - name: "Child 2"
        children:
          - name: "Grandchild"
`;
      const result = parser.parseYAML(yaml);
      expect(result.root.children).toHaveLength(2);
      expect(result.root.children?.[0]?.name).toBe('Child 1');
      expect(result.root.children?.[1]?.name).toBe('Child 2');
      expect(result.root.children?.[1]?.children?.[0]?.name).toBe('Grandchild');
    });

    it('should parse biography and dates', () => {
      const yaml = `
family:
  name: "Test Family"
  root:
    name: "John Doe"
    born: 1950
    died: 2020
    biography: "A great person who did many things."
`;
      const result = parser.parseYAML(yaml);
      expect(result.root.born).toBe(1950);
      expect(result.root.died).toBe(2020);
      expect(result.root.biography).toBe('A great person who did many things.');
    });

    it('should throw on invalid YAML', () => {
      const yaml = 'not: valid: yaml: structure';
      expect(() => parser.parseYAML(yaml)).toThrow();
    });

    it('should throw when family key is missing', () => {
      const yaml = `
name: "Test Family"
root:
  name: "Person"
`;
      expect(() => parser.parseYAML(yaml)).toThrow(/missing.*family/i);
    });

    it('should throw when root is missing', () => {
      const yaml = `
family:
  name: "Test Family"
`;
      expect(() => parser.parseYAML(yaml)).toThrow(/missing.*root/i);
    });

    it('should throw when root name is missing', () => {
      const yaml = `
family:
  name: "Test Family"
  root:
    born: 1950
`;
      expect(() => parser.parseYAML(yaml)).toThrow(/missing.*name/i);
    });
  });

  describe('buildPersonTree', () => {
    it('should generate unique IDs for each person', () => {
      const yaml = `
family:
  name: "Test Family"
  root:
    name: "Parent"
    children:
      - name: "Child 1"
      - name: "Child 2"
`;
      const familyData = parser.parseYAML(yaml);
      const root = parser.buildPersonTree(familyData);

      expect(root.id).toBeDefined();
      expect(root.children[0]?.id).toBeDefined();
      expect(root.children[1]?.id).toBeDefined();
      expect(root.id).not.toBe(root.children[0]?.id);
      expect(root.children[0]?.id).not.toBe(root.children[1]?.id);
    });

    it('should set correct depth for each person', () => {
      const yaml = `
family:
  name: "Test Family"
  root:
    name: "Grandparent"
    children:
      - name: "Parent"
        children:
          - name: "Child"
`;
      const familyData = parser.parseYAML(yaml);
      const root = parser.buildPersonTree(familyData);

      expect(root.depth).toBe(0);
      expect(root.children[0]?.depth).toBe(1);
      expect(root.children[0]?.children[0]?.depth).toBe(2);
    });

    it('should set parent references', () => {
      const yaml = `
family:
  name: "Test Family"
  root:
    name: "Parent"
    children:
      - name: "Child"
`;
      const familyData = parser.parseYAML(yaml);
      const root = parser.buildPersonTree(familyData);

      expect(root.parent).toBeUndefined();
      expect(root.children[0]?.parent).toBe(root);
    });

    it('should calculate biography length', () => {
      const yaml = `
family:
  name: "Test Family"
  root:
    name: "Person"
    biography: "Short bio"
`;
      const familyData = parser.parseYAML(yaml);
      const root = parser.buildPersonTree(familyData);

      expect(root.biographyLength).toBe(9); // "Short bio" length
    });

    it('should handle empty biography', () => {
      const yaml = `
family:
  name: "Test Family"
  root:
    name: "Person"
`;
      const familyData = parser.parseYAML(yaml);
      const root = parser.buildPersonTree(familyData);

      expect(root.biography).toBe('');
      expect(root.biographyLength).toBe(0);
    });
  });

  describe('calculateProminence', () => {
    it('should normalize prominence to 0-1 range', () => {
      const yaml = `
family:
  name: "Test Family"
  root:
    name: "Person A"
    biography: "A very long biography that goes on and on about this person's life and achievements."
    children:
      - name: "Person B"
        biography: "Short"
      - name: "Person C"
        biography: "Medium length bio"
`;
      const familyData = parser.parseYAML(yaml);
      const root = parser.buildPersonTree(familyData);
      parser.calculateProminence(root);

      // Root has longest bio, should have prominence = 1
      expect(root.prominence).toBe(1);
      // Person B has shortest, should have prominence close to 0
      expect(root.children[0]?.prominence).toBeLessThan(0.2);
      // Person C has medium, should be in between
      expect(root.children[1]?.prominence).toBeGreaterThan(0.1);
      expect(root.children[1]?.prominence).toBeLessThan(0.5);
    });

    it('should set prominence to 0.5 when all biographies are empty', () => {
      const yaml = `
family:
  name: "Test Family"
  root:
    name: "Person"
    children:
      - name: "Child"
`;
      const familyData = parser.parseYAML(yaml);
      const root = parser.buildPersonTree(familyData);
      parser.calculateProminence(root);

      expect(root.prominence).toBe(0.5);
      expect(root.children[0]?.prominence).toBe(0.5);
    });
  });

  describe('parse (full pipeline)', () => {
    it('should parse YAML and return fully processed person tree', () => {
      const yaml = `
family:
  name: "Complete Family"
  root:
    name: "Ancestor"
    born: 1900
    biography: "The founder of the family line."
    children:
      - name: "Descendant"
        born: 1930
`;
      const { root, familyName } = parser.parse(yaml);

      expect(familyName).toBe('Complete Family');
      expect(root.name).toBe('Ancestor');
      expect(root.prominence).toBeGreaterThan(0);
      expect(root.children[0]?.parent).toBe(root);
    });
  });

  describe('countNodes', () => {
    it('should count total nodes in tree', () => {
      const yaml = `
family:
  name: "Test Family"
  root:
    name: "A"
    children:
      - name: "B"
        children:
          - name: "D"
          - name: "E"
      - name: "C"
`;
      const { root } = parser.parse(yaml);
      expect(parser.countNodes(root)).toBe(5);
    });
  });

  describe('getMaxDepth', () => {
    it('should return correct max depth', () => {
      const yaml = `
family:
  name: "Test Family"
  root:
    name: "A"
    children:
      - name: "B"
        children:
          - name: "D"
            children:
              - name: "F"
      - name: "C"
`;
      const { root } = parser.parse(yaml);
      expect(parser.getMaxDepth(root)).toBe(3);
    });

    it('should return 0 for single node', () => {
      const yaml = `
family:
  name: "Test Family"
  root:
    name: "A"
`;
      const { root } = parser.parse(yaml);
      expect(parser.getMaxDepth(root)).toBe(0);
    });
  });
});
