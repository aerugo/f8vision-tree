import { Mesh, Group, SphereGeometry, MeshBasicMaterial, Color } from 'three';
import type { EngineConfig, TreeGenerationParams, Person, TreeNode } from '@/types';
import { DEFAULT_ENGINE_CONFIG, DEFAULT_TREE_PARAMS } from '@/types';
import { Engine } from '@/core/Engine';
import { FamilyParser } from '@/family/FamilyParser';
import { TreeGenerator } from '@/tree/TreeGenerator';
import { BranchGeometry } from '@/tree/BranchGeometry';
import { GrowthAnimator } from '@/tree/GrowthAnimator';
import { BranchMaterial } from '@/effects/BranchMaterial';
import { ParticleSystem } from '@/effects/ParticleSystem';
import { InfoPanel } from '@/interaction/InfoPanel';

/**
 * Configuration for the family tree visualizer.
 */
export interface VisualizerConfig {
  engine: Partial<EngineConfig>;
  tree: Partial<TreeGenerationParams>;
  growthDuration: number;
  autoPlay: boolean;
  seed: number;
}

const DEFAULT_VISUALIZER_CONFIG: VisualizerConfig = {
  engine: {},
  tree: {},
  growthDuration: 5.0,
  autoPlay: true,
  seed: 12345,
};

/**
 * Main class that orchestrates the family tree visualization.
 */
export class FamilyTreeVisualizer {
  private config: VisualizerConfig;
  private engine: Engine;
  private parser: FamilyParser;
  private treeGenerator: TreeGenerator;
  private branchGeometry: BranchGeometry;
  private growthAnimator: GrowthAnimator;
  private particleSystem: ParticleSystem;
  private infoPanel: InfoPanel;

  private treeMesh: Mesh | null = null;
  private branchMaterial: BranchMaterial | null = null;
  private treeGroup: Group;
  private rootTreeNode: TreeNode | null = null;
  private nodeMarkers: Map<string, Mesh> = new Map();

  constructor(config: Partial<VisualizerConfig> = {}) {
    this.config = { ...DEFAULT_VISUALIZER_CONFIG, ...config };

    // Initialize components
    const engineConfig = { ...DEFAULT_ENGINE_CONFIG, ...this.config.engine };
    const treeParams = { ...DEFAULT_TREE_PARAMS, ...this.config.tree };

    this.engine = new Engine(engineConfig);
    this.parser = new FamilyParser();
    this.treeGenerator = new TreeGenerator(treeParams, this.config.seed);
    this.branchGeometry = new BranchGeometry();
    this.growthAnimator = new GrowthAnimator(this.config.growthDuration);
    this.particleSystem = new ParticleSystem({}, this.config.seed + 1);
    this.infoPanel = new InfoPanel();

    this.treeGroup = new Group();
    this.engine.add(this.treeGroup);

    // Set up hover handling
    this.engine.setHoverCallback((person, _position) => {
      if (person) {
        this.infoPanel.show(person);
      } else {
        this.infoPanel.hide();
      }
    });

    // Set up growth progress callback
    this.growthAnimator.onProgress((progress) => {
      if (this.branchMaterial) {
        this.branchMaterial.setGrowthProgress(progress);
      }
    });
  }

  /**
   * Load family data from YAML string.
   */
  loadFromYAML(yamlString: string): void {
    const { root, familyName } = this.parser.parse(yamlString);
    console.log(`Loaded family: ${familyName} with ${this.parser.countNodes(root)} members`);

    this.buildTree(root);
  }

