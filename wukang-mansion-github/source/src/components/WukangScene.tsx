import * as React from "react";
import {
  bandPath,
  clamp,
  mixCurves,
  offsetPts,
  ridgeToBottom,
  smoothLine,
  type Pt,
} from "@/lib/geometry";

/** Horizon line as a fraction of viewport height. Shared with the ripples. */
export const WATERLINE_RATIO = 0.675;

type Stop = readonly [offset: number, color: string, opacity?: number];
type Vars = React.CSSProperties & { "--delay"?: string; "--dur"?: string };

const timing = (delay: number, duration: number): Vars => ({
  "--delay": `${delay}s`,
  "--dur": `${duration}s`,
});

/* ──────────────────────────────────────────────────────────────────────────
 *  The house, measured once in its own square field (1254 × 1254).
 *  Every bold line is a boundary between two hand-tuned gradient shells.
 * ────────────────────────────────────────────────────────────────────────── */

const X = [
  608, 612, 620, 640, 660, 680, 700, 725, 745, 760, 780, 800, 820, 840, 860,
  880, 900, 920, 950, 980, 1010, 1050, 1090, 1130, 1170, 1210, 1254, 1295,
] as const;

const curve = (ys: readonly number[]): Pt[] =>
  X.map((x, index) => [x, ys[index]!] as const);

const ROOF = curve([
  396, 381, 363, 335, 318, 306, 300, 297, 298, 302, 308, 318, 332, 351, 376,
  403, 428, 449, 468, 486, 503, 527, 550, 574, 593, 610, 632, 648,
]);
/** The inner rim, which drifts into the roof at the far end of the prow. */
const L1 = curve([
  408, 396, 382, 357, 341, 332, 328, 325, 326, 329, 335, 343, 355, 369, 389,
  410, 428, 449, 468, 486, 503, 527, 550, 574, 593, 610, 632, 648,
]);
const L2 = curve([
  470, 460, 448, 421, 407, 399, 394, 391, 391, 394, 399, 406, 416, 427, 439,
  452, 463, 474, 488, 503, 518, 536, 556, 578, 601, 623, 646, 662,
]);
const L3 = curve([
  492, 483, 481, 466, 452, 441, 431, 426, 425, 427, 432, 439, 448, 457, 467,
  478, 487, 497, 512, 527, 540, 558, 576, 597, 617, 637, 656, 671,
]);
const L4 = curve([
  575, 570, 567, 551, 538, 526, 519, 513, 513, 515, 519, 524, 530, 537, 545,
  553, 561, 569, 581, 593, 604, 620, 635, 649, 662, 675, 691, 703,
]);
const L5 = curve([
  608, 604, 601, 584, 570, 559, 553, 548, 548, 550, 553, 556, 562, 568, 575,
  582, 589, 596, 606, 616, 627, 641, 654, 667, 677, 689, 702, 714,
]);
const L6 = curve([
  698, 695, 691, 675, 662, 652, 646, 642, 642, 643, 645, 649, 653, 658, 662,
  667, 672, 677, 684, 691, 699, 708, 717, 727, 736, 744, 755, 765,
]);
const L7 = curve([
  731, 728, 725, 709, 697, 686, 680, 677, 676, 676, 678, 680, 683, 687, 691,
  695, 699, 703, 709, 715, 722, 730, 737, 746, 753, 760, 769, 778,
]);

const FOUNDATION: Pt[] = X.map((x) => [x, 852] as const);
const BOUNDARIES: Pt[][] = [ROOF, L1, L2, L3, L4, L5, L6, L7];

const BAND_STOPS: readonly (readonly Stop[])[] = [
  [
    [0, "#f2b78b"],
    [0.3, "#f5c6a1"],
    [0.62, "#f8d7bc"],
    [0.9, "#fbe9d8", 0.35],
    [1, "#fbe9d8", 0],
  ],
  [
    [0, "#eea978"],
    [0.22, "#f2b58a"],
    [0.52, "#f6c9a8"],
    [0.82, "#f8d8bf"],
    [0.95, "#fbe9d8", 0.25],
    [1, "#fbe9d8", 0],
  ],
  [
    [0, "#f1b286"],
    [0.25, "#f5c29d"],
    [0.6, "#f8d2b6"],
    [0.9, "#fbe8d6", 0.35],
    [1, "#fbe8d6", 0],
  ],
  [
    [0, "#ec9c67"],
    [0.16, "#f0aa78"],
    [0.42, "#f4bd96"],
    [0.7, "#f7d1b3"],
    [0.92, "#fbe8d6", 0.3],
    [1, "#fbe8d6", 0],
  ],
  [
    [0, "#f1b081"],
    [0.22, "#f4bc96"],
    [0.58, "#f7d0b2"],
    [0.9, "#fbe8d6", 0.35],
    [1, "#fbe8d6", 0],
  ],
  [
    [0, "#ec9962"],
    [0.15, "#f0a775"],
    [0.4, "#f3b88f"],
    [0.68, "#f7cfb0"],
    [0.92, "#fbe8d6", 0.3],
    [1, "#fbe8d6", 0],
  ],
  [
    [0, "#f1af80"],
    [0.22, "#f4bc95"],
    [0.6, "#f7d1b4"],
    [0.9, "#fbe8d6", 0.35],
    [1, "#fbe8d6", 0],
  ],
  [
    [0, "#ed9f69"],
    [0.14, "#f1ad7f"],
    [0.38, "#f4bb94"],
    [0.65, "#f7d0b3"],
    [0.88, "#fae5d3", 0.35],
    [1, "#fae5d3", 0],
  ],
];

const BANDS = BOUNDARIES.map((top, index) => {
  const bottom =
    index === BOUNDARIES.length - 1 ? FOUNDATION : BOUNDARIES[index + 1]!;
  return {
    id: index,
    gradient: `wk-band-${index}`,
    top,
    bottom,
    d: bandPath(top, bottom, 0.9),
  };
});

