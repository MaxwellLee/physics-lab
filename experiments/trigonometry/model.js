export const RAD = Math.PI / 180;
export const TIME_END = 16;
export const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
export const wrap = (angle) => ((angle % 360) + 360) % 360;
const axisPoints = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

export function unitPoint(degrees) {
  // Measure from the nearest axis so an exact pole and a nearby finite reading stay distinct.
  const quarter = Math.round(degrees / 90);
  const [ax, ay] = axisPoints[((quarter % 4) + 4) % 4];
  const delta = (degrees - quarter * 90) * RAD;
  const cos = Math.cos(delta),
    sin = Math.sin(delta);
  const x = ax * cos - ay * sin || 0,
    y = ay * cos + ax * sin || 0;
  return { x, y, tan: x === 0 ? null : y / x || 0 };
}

export function trigValue(kind, degrees) {
  const point = unitPoint(degrees);
  return kind === 'sin' ? point.y : kind === 'cos' ? point.x : point.tan;
}

export const TANGENT_LIMIT = 10000;
// Match both value and slope at |y| = 1 so the scale introduces no corner in the graph.
const compressSlope = (magnitude) => (magnitude <= 1 ? magnitude : 1 + Math.log1p(2 * (magnitude - 1)) / 2);
const compressedLimit = compressSlope(TANGENT_LIMIT);

export function tangentAxisOffset(value, mode = 'compressed') {
  if (mode === 'linear') return value / TANGENT_LIMIT;
  return (Math.sign(value) * compressSlope(Math.abs(value))) / compressedLimit;
}

// Intersect each monotone branch with the actual viewport before sampling it.
// Angle samples describe the bend; extra y samples reach even a very steep end smoothly.
export function tangentBranches(start, end, limit = TANGENT_LIMIT) {
  const halfWidth = Math.atan(limit) / RAD;
  const parts = [];
  const first = Math.ceil((start - halfWidth) / 180);
  const last = Math.floor((end + halfWidth) / 180);
  for (let turn = first; turn <= last; turn++) {
    const centre = turn * 180;
    const low = Math.max(start, centre - halfWidth);
    const high = Math.min(end, centre + halfWidth);
    const angles = new Set([low, high]);
    for (let a = Math.ceil(low / 2) * 2; a < high; a += 2) angles.add(a);
    // Cluster samples near a pole without missing the mid-sized readings on the compressed scale.
    for (let value = 1; value < limit; value *= 1.25) {
      const a = Math.atan(value) / RAD;
      if (centre + a > low && centre + a < high) angles.add(centre + a);
      if (centre - a > low && centre - a < high) angles.add(centre - a);
    }
    parts.push(
      [...angles]
        .sort((a, b) => a - b)
        .map((a) => {
          if (a === centre + halfWidth) return [a, limit];
          if (a === centre - halfWidth) return [a, -limit];
          return [a, trigValue('tan', a)];
        })
    );
  }
  return parts;
}

export function wheelAngle(time, { period, phase }) {
  return phase + (time * 360) / period;
}

export function wheelHeight(time, wheel) {
  return 3 + wheel.radius * unitPoint(wheelAngle(time, wheel)).y;
}

// Choose the visit closest to the current time when the wheel has made several turns.
export function timeAtAngle(degrees, time, wheel) {
  const first = (wrap(degrees - wheel.phase) * wheel.period) / 360;
  const maxTurn = Math.floor((TIME_END - first + 1e-9) / wheel.period);
  const turns = clamp(Math.round((time - first) / wheel.period), 0, maxTurn);
  return clamp(first + turns * wheel.period, 0, TIME_END);
}

export function nice(n, precision = 2) {
  if (n === null) return '无定义';
  return Number(n.toFixed(precision)).toString().replace('-', '−');
}

export function angleDegrees(degrees) {
  const rounded = Number(degrees.toFixed(1));
  if (Math.abs(rounded % 180) === 90 && rounded !== degrees) {
    // A finite tangent should never be labelled as lying exactly on its asymptote.
    const digits = Math.min(14, 1 - Math.floor(Math.log10(Math.abs(rounded - degrees))));
    const value = Number(degrees.toFixed(digits));
    return String(value === rounded ? degrees : value).replace('-', '−') + '°';
  }
  return nice(degrees, 1) + '°';
}

const knownValues = [
  [0, '0'],
  [1 / 2, '1/2'],
  [Math.SQRT1_2, '√2/2'],
  [Math.sqrt(3) / 2, '√3/2'],
  [1 / Math.sqrt(3), '√3/3'],
  [Math.sqrt(3), '√3'],
  [1, '1'],
];

export function exact(n) {
  if (n === null) return '无定义';
  // Preserve a tiny nonzero horizontal coordinate when a tangent is close to a pole.
  if (n !== 0 && Math.abs(n) < 0.001) return String(Number(n.toPrecision(3))).replace('-', '−');
  if (Math.abs(n) >= 1e6) return n.toExponential(2).replace('-', '−');
  const found = knownValues.find(([value]) => Math.abs(Math.abs(n) - value) < 1e-8);
  return found ? (n < -1e-8 ? '−' : '') + found[1] : nice(n, 3);
}

export function radians(degrees) {
  if (Math.abs(degrees) < 1e-8) return '0';
  const sign = degrees < 0 ? '−' : '';
  for (const denominator of [1, 2, 3, 4, 6, 12]) {
    const scaled = (Math.abs(degrees) * denominator) / 180;
    const numerator = Math.round(scaled);
    if (Math.abs(degrees) === (numerator * 180) / denominator) {
      return sign + (numerator === 1 ? '' : numerator) + 'π' + (denominator === 1 ? '' : '/' + denominator);
    }
  }
  return nice(degrees * RAD, 3);
}

export function mirror(degrees, axis) {
  if (axis === 'vertical') return wrap(180 - degrees);
  if (axis === 'horizontal') return wrap(-degrees);
  return wrap(90 - degrees);
}

// Split explicitly at tangent poles, even when the sampling interval skips the pole.
export function curveSegments(start, end, count, valueAt, tangent = false) {
  const parts = [];
  let part = [],
    previousBranch = null;
  for (let i = 0; i <= count; i++) {
    const x = start + ((end - start) * i) / count;
    const y = valueAt(x);
    const branch = tangent ? Math.floor((x + 90) / 180) : 0;
    if (y === null || branch !== previousBranch) {
      if (part.length) parts.push(part);
      part = [];
    }
    if (y !== null) part.push([x, y]);
    previousBranch = branch;
  }
  if (part.length) parts.push(part);
  return parts;
}

export function checkAngles(angles, expected) {
  if (!angles.length) return 'empty';
  const matches = (a, b) => Math.abs(a - b) < 1e-6;
  if (angles.some((a) => !expected.some((b) => matches(a, b)))) return 'wrong';
  return expected.every((b) => angles.some((a) => matches(a, b))) ? 'complete' : 'missing';
}
