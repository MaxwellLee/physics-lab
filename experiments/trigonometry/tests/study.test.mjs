import test from 'node:test';
import assert from 'node:assert/strict';
import { cardsByKind, relatedExercises, studySteps } from '../study.js';
import { practice } from '../practice.js';
import { unitPoint } from '../model.js';

test('each ruler has two complete one-turn angle hunts and a route to formula practice', () => {
  for (const [kind, steps] of Object.entries(studySteps)) {
    assert.ok(steps.every((step) => step.kind === kind));
    assert.ok(steps.some((step) => step.activity === 'recall'));
    assert.ok(steps.some((step) => step.activity === 'practice'));
    const hunts = steps.filter((step) => step.activity === 'hunt');
    assert.equal(hunts.length, 2);
    for (const { target, expected } of hunts) {
      const found = [];
      for (let angle = 0; angle < 360; angle++) {
        const point = unitPoint(angle);
        const reading = { sin: point.y, cos: point.x, tan: point.tan }[kind];
        if (reading !== null && Math.abs(reading - target) < 1e-8) found.push(angle);
      }
      assert.deepEqual(found, expected);
    }
  }
});

test('each ruler gives access to all sixteen recall cards, with a prompt, hint and answer', () => {
  const titles = cardsByKind.sin.map((card) => card[0]).sort();
  assert.equal(new Set(titles).size, 16);
  for (const cards of Object.values(cardsByKind)) {
    assert.deepEqual(cards.map((card) => card[0]).sort(), titles);
    assert.ok(cards.every((card) => card.length === 4 && card.every((text) => text.trim())));
  }
  for (const [title, [kind, family, variant]] of Object.entries(relatedExercises)) {
    assert.ok(titles.includes(title));
    assert.ok(practice[kind][family].forms[variant].prompt);
  }
});