const RIDGE_LINES = BOUNDARIES.map((points, index) => {
  const trimmed = index === 1 ? points.slice(0, 17) : points;
  return {
    id: index,
    d: smoothLine(trimmed, 0.9),
    shadow: smoothLine(offsetPts(trimmed, 0, index === 0 ? 3.2 : 2.3), 0.9),
    delay: 0.55 + index * 0.17,
    duration: index === 1 ? 1.05 : 1.45,
  };
});

const HATCH_SPEC: readonly { band: number; t: number }[] = [
  { band: 1, t: 0.34 },
  { band: 1, t: 0.67 },
  { band: 2, t: 0.5 },
  { band: 3, t: 0.3 },
  { band: 3, t: 0.62 },
  { band: 4, t: 0.5 },
  { band: 5, t: 0.32 },
  { band: 5, t: 0.64 },
  { band: 6, t: 0.5 },
];

const HATCHES = HATCH_SPEC.map((spec, index) => {
  const band = BANDS[spec.band]!;
  return {
    id: index,
    d: smoothLine(mixCurves(band.top, band.bottom, spec.t), 0.9),
    delay: 1.05 + index * 0.055,
  };
});

/* The far wing, tucked behind the prow. */

const WX = [443, 446, 460, 480, 500, 520, 540, 560, 580, 608] as const;

const wingCurve = (ys: readonly number[]): Pt[] =>
  WX.map((x, index) => [x, ys[index]!] as const);

const W0 = wingCurve([650, 637, 621, 601, 584, 575, 568, 562, 556, 548]);
const W1 = wingCurve([660, 648, 632, 612, 590, 581, 575, 568, 562, 554]);
const W2 = wingCurve([670, 659, 646, 625, 602, 593, 587, 581, 577, 572]);
const W3 = wingCurve([708, 693, 678, 662, 652, 644, 638, 634, 629, 622]);
const W4 = wingCurve([728, 714, 700, 685, 676, 670, 664, 660, 656, 650]);
const W_FOUNDATION: Pt[] = WX.map((x) => [x, 852] as const);

const WING_BAND_STOPS: readonly (readonly Stop[])[] = [
  [
    [0, "#f8d9bf", 0.35],
    [0.28, "#f6caa8", 0.65],
    [0.65, "#f3bb93", 0.9],
    [1, "#f2b487", 1],
  ],
  [
    [0, "#f8d9bf", 0.35],
    [0.3, "#f5c7a4", 0.7],
    [0.7, "#f2b78b", 0.92],
    [1, "#f0ae7d", 1],
  ],
  [
    [0, "#f9dcc4", 0.45],
    [0.3, "#f6cea9", 0.8],
    [0.7, "#f3bb91", 0.95],
    [1, "#f0aa78", 1],
  ],
  [
    [0, "#f8d9bf", 0.35],
    [0.35, "#f4c39d", 0.7],
    [0.75, "#f2b588", 0.92],
    [1, "#f0ab79", 1],
  ],
];

const WING_BANDS = [
  { top: W0, bottom: W1, gradient: "wk-wing-0", stops: WING_BAND_STOPS[0]! },
  { top: W1, bottom: W2, gradient: "wk-wing-1", stops: WING_BAND_STOPS[1]! },
  { top: W2, bottom: W3, gradient: "wk-wing-2", stops: WING_BAND_STOPS[2]! },
  { top: W3, bottom: W4, gradient: "wk-wing-3", stops: WING_BAND_STOPS[3]! },
].map((band, index) => ({
  ...band,
  id: index,
  d: bandPath(band.top, band.bottom, 0.9),
}));

const WING_BASE = bandPath(W4, W_FOUNDATION, 0.9);
const WING_LINES = [W0, W1, W2, W3, W4].map((points, index) => ({
  id: index,
  d: smoothLine(points, 0.9),
  shadow: smoothLine(offsetPts(points, 0, index === 0 ? 2.6 : 2), 0.9),
  delay: 0.95 + index * 0.16,
}));
const WING_HATCHES = [
  smoothLine(mixCurves(W2, W3, 0.38), 0.9),
  smoothLine(mixCurves(W2, W3, 0.7), 0.9),
].map((d, index) => ({ id: index, d, delay: 1.15 + index * 0.08 }));

/* The three quietly waiting arches at street level. */

const ARCHES = [
  { left: 760, right: 818, top: 718, spring: 752 },
  { left: 882, right: 940, top: 736, spring: 768 },
  { left: 991, right: 1037, top: 751, spring: 782 },
].map((arch, index, all) => {
  const half = (arch.right - arch.left) / 2;
  const rise = arch.spring - arch.top;
  const d = `M${arch.left} 852 L${arch.left} ${arch.spring} A${half} ${rise} 0 0 1 ${arch.right} ${arch.spring} L${arch.right} 852`;
  return {
    ...arch,
    id: index,
    d,
    fillD: `${d} Z`,
    gradient: `wk-arch-${index}`,
    /** Lower tops get slightly later, paler gradients. */
    sink: index / (all.length - 1 || 1),
  };
});

/* ──────────────────────────────────────────────────────────────────────────
 *  Foreground waves, authored as fractions of the lower stage so the same
 *  drawing breathes on a phone and on a wide screen.
 * ────────────────────────────────────────────────────────────────────────── */

type Frac = readonly [number, number];

