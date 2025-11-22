import yaml from 'js-yaml';
import type { PersonData, FamilyData, Person } from '@/types';

/**
 * Parser for family tree YAML data.
 * Converts YAML input into a processed Person tree with computed metrics.
 */
export class FamilyParser {
  private idCounter = 0;

  /**
   * Parse YAML string and return raw FamilyData structure.
   * Validates required fields and throws on invalid input.
   */
  parseYAML(yamlString: string): FamilyData {
    let parsed: unknown;

    try {
      parsed = yaml.load(yamlString);
    } catch (e) {
      throw new Error(`Invalid YAML syntax: ${e instanceof Error ? e.message : 'unknown error'}`);
    }

    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Invalid YAML: expected an object');
    }

    const obj = parsed as Record<string, unknown>;

    if (!('family' in obj) || !obj.family) {
      throw new Error('Invalid family YAML: missing "family" key');
    }

    const family = obj.family as Record<string, unknown>;

    if (!('root' in family) || !family.root) {
      throw new Error('Invalid family YAML: missing "root" in family');
    }

    const root = family.root as Record<string, unknown>;

    if (!('name' in root) || typeof root.name !== 'string') {
      throw new Error('Invalid family YAML: missing "name" in root person');
    }

    // Recursively validate person data
    this.validatePersonData(family.root as PersonData, 'root');

    return {
      name: typeof family.name === 'string' ? family.name : 'Unnamed Family',
      root: family.root as PersonData,
    };
  }

  /**
   * Validate person data structure recursively.
   */
  private validatePersonData(person: PersonData, path: string): void {
    if (!person.name || typeof person.name !== 'string') {
      throw new Error(`Invalid family YAML: missing "name" at ${path}`);
    }

    if (person.children) {
      if (!Array.isArray(person.children)) {
        throw new Error(`Invalid family YAML: "children" must be an array at ${path}`);
      }
      person.children.forEach((child, index) => {
        this.validatePersonData(child, `${path}.children[${index}]`);
      });
    }
  }

  /**
   * Build a Person tree from FamilyData with computed properties.
   */
  buildPersonTree(familyData: FamilyData, parent?: Person, depth = 0): Person {
    return this.buildPersonFromData(familyData.root, parent, depth);
  }

  /**
   * Internal recursive builder for Person nodes.
   */
  private buildPersonFromData(data: PersonData, parent?: Person, depth = 0): Person {
    const biography = typeof data.biography === 'string' ? data.biography.trim() : '';

    const person: Person = {
      id: this.generateId(),
      name: data.name,
      born: data.born,
      died: data.died,
      biography,
      biographyLength: biography.length,
      prominence: 0, // Will be calculated later
      children: [],
      parent,
      depth,
    };

    if (data.children && Array.isArray(data.children)) {
      person.children = data.children.map(childData =>
        this.buildPersonFromData(childData, person, depth + 1)
      );
    }

    return person;
  }

  /**
   * Generate a unique ID for a person.
   */
  private generateId(): string {
    return `person-${++this.idCounter}`;
  }

  /**
   * Calculate prominence for all persons in the tree.
   * Prominence is normalized 0-1 based on biography length.
   */
  calculateProminence(root: Person): void {
    // First, find max biography length in the entire tree
    const maxLength = this.findMaxBiographyLength(root);

    if (maxLength === 0) {
      // If all biographies are empty, set default prominence
      this.setProminenceRecursive(root, 0.5);
    } else {
      // Normalize all prominences
      this.normalizeProminenceRecursive(root, maxLength);
    }
  }

  /**
   * Find the maximum biography length in the tree.
   */
  private findMaxBiographyLength(person: Person): number {
    let max = person.biographyLength;
    for (const child of person.children) {
      const childMax = this.findMaxBiographyLength(child);
      if (childMax > max) {
        max = childMax;
      }
    }
    return max;
  }

  /**
   * Set prominence to a fixed value for all nodes.
   */
  private setProminenceRecursive(person: Person, value: number): void {
    person.prominence = value;
    for (const child of person.children) {
      this.setProminenceRecursive(child, value);
    }
  }

  /**
   * Normalize prominence based on max biography length.
   */
  private normalizeProminenceRecursive(person: Person, maxLength: number): void {
    person.prominence = person.biographyLength / maxLength;
    for (const child of person.children) {
      this.normalizeProminenceRecursive(child, maxLength);
    }
  }

  /**
   * Full parse pipeline: YAML string → processed Person tree.
   */
  parse(yamlString: string): { root: Person; familyName: string } {
    this.idCounter = 0; // Reset ID counter for consistent IDs

    const familyData = this.parseYAML(yamlString);
    const root = this.buildPersonTree(familyData);
    this.calculateProminence(root);

    return {
      root,
      familyName: familyData.name,
    };
  }

  /**
   * Count total nodes in the tree.
   */
  countNodes(person: Person): number {
    let count = 1;
    for (const child of person.children) {
      count += this.countNodes(child);
    }
    return count;
  }

  /**
   * Get maximum depth of the tree.
   */
  getMaxDepth(person: Person): number {
    if (person.children.length === 0) {
      return person.depth;
    }
    return Math.max(...person.children.map(child => this.getMaxDepth(child)));
  }
}
