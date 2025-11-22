# F8Vision Tree - 3D Family Tree Visualization Engine

## Project Overview

A WebGL-based 3D visualization engine that renders family trees as organic, bioluminescent trees with ethereal aesthetics. The tree grows from a sapling, with each person represented as a branch node. Visual prominence (glow, size, particle effects) scales with biography length.

## Technical Architecture

### Tech Stack
- **Language**: TypeScript (strict mode)
- **3D Engine**: Three.js (WebGL abstraction)
- **Build Tool**: Vite (fast HMR, ES modules)
- **Testing**: Vitest (unit tests) + Playwright (visual regression)
- **YAML Parsing**: js-yaml
- **Animation**: Custom tween system + Three.js AnimationMixer

### Project Structure
```
f8vision-tree/
├── src/
│   ├── core/
│   │   ├── Engine.ts           # Main WebGL engine setup
│   │   ├── Scene.ts            # Scene management
│   │   └── Camera.ts           # Camera controls
│   ├── tree/
│   │   ├── TreeGenerator.ts    # L-system based tree generation
│   │   ├── BranchGeometry.ts   # Organic mesh generation
│   │   ├── TreeNode.ts         # Node data structure
│   │   └── GrowthAnimator.ts   # Growth animation system
│   ├── family/
│   │   ├── FamilyParser.ts     # YAML to tree structure
│   │   ├── Person.ts           # Person data model
│   │   └── FamilyTree.ts       # Family tree data structure
│   ├── effects/
│   │   ├── BioluminescenceShader.ts  # Custom glow shaders
│   │   ├── ParticleSystem.ts   # Fireflies/orbs
│   │   └── PostProcessing.ts   # Bloom, atmosphere
│   ├── interaction/
│   │   ├── Raycaster.ts        # Hover detection
│   │   ├── InfoPanel.ts        # Person info display
│   │   └── Controls.ts         # Camera/navigation
│   ├── utils/
│   │   ├── math.ts             # Vector/curve utilities
│   │   ├── noise.ts            # Perlin/Simplex noise
│   │   └── splines.ts          # Catmull-Rom splines
│   ├── types/
│   │   └── index.ts            # Type definitions
│   └── main.ts                 # Entry point
├── tests/
│   ├── unit/                   # Unit tests
│   ├── visual/                 # Visual regression tests
│   └── fixtures/               # Test data (YAML families)
├── public/
│   └── index.html
├── shaders/
│   ├── branch.vert
│   ├── branch.frag
│   ├── glow.vert
│   ├── glow.frag
│   └── particles.vert/frag
└── package.json
```

## Algorithm Design

### 1. Tree Growth Algorithm (L-System Variant)

The tree uses a modified L-system with parameters derived from family structure:

```
Axiom: F (single trunk from root person)
Rules:
  F → F[+F][-F]  (branching rule)

Parameters:
  - branch_angle: 25-45° (randomized per branch)
  - branch_length: decreases with depth
  - branch_thickness: decreases with depth
  - twist_factor: organic rotation per segment
```

**Mapping Family to Tree:**
- Root person = trunk base
- Children = branches (binary split for 2 children, ternary for 3, etc.)
- Biography length → branch glow intensity, thickness multiplier
- Generation depth → height in tree

### 2. Organic Mesh Generation

Each branch segment uses:
1. **Catmull-Rom splines** for smooth curves
2. **Cylindrical mesh** with varying radius (thicker at base)
3. **Lathe geometry** for smooth transitions at joints
4. **Normal blending** at branch unions for organic look

```typescript
interface BranchSegment {
  startPoint: Vector3;
  endPoint: Vector3;
  startRadius: number;
  endRadius: number;
  controlPoints: Vector3[];  // For spline
  twist: number;
}
```

### 3. Visual Effects Pipeline

**Bioluminescence Shader:**
- Inner glow based on biography length (0-1 normalized)
- Fresnel rim lighting for ethereal edge glow
- Subsurface scattering approximation
- Color gradient: warm core (orange/pink) → cool edges (blue/purple)