const BASE_RIDGE: readonly Frac[] = [
  [-0.02, 0.105],
  [0.04, 0.125],
  [0.08, 0.16],
  [0.12, 0.235],
  [0.18, 0.36],
  [0.24, 0.49],
  [0.3, 0.58],
  [0.36, 0.63],
  [0.42, 0.65],
  [0.48, 0.63],
  [0.54, 0.57],
  [0.6, 0.5],
  [0.67, 0.43],
  [0.74, 0.39],
  [0.82, 0.37],
  [0.9, 0.395],
  [0.97, 0.45],
  [1.02, 0.515],
];

const LEFT_RIDGE: readonly Frac[] = [
  [-0.02, 0.13],
  [0.05, 0.16],
  [0.1, 0.22],
  [0.15, 0.32],
  [0.21, 0.45],
  [0.27, 0.55],
  [0.33, 0.61],
  [0.39, 0.65],
  [0.45, 0.655],
  [0.52, 0.61],
];

const RIGHT_RIDGE: readonly Frac[] = [
  [0.3, 0.73],
  [0.36, 0.69],
  [0.43, 0.63],
  [0.5, 0.55],
  [0.57, 0.47],
  [0.64, 0.41],
  [0.72, 0.38],
  [0.8, 0.365],
  [0.88, 0.38],
  [0.95, 0.43],
  [1.02, 0.5],
];

const FRONT_RIDGE: readonly Frac[] = [
  [-0.02, 0.87],
  [0.08, 0.8],
  [0.2, 0.765],
  [0.33, 0.765],
  [0.46, 0.79],
  [0.58, 0.78],
  [0.7, 0.73],
  [0.82, 0.655],
  [0.93, 0.61],
  [1.02, 0.62],
];

const HILL_FAR: readonly Frac[] = [
  [-0.02, 0.3],
  [0.04, 0.34],
  [0.1, 0.42],
  [0.18, 0.5],
  [0.28, 0.55],
  [0.4, 0.575],
  [0.52, 0.58],
  [0.64, 0.575],
  [0.74, 0.56],
  [0.86, 0.59],
  [1.02, 0.66],
];
const HILL_LEFT: readonly Frac[] = [
  [-0.02, 0.55],
  [0.06, 0.6],
  [0.14, 0.63],
  [0.24, 0.66],
  [0.34, 0.665],
  [0.44, 0.65],
  [0.54, 0.62],
  [0.64, 0.6],
  [0.72, 0.78],
  [0.8, 0.95],
  [0.88, 1.1],
];
const HILL_RIGHT: readonly Frac[] = [
  [0.58, 1.08],
  [0.64, 0.92],
  [0.7, 0.75],
  [0.75, 0.6],
  [0.8, 0.51],
  [0.86, 0.47],
  [0.92, 0.455],
  [0.98, 0.46],
  [1.02, 0.48],
];
const AIR_LINE_A: readonly Frac[] = [
  [-0.02, 0.24],
  [0.18, 0.29],
  [0.36, 0.26],
  [0.52, 0.31],
  [0.7, 0.29],
  [0.86, 0.25],
  [1.02, 0.27],
];
const AIR_LINE_B: readonly Frac[] = [
  [-0.02, 0.29],
  [0.14, 0.33],
  [0.3, 0.31],
  [0.48, 0.35],
  [0.66, 0.335],
  [0.82, 0.3],
  [1.02, 0.32],
];

const SHIMMERS: readonly {
  x1: number;
  x2: number;
  fy: number;
  delay: number;
}[] = [
  { x1: 0.06, x2: 0.23, fy: 0.035, delay: 0 },
  { x1: 0.34, x2: 0.57, fy: 0.05, delay: 1.3 },
  { x1: 0.68, x2: 0.92, fy: 0.065, delay: 2.1 },
  { x1: 0.12, x2: 0.3, fy: 0.085, delay: 0.6 },
  { x1: 0.55, x2: 0.75, fy: 0.11, delay: 2.8 },
  { x1: 0.3, x2: 0.6, fy: 0.15, delay: 1.9 },
  { x1: 0.62, x2: 0.85, fy: 0.19, delay: 0.9 },
  { x1: 0.08, x2: 0.24, fy: 0.24, delay: 3.1 },
  { x1: 0.78, x2: 0.95, fy: 0.27, delay: 1.5 },
];

/* ────────────────────────────────────────────────────────────────────────── */

function Stops({ stops }: { stops: readonly Stop[] }) {
  return (
    <>
      {stops.map(([offset, color, opacity], index) => (
        <stop
          key={`${offset}-${index}`}
          offset={offset}
          stopColor={color}
          stopOpacity={opacity ?? 1}
        />
      ))}
    </>
  );
}

type SceneProps = {
  onWaterlineChange?: (waterY: number) => void;
};

function useViewport() {
  const [size, setSize] = React.useState(() => ({
    w: typeof window === "undefined" ? 1440 : window.innerWidth,
    h: typeof window === "undefined" ? 900 : window.innerHeight,
  }));

  React.useEffect(() => {
    const measure = () =>
      setSize((previous) => {
        const next = { w: window.innerWidth, h: window.innerHeight };
        return previous.w === next.w && previous.h === next.h
          ? previous
          : next;
      });
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("orientationchange", measure);
    window.visualViewport?.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("orientationchange", measure);
      window.visualViewport?.removeEventListener("resize", measure);
    };
  }, []);

  return size;
}