  /**
   * Load family data from URL.
   */
  async loadFromURL(url: string): Promise<void> {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to load family data: ${response.statusText}`);
    }
    const yamlString = await response.text();
    this.loadFromYAML(yamlString);
  }

  /**
   * Build the 3D tree from person data.
   */
  private buildTree(rootPerson: Person): void {
    // Clear existing tree
    this.clearTree();

    // Generate tree structure
    this.rootTreeNode = this.treeGenerator.generateTree(rootPerson);

    // Generate branch segments
    const segments = this.treeGenerator.generateBranchSegments(this.rootTreeNode);
    console.log(`Generated ${segments.length} branch segments`);

    // Generate mesh geometry
    const geometry = this.branchGeometry.generateGeometry(segments);
    console.log(`Geometry: ${geometry.attributes['position']?.count} vertices`);

    // Create material
    this.branchMaterial = new BranchMaterial({
      baseColor: new Color(0.3, 0.15, 0.1),
      glowColor: new Color(1.0, 0.5, 0.2),
      rimColor: new Color(0.4, 0.7, 1.0),
      glowIntensity: 1.5,
      pulseSpeed: 0.8,
    });

    // Create mesh
    this.treeMesh = new Mesh(geometry, this.branchMaterial);
    this.treeGroup.add(this.treeMesh);

    // Create invisible markers for hover interaction at each node
    this.createNodeMarkers(this.rootTreeNode);

    // Generate particles
    this.particleSystem.generateFromTree(this.rootTreeNode);
    this.engine.add(this.particleSystem.getObject());

    console.log(`Particles: ${this.particleSystem.getParticleCount()}`);

    // Start growth animation if autoPlay
    if (this.config.autoPlay) {
      this.growthAnimator.start();
    } else {
      this.growthAnimator.skipToEnd();
    }
  }

  /**
   * Create invisible marker meshes for hover detection.
   */
  private createNodeMarkers(node: TreeNode): void {
    // Create a small sphere at node position for raycasting
    const markerGeometry = new SphereGeometry(0.3, 8, 8);
    const markerMaterial = new MeshBasicMaterial({
      visible: false, // Invisible but still raycastable
    });

    const marker = new Mesh(markerGeometry, markerMaterial);
    marker.position.copy(node.position);
    marker.position.y += 1; // Offset to branch center

    this.treeGroup.add(marker);
    this.nodeMarkers.set(node.id, marker);
    this.engine.registerInteractive(marker, node.person);

    // Process children
    for (const child of node.children) {
      this.createNodeMarkers(child);
    }
  }

  /**
   * Clear existing tree.
   */
  private clearTree(): void {
    if (this.treeMesh) {
      this.treeGroup.remove(this.treeMesh);
      this.treeMesh.geometry.dispose();
      this.treeMesh = null;
    }

    if (this.branchMaterial) {
      this.branchMaterial.dispose();
      this.branchMaterial = null;
    }

    // Remove node markers
    for (const marker of this.nodeMarkers.values()) {
      this.treeGroup.remove(marker);
      marker.geometry.dispose();
      (marker.material as MeshBasicMaterial).dispose();
    }
    this.nodeMarkers.clear();

    // Remove particles
    this.engine.remove(this.particleSystem.getObject());

    this.rootTreeNode = null;
  }

  /**
   * Start the visualization.
   */
  start(): void {
    this.engine.start((time, _delta) => {
      this.update(time);
    });
  }

  /**
   * Stop the visualization.
   */
  stop(): void {
    this.engine.stop();
  }

  /**
   * Update loop.
   */
  private update(time: number): void {
    // Update growth animation
    this.growthAnimator.update(time);

    // Update material
    if (this.branchMaterial) {
      this.branchMaterial.updateTime(time);
      this.branchMaterial.updateCameraPosition(this.engine.getCamera().position);
    }

    // Update particles
    this.particleSystem.update(time);
  }

  /**
   * Play growth animation.
   */
  playGrowth(): void {
    this.growthAnimator.start();
  }

  /**
   * Reset and replay growth animation.
   */
  replayGrowth(): void {
    this.growthAnimator.reset();
    this.growthAnimator.start();
  }

  /**
   * Set growth progress manually (0-1).
   */
  setGrowthProgress(progress: number): void {
    this.growthAnimator.setProgress(progress);
  }

  /**
   * Skip growth animation to end.
   */
  skipGrowth(): void {
    this.growthAnimator.skipToEnd();
  }

  /**
   * Get the engine instance.
   */
  getEngine(): Engine {
    return this.engine;
  }

  /**
   * Dispose of all resources.
   */
  dispose(): void {
    this.clearTree();
    this.particleSystem.dispose();
    this.engine.dispose();
  }
}
