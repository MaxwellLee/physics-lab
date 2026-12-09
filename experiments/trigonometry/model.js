export const RAD = Math.PI / 180;
export const TIME_END = 16;
export const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
export const wrap = (angle) => ((angle % 360) + 360) % 360;

export function unitPoint(degrees) {
  const clean = (n) => (Math.abs(n) < 1e-12 ? 0 : n);
  const x = clean(Math.cos(degrees * RAD));
  const y = clean(Math.sin(degrees * RAD));
  return { x, y, tan: x === 0 ? null : y / x };
}

export function trigValue(kind, degrees) {
  const point = unitPoint(degrees);
  return kind === 'sin' ? point.y : kind === 'cos' ? point.x : point.tan;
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
  const found = knownValues.find(([value]) => Math.abs(Math.abs(n) - value) < 1e-8);
  return found ? (n < -1e-8 ? '−' : '') + found[1] : nice(n, 3);
}

export function radians(degrees) {
  if (Math.abs(degrees) < 1e-8) return '0';
  const sign = degrees < 0 ? '−' : '';
  for (const denominator of [1, 2, 3, 4, 6, 12]) {
    const scaled = (Math.abs(degrees) * denominator) / 180;
    const numerator = Math.round(scaled);
    if (Math.abs(scaled - numerator) < 1e-8) {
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