**Particle System (Fireflies):**
- Spawn around branches based on biography prominence
- Gentle floating motion (Perlin noise paths)
- Pulse glow with randomized phase
- Attracted to high-biography nodes

**Post-Processing:**
- Bloom pass (HDR threshold)
- Depth fog for atmosphere
- Chromatic aberration (subtle)
- Vignette

### 4. Growth Animation

Tree grows in phases:
1. **Trunk emergence** (0-20% time)
2. **Primary branches** (20-50% time)
3. **Secondary branches** (50-80% time)
4. **Leaves/details** (80-100% time)

Each branch grows using:
- Length interpolation (0 → full)
- Radius interpolation (thin → full)
- Opacity fade-in
- Particle spawn triggers

## YAML Family Format

```yaml
family:
  name: "The Smith Family"
  root:
    name: "John Smith"
    born: 1920
    died: 1995
    biography: |
      John was a pioneering botanist who discovered three new species
      of orchids in the Amazon rainforest. His work on plant genetics
      laid the foundation for modern agricultural practices.
    children:
      - name: "Mary Smith"
        born: 1945
        biography: "A dedicated teacher..."
        children:
          - name: "Emma Johnson"
            born: 1970
            biography: "Software engineer..."
      - name: "Robert Smith"
        born: 1948
        biography: "Architect who designed..."
```

## TDD Strategy

### Phase 1: Core Data Structures (Unit Tests)
1. `FamilyParser.test.ts` - YAML parsing, validation
2. `TreeNode.test.ts` - Tree data structure operations
3. `Person.test.ts` - Person model, biography metrics

### Phase 2: Algorithms (Unit Tests)
1. `TreeGenerator.test.ts` - L-system expansion, branch placement
2. `BranchGeometry.test.ts` - Mesh generation, vertex counts
3. `splines.test.ts` - Catmull-Rom correctness

### Phase 3: Visual Regression (Playwright)
1. Capture reference screenshots at key states
2. Compare rendered output against baselines
3. Test hover states, camera positions

### Visual Evaluation Strategy

Since I (the AI) need to evaluate visual output:

1. **Automated Screenshots**: Playwright captures PNGs at defined checkpoints
2. **HTML Report**: Generate visual diff reports I can view
3. **Debug Mode**: Render with wireframe overlays, axis helpers
4. **Metrics Extraction**: Log geometry stats (vertex counts, draw calls)
5. **Live Server**: `npm run dev` serves at localhost for manual inspection

**Visual Test Checkpoints:**
- Empty scene (black background)
- Single trunk rendering
- Binary branch split
- Full family tree (10+ nodes)
- Glow effect intensity levels
- Particle system density
- Growth animation keyframes

## Implementation Phases

### Phase 1: Foundation (Tests First)
- [ ] Project setup (Vite, TypeScript, Three.js)
- [ ] YAML parser with validation
- [ ] Family tree data structure
- [ ] Basic scene setup

### Phase 2: Tree Geometry
- [ ] L-system tree generator
- [ ] Organic branch mesh generation
- [ ] Branch joint blending
- [ ] Basic material (no shaders yet)

### Phase 3: Visual Effects
- [ ] Custom bioluminescence shader
- [ ] Biography-based glow intensity
- [ ] Particle system (fireflies)
- [ ] Post-processing pipeline

### Phase 4: Interaction
- [ ] Raycasting for hover detection
- [ ] Info panel UI
- [ ] Camera orbit controls
- [ ] Zoom to node

### Phase 5: Animation
- [ ] Growth animation system
- [ ] Sapling → full tree transition
- [ ] Particle spawn during growth
- [ ] Easing functions

### Phase 6: Polish
- [ ] Performance optimization
- [ ] Visual regression test suite
- [ ] Documentation
- [ ] Demo family data

## Success Criteria

1. **Functional**: Loads YAML, renders correct family structure
2. **Visual**: Ethereal, bioluminescent aesthetic matching reference images
3. **Interactive**: Hover shows person info, camera controls work
4. **Animated**: Smooth growth from sapling to full tree
5. **Tested**: >80% code coverage, visual regression suite passing
6. **Performant**: 60fps with 50+ nodes on mid-range hardware
