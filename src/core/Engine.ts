import {
  WebGLRenderer,
  Scene,
  PerspectiveCamera,
  Color,
  Vector2,
  Clock,
  Raycaster,
  Object3D,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import type { EngineConfig, Person } from '@/types';
import { DEFAULT_ENGINE_CONFIG } from '@/types';

export interface HoverCallback {
  (person: Person | null, position: { x: number; y: number }): void;
}

/**
 * Main 3D engine that manages rendering, camera, and interaction.
 */
export class Engine {
  private config: EngineConfig;
  private renderer: WebGLRenderer;
  private scene: Scene;
  private camera: PerspectiveCamera;
  private controls: OrbitControls;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private clock: Clock;
  private raycaster: Raycaster;
  private mouse: Vector2;
  private container: HTMLElement;
  private animationId: number | null = null;
  private onHoverCallback: HoverCallback | null = null;
  private interactiveObjects: Map<Object3D, Person> = new Map();
  private hoveredPerson: Person | null = null;

  constructor(config: Partial<EngineConfig> = {}) {
    this.config = { ...DEFAULT_ENGINE_CONFIG, ...config };
    this.clock = new Clock();
    this.raycaster = new Raycaster();
    this.mouse = new Vector2();

    // Get container
    const container = document.getElementById(this.config.containerId);
    if (!container) {
      throw new Error(`Container element '${this.config.containerId}' not found`);
    }
    this.container = container;

    // Initialize renderer
    this.renderer = new WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(new Color(this.config.backgroundColor));
    container.appendChild(this.renderer.domElement);

    // Initialize scene
    this.scene = new Scene();
    this.scene.background = new Color(this.config.backgroundColor);

    // Initialize camera
    const aspect = container.clientWidth / container.clientHeight;
    this.camera = new PerspectiveCamera(60, aspect, 0.1, 1000);
    this.camera.position.set(0, 5, this.config.camera.distance);
    this.camera.lookAt(0, 3, 0);

    // Initialize controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.minDistance = this.config.camera.minDistance;
    this.controls.maxDistance = this.config.camera.maxDistance;
    this.controls.target.set(0, 3, 0);
    this.controls.autoRotate = this.config.camera.autoRotateSpeed > 0;
    this.controls.autoRotateSpeed = this.config.camera.autoRotateSpeed;

    // Initialize post-processing
    if (this.config.postProcessing) {
      this.initPostProcessing();
    }

    // Set up event listeners
    this.setupEventListeners();

    // Hide loading indicator
    const loading = document.getElementById('loading');
    if (loading) {
      loading.style.display = 'none';
    }
  }

  /**
   * Initialize post-processing effects.
   */
  private initPostProcessing(): void {
    this.composer = new EffectComposer(this.renderer);

    const renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(renderPass);

    // Bloom for bioluminescence glow
    this.bloomPass = new UnrealBloomPass(
      new Vector2(this.container.clientWidth, this.container.clientHeight),
      0.8, // strength
      0.4, // radius
      0.2  // threshold
    );
    this.composer.addPass(this.bloomPass);
  }

  /**
   * Set up event listeners.
   */
  private setupEventListeners(): void {
    window.addEventListener('resize', this.onResize.bind(this));
    this.renderer.domElement.addEventListener('mousemove', this.onMouseMove.bind(this));
    this.renderer.domElement.addEventListener('click', this.onClick.bind(this));
  }

  /**
   * Handle window resize.
   */
  private onResize(): void {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(width, height);

    if (this.composer) {
      this.composer.setSize(width, height);
    }

    if (this.bloomPass) {
      this.bloomPass.resolution.set(width, height);
    }
  }

  /**
   * Handle mouse move for hover detection.
   */
  private onMouseMove(event: MouseEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    // Raycast for hover
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const intersects = this.raycaster.intersectObjects(
      Array.from(this.interactiveObjects.keys()),
      true
    );

    let hoveredPerson: Person | null = null;

    if (intersects.length > 0) {
      const intersected = intersects[0]!.object;

      // Find the interactive parent
      let current: Object3D | null = intersected;
      while (current) {
        const person = this.interactiveObjects.get(current);
        if (person) {
          hoveredPerson = person;
          break;
        }
        current = current.parent;
      }
    }

    if (hoveredPerson !== this.hoveredPerson) {
      this.hoveredPerson = hoveredPerson;
      if (this.onHoverCallback) {
        this.onHoverCallback(hoveredPerson, { x: event.clientX, y: event.clientY });
      }
    }
  }

  /**
   * Handle click for selection.
   */
  private onClick(_event: MouseEvent): void {
    // Could be extended for click-to-focus functionality
  }

  /**
   * Register an object as interactive (hoverable).
   */
  registerInteractive(object: Object3D, person: Person): void {
    this.interactiveObjects.set(object, person);
  }

  /**
   * Set hover callback.
   */
  setHoverCallback(callback: HoverCallback): void {
    this.onHoverCallback = callback;
  }

  /**
   * Add object to scene.
   */
  add(object: Object3D): void {
    this.scene.add(object);
  }

  /**
   * Remove object from scene.
   */
  remove(object: Object3D): void {
    this.scene.remove(object);
    this.interactiveObjects.delete(object);
  }

  /**
   * Clear all objects from scene.
   */
  clear(): void {
    while (this.scene.children.length > 0) {
      const child = this.scene.children[0];
      if (child) {
        this.scene.remove(child);
      }
    }
    this.interactiveObjects.clear();
  }

  /**
   * Get the scene.
   */
  getScene(): Scene {
    return this.scene;
  }

  /**
   * Get the camera.
   */
  getCamera(): PerspectiveCamera {
    return this.camera;
  }

  /**
   * Get elapsed time.
   */
  getElapsedTime(): number {
    return this.clock.getElapsedTime();
  }

  /**
   * Get delta time.
   */
  getDeltaTime(): number {
    return this.clock.getDelta();
  }

  /**
   * Set bloom parameters.
   */
  setBloom(strength: number, radius: number, threshold: number): void {
    if (this.bloomPass) {
      this.bloomPass.strength = strength;
      this.bloomPass.radius = radius;
      this.bloomPass.threshold = threshold;
    }
  }

  /**
   * Start render loop.
   */
  start(onUpdate?: (time: number, delta: number) => void): void {
    const animate = () => {
      this.animationId = requestAnimationFrame(animate);

      const time = this.clock.getElapsedTime();
      const delta = this.clock.getDelta();

      // Update controls
      this.controls.update();

      // Call update callback
      if (onUpdate) {
        onUpdate(time, delta);
      }

      // Render
      if (this.composer && this.config.postProcessing) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }
    };

    animate();
  }

  /**
   * Stop render loop.
   */
  stop(): void {
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  /**
   * Dispose of all resources.
   */
  dispose(): void {
    this.stop();
    window.removeEventListener('resize', this.onResize.bind(this));
    this.controls.dispose();
    this.renderer.dispose();
    if (this.composer) {
      this.composer.dispose();
    }
    this.container.removeChild(this.renderer.domElement);
  }

  /**
   * Take a screenshot.
   */
  screenshot(): string {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  /**
   * Enable/disable debug mode.
   */
  setDebug(enabled: boolean): void {
    this.config.debug = enabled;
    // Could add wireframe helpers, axes, etc.
  }
}
