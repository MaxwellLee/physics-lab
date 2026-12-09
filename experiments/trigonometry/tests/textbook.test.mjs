import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lessons } from '../lessons.js';
import { textbookCourse, waveValue, fivePoints, formatPi, springModel, springSamples } from '../textbook.js';
import { createTextbookDrawing } from '../textbook-view.js';

const pi = Math.PI;
function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} differs from ${expected}`);
}

test('the first three experiments change one parameter at a time in the order on printed page 236', () => {
  assert.equal(lessons[2], textbookCourse);
  const steps = textbookCourse.steps;
  assert.deepEqual(
    steps.map((s) => s.parameter),
    ['phase', 'omega', 'A', 'points', 'sample']
  );
  for (let index = 0; index < 3; index++) {
    const { model, targetModel, parameter } = steps[index];
    assert.deepEqual(
      Object.keys(model).filter((key) => model[key] !== targetModel[key]),
      [parameter]
    );
    assert.deepEqual(steps[index + 1].model, targetModel);
  }
  assert.deepEqual(steps[0].model, { A: 1, omega: 1, phase: 0 });
  assert.deepEqual(steps[3].model, { A: 2, omega: 3, phase: -pi / 6 });
  assert.equal(steps[4].model, springModel);
  for (const step of steps) assert.equal(step.choices.filter((choice) => choice[2] === true).length, 1);
});

test('five landmarks reproduce both rows of table 5.6-1, including the translated starting x', () => {
  const model = textbookCourse.steps[3].model;
  const points = fivePoints(model);
  assert.deepEqual(
    points.map((p) => formatPi(p.inner)),
    ['0', 'π/2', 'π', '3π/2', '2π']
  );
  assert.deepEqual(
    points.map((p) => formatPi(p.x)),
    ['π/18', '2π/9', '7π/18', '5π/9', '13π/18']
  );
  assert.deepEqual(
    points.map((p) => p.y),
    [0, 2, 0, -2, 0]
  );
  for (const { x, y } of points) assert.equal(waveValue(x, model), y);
  close(points[4].x - points[0].x, (2 * pi) / 3);

  const positivePhase = { A: 0.5, omega: 2, phase: pi / 6 };
  const [start, peak] = fivePoints(positivePhase);
  assert.equal(formatPi(start.x), '−π/12');
  close(waveValue(start.x, positivePhase), 0);
  close(waveValue(peak.x, positivePhase), 0.5);
  assert.equal(formatPi(0.1), '0.1');
});

test('five-point mode draws the sine curve with five landmarks and a visible pen between them', () => {
  const step = textbookCourse.steps.find((item) => item.parameter === 'points');
  const pen = { setAttribute(key, value) { this[key] = value; } };
  const svg = {
    getBoundingClientRect: () => ({ width: 900 }),
    setAttribute() {},
    querySelector: (id) => id === '#textbook-pen' ? pen : { setAttribute() {} },
  };
  const plot = createTextbookDrawing(svg);
  const position = 1.587;
  plot.draw({ trace: 'dots', position }, step);
  assert.match(svg.innerHTML, /<path d="M[^"]+L[^"]+" stroke="var\(--plot-curve\)"/);
  assert.equal((svg.innerHTML.match(/data-textbook-x=/g) || []).length, 5);
  assert.notEqual(pen.visibility, 'hidden');
  assert.ok(Math.abs(pen.cy - plot.geometry().py(waveValue(position, step.model))) < 0.001);
});

test('the 13 observations on page 242 stay separate from the model predictions on page 243', () => {
  assert.deepEqual(
    springSamples.map((s) => s.t),
    [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6]
  );
  assert.deepEqual(
    springSamples.map((s) => s.observed),
    [-20, -17.8, -10.1, 0.1, 10.3, 17.7, 20, 17.7, 10.3, 0.1, -10.1, -17.8, -20]
  );
  const predictions = [
    -20,
    -10 * Math.sqrt(3),
    -10,
    0,
    10,
    10 * Math.sqrt(3),
    20,
    10 * Math.sqrt(3),
    10,
    0,
    -10,
    -10 * Math.sqrt(3),
    -20,
  ];
  springSamples.forEach(({ t }, index) => close(waveValue(t, springModel), predictions[index]));
  close(springSamples[4].observed - waveValue(0.2, springModel), 0.3);
  close((2 * pi) / springModel.omega, 0.6);
});
