import { test } from 'node:test';
import assert from 'node:assert/strict';
import { practice } from '../practice.js';

const rad = (degrees) => (degrees * Math.PI) / 180;
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-10, `${a} differs from ${b}`);
const key = (form) => form.answers.find((option) => option[2])[0];
const expected = {
  sin: [
    ['−4/5', '12/13'],
    ['(√6+√2)/4', '(√6−√2)/4'],
    ['[1, 2]', '[√3, 2]'],
  ],
  cos: [
    ['√3/2', '−√3/2'],
    ['7/25', '(2+√2)/4'],
    ['T=π，区间 [π/6,2π/3]', 'T=2π/3，区间 [π/6,π/2]'],
  ],
  tan: [
    ['3π/4 和 7π/4', '0 和 π'],
    ['1', '3/4'],
    ['排除 3π/8+kπ/2，T=π/2', '排除 π/9+kπ/3，T=π/3'],
  ],
};

test('each problem and variant offers one valid method and result, feedback, and a worked solution', () => {
  for (const [kind, groups] of Object.entries(practice)) {
    assert.equal(groups.length, expected[kind].length);
    groups.forEach((group, i) => {
      assert.equal(group.forms.length, 2);
      assert.notEqual(group.forms[0].prompt, group.forms[1].prompt);
      group.forms.forEach((form, j) => {
        assert.ok(form.prompt.length && form.steps.length >= 3);
        assert.ok(form.angle >= 0 && form.angle <= 360);
        for (const options of [form.methods, form.answers]) {
          assert.equal(options.filter((option) => option[2] === true).length, 1);
          assert.ok(options.every(([label, why]) => label.length && why.length));
          assert.equal(new Set(options.map((option) => option[0])).size, options.length);
        }
        assert.equal(key(form), expected[kind][i][j]);
      });
    });
  }
});

test('signed coordinates, special angles, doubling and angle addition', () => {
  const [sine, cosine, tangent] = ['sin', 'cos', 'tan'].map((k) => practice[k]);
  close(Math.sin(rad(sine[0].forms[0].angle)), -4 / 5);
  close(Math.sin(rad(sine[0].forms[1].angle)), 12 / 13);
  close(Math.sin(rad(sine[1].forms[0].angle)), (Math.sqrt(6) + Math.sqrt(2)) / 4);
  close(Math.sin(rad(sine[1].forms[1].angle)), (Math.sqrt(6) - Math.sqrt(2)) / 4);
  close(Math.cos((-13 * Math.PI) / 6), Math.cos(rad(cosine[0].forms[0].angle)));
  close(Math.cos((17 * Math.PI) / 6), Math.cos(rad(cosine[0].forms[1].angle)));
  close(Math.cos(rad(cosine[1].forms[0].angle)), 7 / 25);
  close(Math.cos(rad(cosine[1].forms[1].angle)) ** 2, (2 + Math.sqrt(2)) / 4);
  close(Math.tan(Math.atan(1 / 2) + Math.atan(1 / 3)), 1);
  close(Math.tan(Math.atan(2) - Math.atan(1 / 2)), 3 / 4);
  close(Math.tan(rad(tangent[1].forms[1].angle)), 3 / 4);
});

test('auxiliary-angle closed-interval extrema include the internal peak', () => {
  const root3 = Math.sqrt(3);
  const first = (x) => root3 * Math.sin(x) + Math.cos(x);
  const second = (x) => Math.sin(x) + root3 * Math.cos(x);
  const values = Array.from({ length: 61 }, (_, i) => rad(i));
  close(Math.min(...values.map(first)), 1);
  close(Math.max(...values.map(first)), 2);
  close(Math.min(...values.map(second)), root3);
  close(Math.max(...values.map(second)), 2);
  close(second(rad(30)), 2);
});

test('cosine monotonic intervals and tangent domain families match the inner angle', () => {
  const pi = Math.PI;
  for (const [a, b, lo, hi, u0, u1, period] of [
    [2, -pi / 3, pi / 6, (2 * pi) / 3, 0, pi, pi],
    [3, pi / 2, pi / 6, pi / 2, pi, 2 * pi, (2 * pi) / 3],
  ]) {
    close(a * lo + b, u0);
    close(a * hi + b, u1);
    close(a * period, 2 * pi);
  }
  for (const [a, b, first, period] of [
    [2, -pi / 4, (3 * pi) / 8, pi / 2],
    [3, pi / 6, pi / 9, pi / 3],
  ]) {
    for (let k = -4; k <= 4; k++) {
      close(Math.cos(a * (first + k * period) + b), 0);
      close(a * period, pi);
    }
  }
  for (const [angle, slope] of [
    [135, -1],
    [315, -1],
    [0, 0],
    [180, 0],
  ])
    close(Math.tan(rad(angle)), slope);
});

test('the six composite exercises map each displayed x to the correct inner angle and original value', () => {
  const pi = Math.PI;
  const definitions = {
    sin: [
      [1, pi / 6, (x) => Math.sqrt(3) * Math.sin(x) + Math.cos(x)],
      [1, pi / 3, (x) => Math.sin(x) + Math.sqrt(3) * Math.cos(x)],
    ],
    cos: [
      [2, -pi / 3, (x) => Math.cos(2 * x - pi / 3)],
      [3, pi / 2, (x) => Math.cos(3 * x + pi / 2)],
    ],
    tan: [
      [2, -pi / 4, (x) => Math.tan(2 * x - pi / 4)],
      [3, pi / 6, (x) => Math.tan(3 * x + pi / 6)],
    ],
  };

  // Read the exact values shown to the student, independently of the probe's SVG angle.
  function readNotation(s) {
    if (s === '√3') return Math.sqrt(3);
    const m = s.match(/^(−?)(\d*)(π?)(?:\/(\d+))?$/u);
    assert.ok(m && (m[2] || m[3]), s);
    return ((m[1] ? -1 : 1) * (m[2] ? Number(m[2]) : 1) * (m[3] ? pi : 1)) / (m[4] ? Number(m[4]) : 1);
  }

  for (const [kind, defs] of Object.entries(definitions)) {
    defs.forEach(([a, b, fn], i) => {
      const { probes } = practice[kind][2].forms[i];
      assert.equal(probes.length, kind === 'cos' ? 4 : 3);
      for (const { angle, label, reading } of probes) {
        assert.ok(label.length && angle >= 0 && angle <= 360);
        const parsed = reading.match(/^x=([^，]+)，u=([^，]+)，原式(?:值=([^。]+)|(无定义))。/u);
        assert.ok(parsed, reading);
        const x = readNotation(parsed[1]),
          u = readNotation(parsed[2]);
        close(u, a * x + b);
        close(rad(angle), u);
        if (parsed[4]) {
          assert.equal(kind, 'tan');
          close(Math.cos(u), 0);
        } else {
          if (kind === 'tan') assert.ok(Math.abs(Math.cos(u)) > 1e-8);
          close(readNotation(parsed[3]), fn(x));
        }
      }
    });
  }
});
