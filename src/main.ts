import { FamilyTreeVisualizer } from './FamilyTreeVisualizer';

// Demo family data embedded for easy testing
const DEMO_FAMILY_YAML = `
family:
  name: "The Evergreen Family"
  root:
    name: "Olivia Evergreen"
    born: 1920
    died: 2005
    biography: |
      Olivia was a renowned botanist who spent her life studying the ancient
      forests of the Pacific Northwest. Her groundbreaking research on
      mycorrhizal networks—the underground fungal connections between trees—
      revolutionized our understanding of forest ecosystems. She discovered
      that mother trees nurture their offspring through these networks,
      sharing nutrients and chemical signals. Her work inspired generations
      of ecologists and earned her the nickname "Mother of the Forest."
    children:
      - name: "Marcus Evergreen"
        born: 1945
        biography: |
          Marcus followed in his mother's footsteps, becoming a conservation
          biologist. He established three wildlife sanctuaries and authored
          the influential book "Roots of Tomorrow."
        children:
          - name: "Luna Evergreen"
            born: 1975
            biography: "Environmental lawyer fighting for forest protection."
          - name: "Felix Evergreen"
            born: 1978
            biography: |
              Felix is a documentary filmmaker whose work has brought attention
              to deforestation issues worldwide. His film "The Last Giants" won
              multiple awards and sparked international conservation efforts.
      - name: "Elena Evergreen-Chen"
        born: 1948
        died: 2020
        biography: |
          Elena combined her love of nature with art, becoming a celebrated
          botanical illustrator. Her detailed drawings of rare plant species
          are preserved in museums worldwide.
        children:
          - name: "Jasper Chen"
            born: 1980
            biography: "Architect specializing in sustainable building design."
          - name: "Willow Chen"
            born: 1983
            biography: |
              Willow is a plant geneticist working on drought-resistant crops
              to combat climate change. Her research has helped farmers in
              arid regions increase their yields while using less water.
            children:
              - name: "Sage Chen"
                born: 2010
                biography: "Young naturalist with a passion for butterflies."
`;

/**
 * Initialize and start the family tree visualization.
 */
async function main() {
  console.log('F8Vision Tree - Family Tree Visualizer');
  console.log('======================================');

  try {
    // Create visualizer
    const visualizer = new FamilyTreeVisualizer({
      growthDuration: 6.0,
      autoPlay: true,
      seed: 42,
      engine: {
        postProcessing: true,
      },
    });

    // Check for custom YAML from URL parameter
    const urlParams = new URLSearchParams(window.location.search);
    const yamlUrl = urlParams.get('yaml');

    if (yamlUrl) {
      console.log(`Loading custom family from: ${yamlUrl}`);
      await visualizer.loadFromURL(yamlUrl);
    } else {
      console.log('Loading demo family...');
      visualizer.loadFromYAML(DEMO_FAMILY_YAML);
    }

    // Start visualization
    visualizer.start();

    // Expose visualizer globally for debugging
    (window as unknown as { visualizer: FamilyTreeVisualizer }).visualizer = visualizer;

    console.log('Visualization started!');
    console.log('Tip: Access window.visualizer for debugging');

    // Add keyboard controls
    document.addEventListener('keydown', (e) => {
      switch (e.key) {
        case 'r':
        case 'R':
          console.log('Replaying growth animation...');
          visualizer.replayGrowth();
          break;
        case 's':
        case 'S':
          console.log('Skipping to end...');
          visualizer.skipGrowth();
          break;
        case ' ':
          e.preventDefault();
          visualizer.playGrowth();
          break;
      }
    });

    console.log('Controls:');
    console.log('  R - Replay growth animation');
    console.log('  S - Skip to end');
    console.log('  Space - Play growth');
    console.log('  Mouse - Orbit camera');
    console.log('  Scroll - Zoom');
    console.log('  Hover - View person info');

  } catch (error) {
    console.error('Failed to initialize visualizer:', error);
    const loading = document.getElementById('loading');
    if (loading) {
      loading.textContent = `Error: ${error instanceof Error ? error.message : 'Unknown error'}`;
      loading.style.color = '#ff6b6b';
    }
  }
}

// Start when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', main);
} else {
  main();
}
