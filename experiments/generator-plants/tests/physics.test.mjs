import assert from 'node:assert/strict';
import { sampleGenerator, currentTravel } from '../generator-physics.js';
import { dragSpeed, REFERENCE_OMEGA, VoltageRecord } from '../hand-drive.js';

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8);
for (const [quarter, flux, emf] of [
  [0, 1, 0],
  [1, 0, 1],
  [2, -1, 0],
  [3, 0, -1],
  [4, 1, 0],
]) {
  const sample = sampleGenerator((quarter * Math.PI) / 2, 1);
  close(sample.flux, flux);
  close(sample.emf, emf);
}
for (const speed of [-2, -0.5, 0, 0.5, 1, 2]) {
  for (let degree = 0; degree <= 360; degree++) {
    const angle = (degree * Math.PI) / 180;
    const dt = 1e-6;
    const previous = sampleGenerator(angle - dt * speed, speed);
    const next = sampleGenerator(angle + dt * speed, speed);
    const induced = -(next.flux - previous.flux) / (2 * dt);
    const closed = sampleGenerator(angle, speed);
    const open = sampleGenerator(angle, speed, false);
    close(closed.emf, induced);
    close(closed.current, closed.emf);
    close(open.emf, closed.emf);
    assert.equal(open.current, 0);
  }
}
console.log('Generator physics passed for a full revolution, both circuit states and six signed speeds.');
close(dragSpeed(Math.PI / 2, 1000), 1);
close(dragSpeed(-Math.PI / 2, 500), -2);
close(dragSpeed(0, 160), 0);
close(dragSpeed(1, 0), 0);
close(REFERENCE_OMEGA * 4, 2 * Math.PI);
for (const angle of [0, Math.PI / 6, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
  const base = sampleGenerator(angle, 1);
  const flipped = sampleGenerator(angle, 1, true, -1);
  close(flipped.flux, -base.flux);
  close(flipped.emf, -base.emf);
  close(sampleGenerator(angle, -1, true, -1).current, base.current);
  close(sampleGenerator(angle, 1, false, -1).current, 0);
}
const record = new VoltageRecord();
record.add(0, 3.2);
record.add(600, -1);
record.add(1000, 0);
record.add(1450, 0);
assert.equal(record.points().scale, 4);
close(record.points().coordinates.at(-1)[1], 48);
record.add(7100, 0);
assert.equal(record.points().scale, 2);
assert.ok(record.samples.every((s) => s.time >= 1100));
record.clear();
assert.deepEqual(record.points().coordinates, [
  [0, 48],
  [600, 48],
]);
console.log('Hand-crank direction, speed and six-second voltage record passed.');

for (const degree of [30, 90, 150, 220, 270, 340]) {
  const angle = degree * Math.PI / 180;
  const delta = 0.003;
  const forward = currentTravel(angle - delta, angle + delta);
  assert.equal(Math.sign(forward), Math.sign(sampleGenerator(angle, 1).current));
  close(currentTravel(angle + delta, angle - delta), -forward);
  close(currentTravel(angle - delta, angle + delta, true, -1), -forward);
  close(currentTravel(angle - delta, angle + delta, false), 0);
  close(currentTravel(angle, angle), 0);
  close(currentTravel(angle + Math.PI - delta, angle + Math.PI + delta), -forward);
}
close(currentTravel(0, Math.PI * 2), 0);
close(currentTravel(2 * Math.PI - .03, .02), currentTravel(-.03, .02));
console.log('Circuit dot travel passed for AC half cycles, reversal, zero, open circuit and phase wrapping.');
