import test from 'node:test';
import assert from 'node:assert/strict';
import {
  angleDegrees,
  exact,
  TANGENT_LIMIT,
  tangentAxisOffset,
  tangentBranches,
  trigValue,
  radians,
} from '../model.js';
import { createDrawing } from '../view.js';

test('fixed axes share true end values and the compressed scale joins its linear centre smoothly', () => {
  assert.equal(TANGENT_LIMIT, 10000);
  for (const mode of ['compressed', 'linear']) {
    assert.equal(tangentAxisOffset(0, mode), 0);
    assert.equal(tangentAxisOffset(TANGENT_LIMIT, mode), 1);
    let last = 0;
    for (const v of [0.01, 0.5, 1, 3, 10, 100, 1000, 10000, 12000]) {
      const y = tangentAxisOffset(v, mode);
      assert.ok(y > last);
      assert.equal(tangentAxisOffset(-v, mode), -y);
      last = y;
    }
    assert.ok(last > 1);
  }
  assert.equal(tangentAxisOffset(5000, 'linear'), 0.5);
  assert.equal(tangentAxisOffset(0.5), tangentAxisOffset(1) / 2);
  assert.ok(tangentAxisOffset(1) > 0.15);
  const delta = 1e-5;
  const left = (tangentAxisOffset(1) - tangentAxisOffset(1 - delta)) / delta;
  const right = (tangentAxisOffset(1 + delta) - tangentAxisOffset(1)) / delta;
  assert.ok(Math.abs(left - right) < 2e-6);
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
    for (const limit of [2, 5, 10, 100, 1000, TANGENT_LIMIT]) {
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

test('desktop and narrow views keep axes and branches still through forward and reverse pole crossings', () => {
  for (const width of [385, 900]) {
    const layers = {};
    for (const id of ['#paper', '#path-layer', '#live-layer']) {
      layers[id] = {
        writes: 0,
        set innerHTML(value) {
          this.html = value;
          this.writes++;
        },
        get innerHTML() {
          return this.html;
        },
      };
    }
    layers['#tan-progress'] = {
      setAttribute(key, value) {
        this[key] = value;
      },
    };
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
    assert.match(layers['#paper'].innerHTML, /固定 ±10000，大数段压缩/);
    assert.equal(
      (layers['#paper'].innerHTML.match(/id="tan-branches" d="([^"]+)/)[1].match(/M/g) || []).length,
      3
    );
    assert.match(layers['#path-layer'].innerHTML, /clip-path="url\(#tan-trace-clip\)"/);
    assert.match(layers['#live-layer'].innerHTML, /\(260\.2°, 5\.789\)/);
    assert.match(layers['#live-layer'].innerHTML, /↑ 5\.789/);
    state.position = 89.9;
    plot.draw(state, {});
    assert.match(layers['#live-layer'].innerHTML, /\(89\.9°, 572\.957\)/);
    state.position = 90.01;
    plot.draw(state, {});
    assert.match(layers['#live-layer'].innerHTML, /↓ −5729\.578/);
    assert.match(layers['#live-layer'].innerHTML, /\(90\.01°, −5729\.578\)/);
    assert.doesNotMatch(layers['#live-layer'].innerHTML, /无定义/);
    for (const mode of ['compressed', 'linear']) {
      state.tanAxis = mode;
      state.position = 0;
      plot.draw(state, {});
      const g = plot.geometry();
      assert.equal(g.py(10000), g.graphTop);
      assert.equal(g.py(-10000), g.graphBottom);
      assert.match(layers['#paper'].innerHTML, mode === 'linear' ? /每格 5000/ : /大数段压缩/);
      const writes = [layers['#paper'].writes, layers['#path-layer'].writes];
      for (const pole of [90, 270]) {
        for (const offset of [-0.1, -0.01, -0.001, 0, 0.001, 0.01, 0.1, 0, -0.1]) {
          state.position = pole + offset;
          plot.draw(state, {});
          const svg = layers['#live-layer'].innerHTML;
          assert.ok(Math.abs(layers['#tan-progress'].width - (g.px(state.position) - g.gx)) <= 0.0051);
          assert.doesNotMatch(svg, /Infinity|NaN/);
          if (offset === 0) {
            assert.match(svg, /无定义/);
            assert.match(svg, /无交点/);
            assert.doesNotMatch(svg, /↓ |↑ |class="pen-value"/);
          } else if (Math.abs(offset) === 0.001) {
            assert.match(svg, offset < 0 ? /↑ 57295\.78/ : /↓ −57295\.78/);
            assert.doesNotMatch(svg, /无定义|class="pen-value"/);
          } else assert.match(svg, /class="pen-value"/);
        }
      }
      assert.deepEqual([layers['#paper'].writes, layers['#path-layer'].writes], writes);
    }
    state.trace = 'dots';
    state.position = 40;
    plot.draw(state, {});
    const dots = layers['#path-layer'].writes;
    assert.doesNotMatch(layers['#path-layer'].innerHTML, /href="#tan-branches"/);
    state.position = 42;
    plot.draw(state, {});
    assert.equal(layers['#path-layer'].writes, dots);
    state.position = 60;
    plot.draw(state, {});
    assert.equal(layers['#path-layer'].writes, dots + 1);
    state.trace = 'manual';
    state.records = [45, 90, 90.01];
    plot.draw(state, {});
    assert.equal((layers['#path-layer'].innerHTML.match(/<circle /g) || []).length, 2);
  }
});
