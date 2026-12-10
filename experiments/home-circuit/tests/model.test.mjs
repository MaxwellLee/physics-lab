import assert from "node:assert/strict";
import "../model.js";

const { create, read, act, probe } = globalThis.HomeCircuit;
const normal = create();
assert.equal(read(normal).power, 3140);
assert.equal(read(normal).current, 3140 / 220);
assert.equal(read(normal).branches.socket.power, 1860);
const oneLampOff = act(normal, "toggleLoad", "lamp1");
assert.equal(read(oneLampOff).power, 3100);
assert.equal(read(oneLampOff).active.lamp2, true);
assert.equal(probe(oneLampOff, "lamp1-L").live, false);
assert.equal(probe(normal, "lamp1-L").live, true);

for (const branch of ["lighting", "socket", "ac"]) {
  const off = read(act(normal, "toggleBreaker", branch));
  assert.equal(off.branches[branch].power, 0);
  assert.equal(off.power, 3140 - read(normal).branches[branch].power);
}
const mainOff = act(normal, "toggleBreaker", "main");
assert.equal(read(mainOff).power, 0);
assert.equal(read(mainOff).voltage, 220);
assert.equal(probe(mainOff, "supply-L").live, true);
assert.equal(probe(mainOff, "socket-L").live, false);
assert.deepEqual(act(mainOff, "toggleBreaker", "main"), normal);

const openLamp = create("lamp-open");
assert.equal(create("overload").lastTrip.current, 3660 / 220);
assert.equal(create("leak").lastTrip.leakage, 60);
assert.equal(read(openLamp).active.lamp1, false);
assert.equal(read(openLamp).active.lamp2, true);
assert.equal(probe(openLamp, "lamp1-L").live, true);
assert.equal(read(act(openLamp, "repair")).power, 3140);

for (const [scenario, branch] of [["short", "lighting"], ["leak", "socket"], ["overload", "socket"]]) {
  const tripped = create(scenario);
  assert.equal(tripped.trips[branch], scenario);
  assert.equal(read(tripped).branches[branch].current, 0);
  assert.equal(read(tripped).leakage, 0);
  assert.equal(read(tripped).active.ac, true);
  assert.deepEqual(act(tripped, "toggleBreaker", branch), tripped);
  const repaired = act(tripped, "repair");
  assert.equal(repaired.breakers[branch], false);
  assert.equal(repaired.trips[branch], scenario);
  const restored = act(repaired, "toggleBreaker", branch);
  assert.equal(restored.trips[branch], null);
  assert.equal(read(restored).power, 3140);
  const upstreamOff = act(tripped, "toggleBreaker", "main");
  const branchClosed = act(upstreamOff, "toggleBreaker", branch);
  assert.equal(branchClosed.breakers[branch], true);
  assert.equal(act(branchClosed, "toggleBreaker", "main").trips[branch], scenario);
}
for (const scenario of ["overload", "leak"]) {
  const reduced = act(create(scenario), "toggleLoad", "kettle");
  const reset = act(reduced, "toggleBreaker", "socket");
  assert.equal(reset.breakers.socket, true);
  assert.equal(read(reset).branches.socket.power, scenario === "overload" ? 1860 : 60);
  assert.equal(act(reset, "toggleLoad", "kettle").trips.socket, scenario);
}
const neutralOpen = create("neutral-open");
assert.equal(read(neutralOpen).branches.lighting.power, 0);
assert.equal(read(neutralOpen).active.fan, true);
assert.equal(probe(neutralOpen, "lighting-N").live, true);
const oneConnected = act(neutralOpen, "toggleLoad", "lamp1");
assert.equal(probe(oneConnected, "lamp1-L").live, true);
assert.equal(probe(oneConnected, "lighting-N").live, true);
const noneConnected = act(oneConnected, "toggleLoad", "lamp2");
assert.equal(probe(noneConnected, "lighting-N").live, false);
assert.equal(probe(act(neutralOpen, "toggleBreaker", "lighting"), "lighting-N").live, false);
assert.equal(probe(neutralOpen, "supply-N").live, false);
assert.equal(probe(neutralOpen, "PE").live, false);
assert.equal(read(act(neutralOpen, "repair")).power, 3140);
console.log("家庭电路：六个场景、并联控制、排故重合闸和测电笔测点均通过。");
