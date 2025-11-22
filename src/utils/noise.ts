/**
 * Simplified Perlin noise implementation for organic variations.
 */

// Permutation table
const PERM = new Uint8Array(512);
const GRAD3 = [
  [1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0],
  [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1],
  [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1],
];

// Initialize with seed
export function initNoise(seed: number): void {
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) {
    p[i] = i;
  }

  // Fisher-Yates shuffle with seed
  let s = seed;
  for (let i = 255; i > 0; i--) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const j = s % (i + 1);
    [p[i], p[j]!] = [p[j]!, p[i]!];
  }

  for (let i = 0; i < 512; i++) {
    PERM[i] = p[i & 255]!;
  }
}

// Initialize with default seed
initNoise(12345);

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function dot3(g: number[], x: number, y: number, z: number): number {
  return g[0]! * x + g[1]! * y + g[2]! * z;
}

/**
 * 3D Perlin noise.
 */
export function noise3D(x: number, y: number, z: number): number {
  const X = Math.floor(x) & 255;
  const Y = Math.floor(y) & 255;
  const Z = Math.floor(z) & 255;

  x -= Math.floor(x);
  y -= Math.floor(y);
  z -= Math.floor(z);

  const u = fade(x);
  const v = fade(y);
  const w = fade(z);

  const A = PERM[X]! + Y;
  const AA = PERM[A]! + Z;
  const AB = PERM[A + 1]! + Z;
  const B = PERM[X + 1]! + Y;
  const BA = PERM[B]! + Z;
  const BB = PERM[B + 1]! + Z;

  const lerp = (a: number, b: number, t: number) => a + t * (b - a);

  return lerp(
    lerp(
      lerp(
        dot3(GRAD3[PERM[AA]! % 12]!, x, y, z),
        dot3(GRAD3[PERM[BA]! % 12]!, x - 1, y, z),
        u
      ),
      lerp(
        dot3(GRAD3[PERM[AB]! % 12]!, x, y - 1, z),
        dot3(GRAD3[PERM[BB]! % 12]!, x - 1, y - 1, z),
        u
      ),
      v
    ),
    lerp(
      lerp(
        dot3(GRAD3[PERM[AA + 1]! % 12]!, x, y, z - 1),
        dot3(GRAD3[PERM[BA + 1]! % 12]!, x - 1, y, z - 1),
        u
      ),
      lerp(
        dot3(GRAD3[PERM[AB + 1]! % 12]!, x, y - 1, z - 1),
        dot3(GRAD3[PERM[BB + 1]! % 12]!, x - 1, y - 1, z - 1),
        u
      ),
      v
    ),
    w
  );
}

/**
 * Fractal Brownian Motion (fBm) noise.
 */
export function fbm(
  x: number,
  y: number,
  z: number,
  octaves = 4,
  lacunarity = 2.0,
  persistence = 0.5
): number {
  let total = 0;
  let amplitude = 1;
  let frequency = 1;
  let maxValue = 0;

  for (let i = 0; i < octaves; i++) {
    total += noise3D(x * frequency, y * frequency, z * frequency) * amplitude;
    maxValue += amplitude;
    amplitude *= persistence;
    frequency *= lacunarity;
  }

  return total / maxValue;
}

/**
 * Turbulence noise (absolute value fBm).
 */
export function turbulence(
  x: number,
  y: number,
  z: number,
  octaves = 4
): number {
  let total = 0;
  let amplitude = 1;
  let frequency = 1;
  let maxValue = 0;

  for (let i = 0; i < octaves; i++) {
    total += Math.abs(noise3D(x * frequency, y * frequency, z * frequency)) * amplitude;
    maxValue += amplitude;
    amplitude *= 0.5;
    frequency *= 2;
  }

  return total / maxValue;
}
