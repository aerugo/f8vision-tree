import { Vector3 } from 'three';

/**
 * Catmull-Rom spline utilities for smooth organic curves.
 */

/**
 * Evaluate a Catmull-Rom spline at parameter t.
 * Requires 4 control points: p0, p1, p2, p3
 * The curve passes through p1 at t=0 and p2 at t=1
 */
export function catmullRom(
  p0: Vector3,
  p1: Vector3,
  p2: Vector3,
  p3: Vector3,
  t: number,
  tension = 0.5
): Vector3 {
  const t2 = t * t;
  const t3 = t2 * t;

  const s = (1 - tension) / 2;

  const b0 = s * (-t3 + 2 * t2 - t);
  const b1 = s * (3 * t3 - 5 * t2) + 1 + s * t2;
  const b2 = s * (-3 * t3 + 4 * t2 + t);
  const b3 = s * (t3 - t2);

  return new Vector3(
    b0 * p0.x + b1 * p1.x + b2 * p2.x + b3 * p3.x,
    b0 * p0.y + b1 * p1.y + b2 * p2.y + b3 * p3.y,
    b0 * p0.z + b1 * p1.z + b2 * p2.z + b3 * p3.z
  );
}

/**
 * Get tangent of Catmull-Rom spline at parameter t.
 */
export function catmullRomTangent(
  p0: Vector3,
  p1: Vector3,
  p2: Vector3,
  p3: Vector3,
  t: number,
  tension = 0.5
): Vector3 {
  const t2 = t * t;

  const s = (1 - tension) / 2;

  const b0 = s * (-3 * t2 + 4 * t - 1);
  const b1 = s * (9 * t2 - 10 * t);
  const b2 = s * (-9 * t2 + 8 * t + 1);
  const b3 = s * (3 * t2 - 2 * t);

  return new Vector3(
    b0 * p0.x + b1 * p1.x + b2 * p2.x + b3 * p3.x,
    b0 * p0.y + b1 * p1.y + b2 * p2.y + b3 * p3.y,
    b0 * p0.z + b1 * p1.z + b2 * p2.z + b3 * p3.z
  ).normalize();
}

/**
 * Generate points along a spline path given an array of control points.
 * Returns numPoints evenly distributed along the curve.
 */
export function generateSplinePath(
  controlPoints: Vector3[],
  numPoints: number,
  tension = 0.5
): Vector3[] {
  if (controlPoints.length < 2) {
    return controlPoints.map(p => p.clone());
  }

  if (controlPoints.length === 2) {
    // Linear interpolation for 2 points
    const points: Vector3[] = [];
    for (let i = 0; i < numPoints; i++) {
      const t = i / (numPoints - 1);
      points.push(new Vector3().lerpVectors(controlPoints[0]!, controlPoints[1]!, t));
    }
    return points;
  }

  const points: Vector3[] = [];
  const numSegments = controlPoints.length - 1;
  const pointsPerSegment = Math.ceil(numPoints / numSegments);

  for (let seg = 0; seg < numSegments; seg++) {
    // Get 4 control points for this segment
    const p0 = controlPoints[Math.max(0, seg - 1)]!;
    const p1 = controlPoints[seg]!;
    const p2 = controlPoints[Math.min(controlPoints.length - 1, seg + 1)]!;
    const p3 = controlPoints[Math.min(controlPoints.length - 1, seg + 2)]!;

    const segmentPoints = seg === numSegments - 1 ? numPoints - points.length : pointsPerSegment;

    for (let i = 0; i < segmentPoints; i++) {
      const t = i / (segmentPoints - 1 || 1);
      points.push(catmullRom(p0, p1, p2, p3, t, tension));
    }
  }

  return points;
}

/**
 * Generate tangents along a spline path.
 */
export function generateSplineTangents(
  controlPoints: Vector3[],
  numPoints: number,
  tension = 0.5
): Vector3[] {
  if (controlPoints.length < 2) {
    return [new Vector3(0, 1, 0)];
  }

  if (controlPoints.length === 2) {
    const direction = new Vector3()
      .subVectors(controlPoints[1]!, controlPoints[0]!)
      .normalize();
    return Array(numPoints).fill(null).map(() => direction.clone());
  }

  const tangents: Vector3[] = [];
  const numSegments = controlPoints.length - 1;
  const pointsPerSegment = Math.ceil(numPoints / numSegments);

  for (let seg = 0; seg < numSegments; seg++) {
    const p0 = controlPoints[Math.max(0, seg - 1)]!;
    const p1 = controlPoints[seg]!;
    const p2 = controlPoints[Math.min(controlPoints.length - 1, seg + 1)]!;
    const p3 = controlPoints[Math.min(controlPoints.length - 1, seg + 2)]!;

    const segmentPoints = seg === numSegments - 1 ? numPoints - tangents.length : pointsPerSegment;

    for (let i = 0; i < segmentPoints; i++) {
      const t = i / (segmentPoints - 1 || 1);
      tangents.push(catmullRomTangent(p0, p1, p2, p3, t, tension));
    }
  }

  return tangents;
}

/**
 * Cubic Bezier curve evaluation.
 */
export function cubicBezier(
  p0: Vector3,
  p1: Vector3,
  p2: Vector3,
  p3: Vector3,
  t: number
): Vector3 {
  const t2 = t * t;
  const t3 = t2 * t;
  const mt = 1 - t;
  const mt2 = mt * mt;
  const mt3 = mt2 * mt;

  return new Vector3(
    mt3 * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t3 * p3.x,
    mt3 * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t3 * p3.y,
    mt3 * p0.z + 3 * mt2 * t * p1.z + 3 * mt * t2 * p2.z + t3 * p3.z
  );
}
