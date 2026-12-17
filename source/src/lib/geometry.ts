export type Pt = readonly [number, number];

const round = (value: number) => Math.round(value * 100) / 100;

export function pointAttr([x, y]: Pt) {
  return `${round(x)} ${round(y)}`;
}

/**
 * Catmull-Rom spline expressed as cubic Béziers. Used for every flowing
 * contour in the Wukang scene so the curves stay hand-drawn smooth.
 */
export function curveCommands(points: readonly Pt[], tension = 1): string {
  if (points.length < 2) return "";
  let commands = "";
  for (let index = 0; index < points.length - 1; index++) {
    const p0 = points[index - 1] ?? points[index]!;
    const p1 = points[index]!;
    const p2 = points[index + 1]!;
    const p3 = points[index + 2] ?? p2;
    const c1x = p1[0] + ((p2[0] - p0[0]) * tension) / 6;
    const c1y = p1[1] + ((p2[1] - p0[1]) * tension) / 6;
    const c2x = p2[0] - ((p3[0] - p1[0]) * tension) / 6;
    const c2y = p2[1] - ((p3[1] - p1[1]) * tension) / 6;
    commands += ` C${round(c1x)} ${round(c1y)} ${round(c2x)} ${round(c2y)} ${round(p2[0])} ${round(p2[1])}`;
  }
  return commands;
}

export function smoothLine(points: readonly Pt[], tension = 1): string {
  if (points.length === 0) return "";
  return `M${pointAttr(points[0]!)}${curveCommands(points, tension)}`;
}

/** Smooth top curve, straight closing edges, smooth bottom curve reversed. */
export function bandPath(
  top: readonly Pt[],
  bottom: readonly Pt[],
  tension = 1,
): string {
  if (top.length === 0 || bottom.length === 0) return "";
  const reversedBottom = [...bottom].reverse();
  const bottomEnd = bottom[bottom.length - 1]!;
  return `M${pointAttr(top[0]!)}${curveCommands(top, tension)} L${pointAttr(bottomEnd)}${curveCommands(reversedBottom, tension)} Z`;
}

/** Close a ridge curve down to the bottom edge of the canvas. */
export function ridgeToBottom(
  ridge: readonly Pt[],
  bottomY: number,
  tension = 1,
): string {
  if (ridge.length === 0) return "";
  const first = ridge[0]!;
  const last = ridge[ridge.length - 1]!;
  return `M${pointAttr(first)}${curveCommands(ridge, tension)} L${round(last[0])} ${round(bottomY)} L${round(first[0])} ${round(bottomY)} Z`;
}

export function offsetPts(points: readonly Pt[], dx = 0, dy = 0): Pt[] {
  return points.map(([x, y]) => [x + dx, y + dy] as const);
}

export function mixCurves(
  top: readonly Pt[],
  bottom: readonly Pt[],
  t: number,
): Pt[] {
  const length = Math.min(top.length, bottom.length);
  const mixed: Pt[] = [];
  for (let index = 0; index < length; index++) {
    const a = top[index]!;
    const b = bottom[index]!;
    mixed.push([a[0], a[1] + (b[1] - a[1]) * t] as const);
  }
  return mixed;
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}