export function WukangScene({ onWaterlineChange }: SceneProps) {
  const { w, h } = useViewport();
  const waterY = Math.round(h * WATERLINE_RATIO);
  const foreH = Math.max(1, h - waterY);
  const compact = w < 640;
  const scale = Math.min((h * 0.5) / 570, (w * (compact ? 0.96 : 0.9)) / 860, 1.25);
  const centreX = w * (compact ? 0.5 : 0.56);
  const buildingTransform = `translate(${centreX} ${waterY}) scale(${scale}) translate(-848 -852)`;
  const reflectTransform = "translate(0 1491) scale(1 -0.75)";

  React.useEffect(() => {
    onWaterlineChange?.(waterY);
  }, [waterY, onWaterlineChange]);

  const F = React.useCallback(
    (fx: number, fy: number): Pt => [fx * w, waterY + fy * foreH],
    [w, waterY, foreH],
  );
  const H = React.useCallback(
    (fx: number, fy: number): Pt => [fx * w, fy * h],
    [w, h],
  );

  const baseRidge = React.useMemo(
    () => BASE_RIDGE.map(([x, y]) => F(x, y)),
    [F],
  );
  const leftRidge = React.useMemo(
    () => LEFT_RIDGE.map(([x, y]) => F(x, y)),
    [F],
  );
  const rightRidge = React.useMemo(
    () => RIGHT_RIDGE.map(([x, y]) => F(x, y)),
    [F],
  );
  const frontRidge = React.useMemo(
    () => FRONT_RIDGE.map(([x, y]) => F(x, y)),
    [F],
  );

  const bottomY = h + 24;
  const baseFill = ridgeToBottom(baseRidge, bottomY, 0.9);
  const leftFill = ridgeToBottom(leftRidge, bottomY, 0.9);
  const rightFill = ridgeToBottom(rightRidge, bottomY, 0.9);
  const frontFill = ridgeToBottom(frontRidge, bottomY, 0.9);

  const leftContours = Array.from({ length: 10 }, (_, index) => {
    const offset = 0.075 + index * 0.042;
    const pts = offsetPts(baseRidge.slice(0, 11), 0, offset * foreH);
    return {
      id: index,
      d: smoothLine(pts, 0.9),
      delay: 2.9 + index * 0.035,
    };
  });
  const rightContours = Array.from({ length: 6 }, (_, index) => {
    const offset = 0.04 + index * 0.047;
    const pts = offsetPts(rightRidge, 0, offset * foreH);
    return {
      id: index,
      d: smoothLine(pts, 0.9),
      delay: 2.96 + index * 0.04,
    };
  });
  const frontContours = [0.065, 0.13].map((offset, index) => ({
    id: index,
    d: smoothLine(offsetPts(frontRidge, 0, offset * foreH), 0.9),
    delay: 3.12 + index * 0.08,
  }));

  const hillFar = ridgeToBottom(
    HILL_FAR.map(([x, y]) => H(x, y)),
    bottomY,
    0.85,
  );
  const hillLeft = ridgeToBottom(
    HILL_LEFT.map(([x, y]) => H(x, y)),
    bottomY,
    0.85,
  );
  const hillRight = ridgeToBottom(
    HILL_RIGHT.map(([x, y]) => H(x, y)),
    bottomY,
    0.85,
  );
  const airA = smoothLine(
    AIR_LINE_A.map(([x, y]) => H(x, y)),
    0.8,
  );
  const airB = smoothLine(
    AIR_LINE_B.map(([x, y]) => H(x, y)),
    0.8,
  );
  const hillRidgeLine = smoothLine(
    HILL_FAR.map(([x, y]) => H(x, y)),
    0.85,
  );

  return (
    <svg
      className="art-root absolute inset-0 h-full w-full"
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      role="img"
      aria-label="线描武康大楼：船形弧线立面层层展开，三座拱门与水中倒影，前景是流动的暖色水波。"
    >
      <defs>
        {/* paper & light */}
        <linearGradient id="wk-paper" x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor="#fdf5ec" />
          <stop offset="0.38" stopColor="#fbefe3" />
          <stop offset="0.72" stopColor="#f9e7d7" />
          <stop offset="1" stopColor="#f6ddcb" />
        </linearGradient>
        <radialGradient id="wk-paper-glow" cx="0.32" cy="0.24" r="0.78">
          <stop offset="0" stopColor="#fffaf4" stopOpacity="0.85" />
          <stop offset="0.55" stopColor="#fff6ed" stopOpacity="0.25" />
          <stop offset="1" stopColor="#fff6ed" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="wk-warm-glow" cx="0.56" cy="0.58" r="0.5">
          <stop offset="0" stopColor="#f3bb90" stopOpacity="0.32" />
          <stop offset="0.55" stopColor="#f3c09a" stopOpacity="0.13" />
          <stop offset="1" stopColor="#f3c09a" stopOpacity="0" />
        </radialGradient>

        {/* distant hills */}
        <linearGradient id="wk-hill-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f7d8c1" stopOpacity="0.5" />
          <stop offset="0.55" stopColor="#f9e6d6" stopOpacity="0.3" />
          <stop offset="1" stopColor="#faeadd" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="wk-hill-left" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4c8a6" stopOpacity="0.42" />
          <stop offset="0.45" stopColor="#f8ddc6" stopOpacity="0.25" />
          <stop offset="1" stopColor="#faeade" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="wk-hill-right" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f5cdb0" stopOpacity="0.4" />
          <stop offset="0.6" stopColor="#f9e2d1" stopOpacity="0.2" />
          <stop offset="1" stopColor="#fae6d7" stopOpacity="0" />
        </linearGradient>

        {/* facade fills */}
        {BANDS.map((band) => (
          <linearGradient
            key={band.gradient}
            id={band.gradient}
            gradientUnits="userSpaceOnUse"
            x1={608}
            y1={0}
            x2={1295}
            y2={0}
          >
            <Stops stops={BAND_STOPS[band.id]!} />
          </linearGradient>
        ))}
        {WING_BANDS.map((band) => (
          <linearGradient
            key={band.gradient}
            id={band.gradient}
            gradientUnits="userSpaceOnUse"
            x1={443}
            y1={0}
            x2={608}
            y2={0}
          >
            <Stops stops={band.stops} />
          </linearGradient>
        ))}
        <linearGradient id="wk-wing-base" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f0aa78" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#f5c5a2" stopOpacity="0.75" />
          <stop offset="0.7" stopColor="#f8dcc6" stopOpacity="0.35" />
          <stop offset="1" stopColor="#f9e6d5" stopOpacity="0.05" />
        </linearGradient>

        {/* highlights & shadows */}
        <linearGradient
          id="wk-line"
          gradientUnits="userSpaceOnUse"
          x1={608}
          y1={0}
          x2={1295}
          y2={0}
        >
          <stop offset="0" stopColor="#fffaf4" stopOpacity="0.98" />
          <stop offset="0.12" stopColor="#fff5e9" stopOpacity="0.95" />
          <stop offset="0.4" stopColor="#f9e8d8" stopOpacity="0.8" />
          <stop offset="0.7" stopColor="#f8e0cb" stopOpacity="0.55" />
          <stop offset="0.92" stopColor="#f7dec8" stopOpacity="0.25" />
          <stop offset="1" stopColor="#f7dec8" stopOpacity="0" />
        </linearGradient>
        <linearGradient
          id="wk-wing-line"
          gradientUnits="userSpaceOnUse"
          x1={443}
          y1={0}
          x2={612}
          y2={0}
        >
          <stop offset="0" stopColor="#fff8ef" stopOpacity="0.92" />
          <stop offset="0.5" stopColor="#fff4e7" stopOpacity="0.82" />
          <stop offset="1" stopColor="#fff6ea" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient
          id="wk-line-hatch"
          gradientUnits="userSpaceOnUse"
          x1={608}
          y1={0}
          x2={1295}
          y2={0}
        >
          <stop offset="0" stopColor="#b9774f" stopOpacity="0.4" />
          <stop offset="0.4" stopColor="#c88b63" stopOpacity="0.3" />
          <stop offset="0.8" stopColor="#d8a47e" stopOpacity="0.18" />
          <stop offset="1" stopColor="#d8a47e" stopOpacity="0" />
        </linearGradient>
        <linearGradient
          id="wk-shadow"
          gradientUnits="userSpaceOnUse"
          x1={608}
          y1={0}
          x2={1295}
          y2={0}
        >
          <stop offset="0" stopColor="#9f5b36" stopOpacity="0.42" />
          <stop offset="0.5" stopColor="#b97850" stopOpacity="0.28" />
          <stop offset="1" stopColor="#c48c68" stopOpacity="0" />
        </linearGradient>
        <linearGradient
          id="wk-wing-shadow"
          gradientUnits="userSpaceOnUse"
          x1={443}
          y1={0}
          x2={612}
          y2={0}
        >
          <stop offset="0" stopColor="#ad6d47" stopOpacity="0.18" />
          <stop offset="1" stopColor="#a7653f" stopOpacity="0.35" />
        </linearGradient>
        <linearGradient
          id="wk-prow-line"
          gradientUnits="userSpaceOnUse"
          x1={0}
          y1={398}
          x2={0}
          y2={852}
        >
          <stop offset="0" stopColor="#fff8ef" stopOpacity="0.7" />
          <stop offset="0.1" stopColor="#fff7ec" stopOpacity="0.95" />
          <stop offset="0.88" stopColor="#fbe2ce" stopOpacity="0.5" />
          <stop offset="1" stopColor="#f8dac3" stopOpacity="0" />
        </linearGradient>
        <linearGradient
          id="wk-prow-shadow"
          gradientUnits="userSpaceOnUse"
          x1={0}
          y1={398}
          x2={0}
          y2={852}
        >
          <stop offset="0" stopColor="#9f5b36" stopOpacity="0.35" />
          <stop offset="0.85" stopColor="#b97850" stopOpacity="0.25" />
          <stop offset="1" stopColor="#c48c68" stopOpacity="0" />
        </linearGradient>

        {/* arches */}
        {ARCHES.map((arch) => (
          <linearGradient
            key={arch.gradient}
            id={arch.gradient}
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop
              offset="0"
              stopColor={arch.sink > 0.5 ? "#e2a179" : "#df9867"}
              stopOpacity="0.96"
            />
            <stop offset="0.35" stopColor="#e9ad83" />
            <stop offset="0.78" stopColor="#f4cfb5" />
            <stop offset="1" stopColor="#f8ddc7" stopOpacity="0.76" />
          </linearGradient>
        ))}
        <linearGradient id="wk-arch-line" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff8ef" stopOpacity="0.98" />
          <stop offset="0.6" stopColor="#fff5e9" stopOpacity="0.85" />
          <stop offset="1" stopColor="#fbe6d3" stopOpacity="0.35" />
        </linearGradient>
        <linearGradient id="wk-arch-shadow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9f5b36" stopOpacity="0.35" />
          <stop offset="0.6" stopColor="#b97850" stopOpacity="0.25" />
          <stop offset="1" stopColor="#c48c68" stopOpacity="0" />
        </linearGradient>

        {/* glow, reflection, waterline */}
        <radialGradient id="wk-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#f3b686" stopOpacity="0.55" />
          <stop offset="0.55" stopColor="#f4c39d" stopOpacity="0.2" />
          <stop offset="1" stopColor="#f5c8a5" stopOpacity="0" />
        </radialGradient>
        <linearGradient
          id="wk-reflect-fade"
          gradientUnits="userSpaceOnUse"
          x1={0}
          y1={852}
          x2={0}
          y2={1090}
        >
          <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.5" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask
          id="wk-reflect-mask"
          maskUnits="userSpaceOnUse"
          x={300}
          y={845}
          width={1050}
          height={300}
        >
          <rect
            x={300}
            y={845}
            width={1050}
            height={300}
            fill="url(#wk-reflect-fade)"
          />
        </mask>
        <linearGradient
          id="wk-mist"
          gradientUnits="userSpaceOnUse"
          x1={0}
          y1={852}
          x2={0}
          y2={1080}
        >
          <stop offset="0" stopColor="#f9e6d5" stopOpacity="0" />
          <stop offset="0.5" stopColor="#f9e6d5" stopOpacity="0.18" />
          <stop offset="1" stopColor="#f9e6d5" stopOpacity="0.45" />
        </linearGradient>
        <linearGradient
          id="wk-waterline"
          gradientUnits="userSpaceOnUse"
          x1={360}
          y1={0}
          x2={1330}
          y2={0}
        >
          <stop offset="0" stopColor="#fff9f1" stopOpacity="0" />
          <stop offset="0.16" stopColor="#fff9f1" stopOpacity="0.6" />
          <stop offset="0.45" stopColor="#fffaf4" stopOpacity="0.85" />
          <stop offset="0.75" stopColor="#fdeedf" stopOpacity="0.45" />
          <stop offset="1" stopColor="#fdeedf" stopOpacity="0" />
        </linearGradient>
        <linearGradient
          id="wk-sheen"
          gradientUnits="userSpaceOnUse"
          x1={0}
          y1={852}
          x2={0}
          y2={1020}
        >
          <stop offset="0" stopColor="#f7cfae" stopOpacity="0.8" />
          <stop offset="0.55" stopColor="#f6c8a2" stopOpacity="0.35" />
          <stop offset="1" stopColor="#f6c8a2" stopOpacity="0" />
        </linearGradient>

        {/* foreground water */}
        <linearGradient id="wk-wave-base" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f5c8a7" stopOpacity="0.55" />
          <stop offset="0.5" stopColor="#f7d2b5" stopOpacity="0.72" />
          <stop offset="1" stopColor="#fae2cf" stopOpacity="0.92" />
        </linearGradient>
        <linearGradient id="wk-wave-left" x1="0" y1="0" x2="1" y2="0.15">
          <stop offset="0" stopColor="#ec9a65" stopOpacity="0.62" />
          <stop offset="0.35" stopColor="#f0ab7c" stopOpacity="0.42" />
          <stop offset="0.75" stopColor="#f6c8a8" stopOpacity="0.15" />
          <stop offset="1" stopColor="#f6c8a8" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="wk-wave-right" x1="0" y1="0" x2="0.2" y2="1">
          <stop offset="0" stopColor="#ee9e6a" stopOpacity="0.72" />
          <stop offset="0.45" stopColor="#f1ae7f" stopOpacity="0.6" />
          <stop offset="1" stopColor="#fae2cf" stopOpacity="0.75" />
        </linearGradient>
        <linearGradient id="wk-wave-right-fade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#faeade" stopOpacity="0.72" />
          <stop offset="0.28" stopColor="#faeade" stopOpacity="0.35" />
          <stop offset="0.52" stopColor="#faeade" stopOpacity="0" />
          <stop offset="1" stopColor="#faeade" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="wk-wave-front" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f9e4d2" stopOpacity="0.15" />
          <stop offset="0.5" stopColor="#f9e2d0" stopOpacity="0.4" />
          <stop offset="1" stopColor="#fbeadd" stopOpacity="0.72" />
        </linearGradient>

        {/* filters */}
        <filter
          id="wk-reflect-blur"
          x="-20%"
          y="-20%"
          width="140%"
          height="140%"
        >
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
        <filter
          id="wk-soft-blur"
          x="-60%"
          y="-60%"
          width="220%"
          height="220%"
        >
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <filter
          id="wk-glow-blur"
          x="-40%"
          y="-40%"
          width="180%"
          height="180%"
        >
          <feGaussianBlur stdDeviation="16" />
        </filter>
      </defs>

      {/* paper */}
      <rect width={w} height={h} fill="url(#wk-paper)" />
      <rect width={w} height={h} fill="url(#wk-paper-glow)" />
      <rect width={w} height={h} fill="url(#wk-warm-glow)" />

      {/* distant, echoing hills */}
      <g className="art-fade" style={timing(0, 1.5)}>
        <path d={hillFar} fill="url(#wk-hill-far)" />
        <path d={hillLeft} fill="url(#wk-hill-left)" />
        <path d={hillRight} fill="url(#wk-hill-right)" />
      </g>
      <path
        className="art-draw"
        style={timing(0.25, 1.5)}
        d={hillRidgeLine}
        pathLength={1}
        fill="none"
        stroke="#b4825e"
        strokeOpacity={0.2}
        strokeWidth={1.1}
        strokeLinecap="round"
      />
      <g className="art-float">
        <path
          className="art-draw"
          style={timing(0.15, 1.6)}
          d={airA}
          pathLength={1}
          fill="none"
          stroke="#b4825e"
          strokeOpacity={0.17}
          strokeWidth={1}
          strokeLinecap="round"
        />
        <path
          className="art-draw"
          style={timing(0.38, 1.6)}
          d={airB}
          pathLength={1}
          fill="none"
          stroke="#b4825e"
          strokeOpacity={0.14}
          strokeWidth={1}
          strokeLinecap="round"
        />
      </g>

      {/* ── the house ── */}
      <g transform={buildingTransform}>
        <g className="art-fade" style={timing(0.35, 1.7)}>
          <ellipse
            className="art-breathe"
            cx={700}
            cy={700}
            rx={330}
            ry={210}
            fill="url(#wk-glow)"
            filter="url(#wk-glow-blur)"
            opacity={0.5}
          />
        </g>

        {/* soft shadowed fills */}
        <g className="art-fade" style={timing(0.45, 1.6)}>
          {WING_BANDS.map((band) => (
            <path key={band.id} d={band.d} fill={`url(#${band.gradient})`} />
          ))}
          <path d={WING_BASE} fill="url(#wk-wing-base)" />
        </g>
        <g className="art-fade" style={timing(0.25, 1.8)}>
          {BANDS.map((band) => (
            <path key={band.id} d={band.d} fill={`url(#${band.gradient})`} />
          ))}
        </g>

        {/* shadow under every ridge */}
        <g
          className="art-fade"
          style={timing(1.25, 1.1)}
          fill="none"
          strokeLinecap="round"
        >
          {WING_LINES.map((line) => (
            <path
              key={`ws-${line.id}`}
              d={line.shadow}
              stroke="url(#wk-wing-shadow)"
              strokeWidth={1.2}
            />
          ))}
          {RIDGE_LINES.map((line) => (
            <path
              key={`bs-${line.id}`}
              d={line.shadow}
              stroke="url(#wk-shadow)"
              strokeWidth={line.id === 0 ? 1.5 : 1.25}
            />
          ))}
        </g>

        {/* engraved inner contour lines, like fine pen hatching */}
        <g
          className="art-fade"
          style={timing(1.0, 1.6)}
          fill="none"
          stroke="url(#wk-line-hatch)"
          strokeLinecap="round"
        >
          {HATCHES.map((hatch) => (
            <path
              key={`h-${hatch.id}`}
              d={hatch.d}
              strokeWidth={0.95}
            />
          ))}
          {WING_HATCHES.map((hatch) => (
            <path
              key={`wh-${hatch.id}`}
              d={hatch.d}
              stroke="url(#wk-wing-shadow)"
              strokeOpacity={0.6}
              strokeWidth={0.9}
            />
          ))}
        </g>

        {/* far wing: highlight lines then its left rail */}
        <path
          className="art-draw"
          d="M443 648 L443 810"
          pathLength={1}
          fill="none"
          stroke="url(#wk-wing-line)"
          strokeWidth={1.3}
          strokeLinecap="round"
          strokeOpacity={0.65}
          style={timing(0.85, 1.15)}
        />
        <g fill="none" stroke="url(#wk-wing-line)" strokeLinecap="round">
          {WING_LINES.map((line) => (
            <path
              key={`wl-${line.id}`}
              className="art-draw"
              d={line.d}
              pathLength={1}
              strokeWidth={line.id === 0 ? 2.1 : 1.45}
              style={timing(line.delay, 1.2)}
            />
          ))}
        </g>

        {/* prow rim */}
        <path
          className="art-draw"
          d="M608 398 L608 852"
          pathLength={1}
          fill="none"
          stroke="url(#wk-prow-shadow)"
          strokeWidth={2.6}
          strokeLinecap="round"
          style={timing(0.8, 1.4)}
          transform="translate(2.2 0)"
        />
        <path
          className="art-draw"
          d="M608 398 L608 852"
          pathLength={1}
          fill="none"
          stroke="url(#wk-prow-line)"
          strokeWidth={2.4}
          strokeLinecap="round"
          style={timing(0.78, 1.5)}
        />

        {/* sweeping roof & band ridges */}
        <g fill="none" stroke="url(#wk-line)">
          {RIDGE_LINES.map((line) => (
            <path
              key={`rl-${line.id}`}
              className="art-draw"
              d={line.d}
              pathLength={1}
              strokeWidth={line.id === 0 ? 2.8 : 1.9}
              strokeLinecap="round"
              style={timing(line.delay, line.duration)}
            />
          ))}
        </g>

        {/* arches */}
        <g className="art-fade" style={timing(2.25, 0.8)}>
          {ARCHES.map((arch) => (
            <path
              key={`af-${arch.id}`}
              d={arch.fillD}
              fill={`url(#${arch.gradient})`}
            />
          ))}
        </g>
        <g
          className="art-fade"
          style={timing(2.35, 1.0)}
          fill="none"
          stroke="url(#wk-arch-shadow)"
          strokeWidth={4.2}
          strokeLinecap="round"
          transform="translate(1.5 2)"
        >
          {ARCHES.map((arch) => (
            <path key={`as-${arch.id}`} d={arch.d} />
          ))}
        </g>
        <g fill="none" stroke="url(#wk-arch-line)" strokeWidth={2.2} strokeLinecap="round">
          {ARCHES.map((arch) => (
            <path
              key={`al-${arch.id}`}
              className="art-draw"
              d={arch.d}
              pathLength={1}
              style={timing(2.42 + arch.id * 0.14, 0.85)}
            />
          ))}
        </g>

        {/* reflection, softened and dissolved into the water */}
        <g className="art-fade" style={timing(2.65, 1.35)}>
          <g mask="url(#wk-reflect-mask)">
            <g
              transform={reflectTransform}
              filter="url(#wk-reflect-blur)"
              opacity={0.58}
            >
              {WING_BANDS.map((band) => (
                <path
                  key={`rfw-${band.id}`}
                  d={band.d}
                  fill={`url(#${band.gradient})`}
                />
              ))}
              <path d={WING_BASE} fill="url(#wk-wing-base)" />
              {BANDS.map((band) => (
                <path
                  key={`rfb-${band.id}`}
                  d={band.d}
                  fill={`url(#${band.gradient})`}
                />
              ))}
              {ARCHES.map((arch) => (
                <path
                  key={`rfa-${arch.id}`}
                  d={arch.fillD}
                  fill={`url(#${arch.gradient})`}
                />
              ))}
              <g fill="none" stroke="url(#wk-line)" strokeOpacity={0.5}>
                {RIDGE_LINES.map((line) => (
                  <path
                    key={`rfl-${line.id}`}
                    d={line.d}
                    strokeWidth={2}
                  />
                ))}
                {WING_LINES.map((line) => (
                  <path
                    key={`rfwl-${line.id}`}
                    d={line.d}
                    strokeWidth={1.6}
                  />
                ))}
                {ARCHES.map((arch) => (
                  <path
                    key={`rfal-${arch.id}`}
                    d={arch.d}
                    strokeWidth={2}
                  />
                ))}
              </g>
            </g>
          </g>
          <rect
            x={604}
            y={852}
            width={9}
            height={160}
            fill="url(#wk-sheen)"
            filter="url(#wk-soft-blur)"
            opacity={0.7}
          />
          <rect
            x={300}
            y={852}
            width={1100}
            height={240}
            fill="url(#wk-mist)"
          />
          <path
            d="M360 852 L1330 852"
            fill="none"
            stroke="url(#wk-waterline)"
            strokeWidth={1.6}
          />
        </g>
      </g>

      {/* ── water surface: glints before the foreground waves ── */}
      <g className="art-fade" style={timing(2.8, 1.4)}>
        {SHIMMERS.map((line, index) => (
          <line
            key={`sh-${index}`}
            className="water-glint"
            x1={line.x1 * w}
            x2={line.x2 * w}
            y1={waterY + line.fy * foreH}
            y2={waterY + line.fy * foreH}
            stroke="#fff7ee"
            strokeWidth={1.1}
            strokeLinecap="round"
            strokeOpacity={0.3}
            style={{ animationDelay: `-${line.delay}s` }}
          />
        ))}
      </g>

      {/* ── foreground waves ── */}
      <g className="art-fade" style={timing(2.35, 1.65)}>
        <path d={baseFill} fill="url(#wk-wave-base)" />
        <path d={leftFill} fill="url(#wk-wave-left)" />
        <path d={rightFill} fill="url(#wk-wave-right)" />
        <path d={rightFill} fill="url(#wk-wave-right-fade)" />
        <path d={frontFill} fill="url(#wk-wave-front)" />
      </g>

      {/* shaded lower veil */}
      <g className="art-fade" style={timing(2.5, 1.6)}>
        <rect
          x={0}
          y={waterY + foreH * 0.86}
          width={w}
          height={foreH * 0.2}
          fill="url(#wk-waterline)"
          opacity={0.08}
        />
      </g>

      {/* fine copper wave contours */}
      <g fill="none" stroke="#bd8059" strokeLinecap="round">
        {leftContours.map((line) => (
          <path
            key={`lc-${line.id}`}
            className="art-draw"
            d={line.d}
            pathLength={1}
            strokeWidth={1.05}
            strokeOpacity={0.3}
            style={timing(line.delay, 1.15)}
          />
        ))}
        {rightContours.map((line) => (
          <path
            key={`rc-${line.id}`}
            className="art-draw"
            d={line.d}
            pathLength={1}
            strokeWidth={1.05}
            strokeOpacity={0.27}
            style={timing(line.delay, 1.2)}
          />
        ))}
        {frontContours.map((line) => (
          <path
            key={`fc-${line.id}`}
            className="art-draw"
            d={line.d}
            pathLength={1}
            strokeWidth={1}
            strokeOpacity={0.22}
            style={timing(line.delay, 1.15)}
          />
        ))}
      </g>

      {/* cream crest lines */}
      <g fill="none" stroke="#fff8ef" strokeLinecap="round">
        <path
          className="art-draw"
          d={smoothLine(baseRidge, 0.9)}
          pathLength={1}
          strokeWidth={1.9}
          strokeOpacity={0.62}
          style={timing(2.7, 1.6)}
        />
        <path
          className="art-draw"
          d={smoothLine(leftRidge, 0.9)}
          pathLength={1}
          strokeWidth={1.2}
          strokeOpacity={0.38}
          style={timing(2.86, 1.35)}
        />
        <path
          className="art-draw"
          d={smoothLine(rightRidge, 0.9)}
          pathLength={1}
          strokeWidth={2.1}
          strokeOpacity={0.68}
          style={timing(2.82, 1.45)}
        />
        <path
          className="art-draw"
          d={smoothLine(frontRidge, 0.9)}
          pathLength={1}
          strokeWidth={1.25}
          strokeOpacity={0.42}
          style={timing(3.02, 1.4)}
        />
      </g>
    </svg>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
 *  Touch ripples: a light DOM/SVG overlay, kept outside the heavy scene
 *  so each finger drag never re-renders the architecture.
 * ────────────────────────────────────────────────────────────────────────── */

export type RippleSpec = {
  id: number;
  x: number;
  y: number;
  /** 0..1 — how far into the water surface the touch landed. */
  depth: number;
};

export function WaterRipples({ ripples }: { ripples: readonly RippleSpec[] }) {
  return (
    <svg
      className="pointer-events-none absolute inset-0 z-[2] h-full w-full"
      aria-hidden="true"
    >
      {ripples.map((ripple) => {
        const rx = 70 + 50 * ripple.depth;
        const ry = clamp(11 + 22 * ripple.depth, 10, 34);
        return (
          <g
            key={ripple.id}
            transform={`translate(${ripple.x} ${ripple.y})`}
          >
            <ellipse
              className="ripple-ring"
              rx={rx}
              ry={ry}
              fill="none"
              stroke="#fff8ef"
              strokeWidth={1.6}
              strokeOpacity={0.85}
            />
            <ellipse
              className="ripple-ring"
              rx={rx}
              ry={ry}
              fill="none"
              stroke="#fff8ef"
              strokeWidth={1.15}
              strokeOpacity={0.65}
              style={{ animationDelay: "0.22s" }}
            />
            <ellipse
              className="ripple-ring"
              rx={rx}
              ry={ry}
              fill="none"
              stroke="#b97b55"
              strokeWidth={1}
              strokeOpacity={0.5}
              style={{ animationDelay: "0.42s" }}
            />
            <ellipse
              rx={rx * 0.12}
              ry={ry * 0.12}
              fill="#fffaf2"
              opacity={0.55}
            />
          </g>
        );
      })}
    </svg>
  );
}
