import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkAngles,
  curveSegments,
  exact,
  mirror,
  radians,
  timeAtAngle,
  trigValue,
  unitPoint,
  wheelAngle,
  wheelHeight,
} from '../model.js';

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`);

test('quadrants, exact labels, signs and equivalent rotations', () => {
  for (const a of [-360, -270, -90, -30, 0, 30, 45, 90, 120, 180, 270, 360, 450, 720]) {
    const p = unitPoint(a);
    close(p.x ** 2 + p.y ** 2, 1);
    close(p.y, unitPoint(a + 360).y);
    if (p.x === 0) assert.equal(p.tan, null);
    else close(p.tan, p.y / p.x);
  }
  assert.deepEqual(
    [0, 90, 180, 270, 360].map((a) => trigValue('sin', a)),
    [0, 1, 0, -1, 0]
  );
  assert.deepEqual(
    [0, 90, 180, 270, 360].map((a) => trigValue('cos', a)),
    [1, 0, -1, 0, 1]
  );
  assert.equal(exact(trigValue('cos', 150)), '−√3/2');
  assert.equal(radians(-90), '−π/2');
  assert.equal(radians(630), '7π/2');
});

test('each tangent branch stays on its own side of every pole', () => {
  for (const start of [-360, 0, 360]) {
    for (const count of [97, 240, 270, 359]) {
      const parts = curveSegments(start, start + 360, count, (a) => trigValue('tan', a), true);
      assert.equal(parts.length, 3);
      for (const part of parts) {
        const branch = Math.floor((part[0][0] + 90) / 180);
        assert.ok(part.every(([x, y]) => Number.isFinite(y) && Math.floor((x + 90) / 180) === branch));
      }
    }
  }
});

test('reflections and inverse exercises', () => {
  for (const a of [0, 30, 45, 90, 150, 210, 270, 330]) {
    const p = unitPoint(a),
      horizontal = unitPoint(mirror(a, 'horizontal')),
      vertical = unitPoint(mirror(a, 'vertical')),
      diagonal = unitPoint(mirror(a, 'diagonal'));
    close(horizontal.x, p.x);
    close(horizontal.y, -p.y);
    close(vertical.x, -p.x);
    close(vertical.y, p.y);
    close(diagonal.x, p.y);
    close(diagonal.y, p.x);
  }
  const wanted = [30, 150];
  assert.equal(checkAngles([], wanted), 'empty');
  assert.equal(checkAngles([30], wanted), 'missing');
  assert.equal(checkAngles([30, 150, 210], wanted), 'wrong');
  assert.equal(checkAngles([150, 30], wanted), 'complete');
  assert.equal(checkAngles([29.5, 150], wanted), 'wrong');
});

test('wheel dimensions, time and initial angle remain independent', () => {
  const wheel = { radius: 2, period: 8, phase: 0 };
  assert.deepEqual(
    [0, 2, 4, 6, 8].map((t) => wheelHeight(t, wheel)),
    [3, 5, 3, 1, 3]
  );
  for (const radius of [1, 2, 3])
    for (const period of [4, 8, 12])
      for (const phase of [0, 90, 180, 270]) {
        const w = { radius, period, phase };
        for (const t of [0, 0.5, 2, 5, 8, 12, 16]) {
          close(timeAtAngle(wheelAngle(t, w), t, w), t);
          close(wheelHeight(t, w), wheelHeight(t + period, w));
        }
        close(wheelHeight(timeAtAngle(90, 4, w), w), 3 + radius);
        close(wheelHeight(timeAtAngle(270, 8, w), w), 3 - radius);
      }
});
