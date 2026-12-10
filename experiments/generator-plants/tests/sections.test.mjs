import assert from 'node:assert/strict';
import { Box3, Vector3 } from 'three';
import { createLandscape, disposePlant } from '../plants.js';
import { majorSites } from '../sites-major.js';
import { otherSites } from '../sites-other.js';
import { renewableSites } from '../sites-renewable.js';

// A change of view must reveal equipment in the existing assembly, preserving
// its world coordinates, operating phase and original exterior materials.
const sites = { ...majorSites, ...otherSites, ...renewableSites };
const requested = process.argv.slice(2);
for (const [id, site] of Object.entries(sites)) {
  if (requested.length && !requested.includes(id)) continue;
  const model = createLandscape(site.build);
  assert.ok(site.interiorParts?.length >= 2, id + ' lacks interior observations');
  const internals = [], skins = new Map();
  model.group.traverse(node => {
    if (node.userData.sectionLayer === 'inside') internals.push(node);
    if (node.material) skins.set(node, node.material);
  });
  assert.ok(internals.length, id + ' lacks interior geometry');
  assert.ok(internals.every(node => !node.visible));
  model.update(1.2);
  model.group.updateMatrixWorld(true);
  const poses = internals.map(node => node.matrixWorld.clone());
  model.setCutaway(true);
  model.group.updateMatrixWorld(true);
  assert.ok(internals.every((node, i) => node.visible && node.matrixWorld.equals(poses[i])));
  assert.ok([...skins].some(([node, solid]) => node.material !== solid &&
    node.material.transparent && !node.material.depthWrite && node.userData.pickThrough),
    id + ' lacks a pick-through envelope');
  for (const part of site.interiorParts) {
    const anchor = model.anchors[part.id];
    assert.ok(anchor && part.name && part.role && part.detail, id + ' / ' + part.id);
    const group = model.group.children.find(node => node.userData.part === part.id);
    assert.ok(group, id + ' / missing geometry for ' + part.id);
    const bounds = new Box3().setFromObject(group);
    assert.ok(!bounds.isEmpty() && Number.isFinite(bounds.getSize(new Vector3()).length()));
  }
  model.setCutaway(false);
  assert.ok(internals.every(node => !node.visible));
  for (const [node, solid] of skins) assert.equal(node.material, solid);
  disposePlant(model);
  console.log(id, site.interiorParts.length + ' in-place components');
}
