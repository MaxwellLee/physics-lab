import test from 'node:test';
import assert from 'node:assert/strict';
import { angleDegrees, exact, tangentScale, tangentBranches, trigValue, radians } from '../model.js';
import { createDrawing } from '../view.js';

test('slope scale keeps common finite readings on paper and stays steady at thresholds', () => {
  assert.equal(tangentScale(trigValue('tan', 260.2)), 10);
  assert.equal(tangentScale(trigValue('tan', 89)), 100);
  assert.equal(tangentScale(trigValue('tan', 89.9)), 1000);
  assert.equal(tangentScale(null, 1000), 1000);
  assert.equal(tangentScale(5.01, 5), 10);
  assert.equal(tangentScale(4.99, 10), 10);
  assert.equal(tangentScale(4, 10), 5);
  assert.equal(tangentScale(-0.05, 1000), 2);
});

test('only exact poles are undefined, including negative and repeated turns', () => {
  for (const a of [-270, -90, 90, 270, 450, 630]) {
    assert.equal(trigValue('tan', a), null);
    for (const delta of [-0.01, 0.01, -1e-12, 1e-12]) {
      const angle = a + delta,
        y = trigValue('tan', angle);
      assert.ok(Number.isFinite(y));
      assert.notEqual(exact(trigValue('cos', angle)), '0');
      assert.equal(Math.sign(y), -Math.sign(delta));
      assert.notEqual(angleDegrees(angle), angleDegrees(a));
      assert.notEqual(radians(angle), radians(a));
    }
  }
});

test('tangent branches reach viewport edges, remain monotone and never cross a pole', () => {
  for (const start of [-360, 0, 360])
    for (const limit of [2, 5, 10, 100, 1000]) {
      const parts = tangentBranches(start, start + 360, limit);
      assert.equal(parts.length, 3);
      const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6);
      close(parts[0].at(-1)[1], limit);
      close(parts[1][0][1], -limit);
      close(parts[1].at(-1)[1], limit);
      close(parts[2][0][1], -limit);
      for (const part of parts) {
        const k = Math.floor((part[0][0] + 90) / 180);
        for (let i = 0; i < part.length; i++) {
          const [x, y] = part[i];
          assert.ok(Math.abs(y) <= limit + 1e-6);
          assert.equal(Math.floor((x + 90) / 180), k);
          if (i > 0) assert.ok(y >= part[i - 1][1]);
        }
      }
    }
});

test('desktop and narrow plots show finite, overflow and undefined tangent distinctly', () => {
  for (const width of [385, 900]) {
    const layers = { '#paper': {}, '#path-layer': {}, '#live-layer': {} };
    const svg = {
      querySelector: (id) => layers[id],
      setAttribute() {},
      getBoundingClientRect: () => ({ width }),
    };
    const plot = createDrawing(svg);
    const state = {
      lesson: 0,
      kind: 'tan',
      unit: 'deg',
      window: 0,
      position: 260.2,
      wheel: { radius: 2, period: 8, phase: 0 },
      trace: 'line',
      picks: [],
      records: [],
    };
    plot.draw(state, {});
    assert.match(layers['#paper'].innerHTML, /自动 ±10/);
    assert.match(layers['#live-layer'].innerHTML, /\(260\.2°, 5\.789\)/);
    assert.match(layers['#live-layer'].innerHTML, /↑ 5\.789/);
    state.position = 89.9;
    plot.draw(state, {});
    assert.match(layers['#live-layer'].innerHTML, /\(89\.9°, 572\.957\)/);
    state.position = 90.01;
    plot.draw(state, {});
    assert.match(layers['#live-layer'].innerHTML, /↓ −5729\.578/);
    assert.doesNotMatch(layers['#live-layer'].innerHTML, /无定义/);
    state.position = 90;
    plot.draw(state, {});
    assert.match(layers['#live-layer'].innerHTML, /无定义/);
    assert.match(layers['#live-layer'].innerHTML, /无交点/);
    assert.doesNotMatch(layers['#live-layer'].innerHTML, /↓ |↑ |Infinity|NaN/);
  }
});
