import assert from "node:assert/strict";
import "../model.js";
import "../builder-model.js";

const { create, act, read, catalog } = globalThis.BuilderModel;
const add = (state, kind, branch = null) => act(state, { type: "add", kind, branch, x: 200, y: 300 });
const breaker = (state, id) => act(state, { type: "breaker", id });
const lastId = state => state.devices.at(-1).id;
const example = create();
assert.equal(read(example).power, 3140);
assert.equal(read(example).branches.socket.current, 1860 / 220);
const lamps = example.devices.filter(device => device.kind === "lamp");
assert.equal(lamps.length, 2);
for (const lamp of lamps) {
  const other = lamps.find(device => device.id !== lamp.id);
  const reading = read(act(example, { type: "toggle", id: lamp.id }));
  assert.equal(reading.power, 3100);
  assert.equal(reading.active[lamp.id], false);
  assert.equal(reading.active[other.id], true);
}

const empty = create("empty");
for (const kind of Object.keys(catalog).filter(kind => catalog[kind].group === "appliance")) {
  const loose = add(empty, kind);
  const id = lastId(loose);
  assert.equal(read(loose).power, 0);
  assert.equal(read(loose).active[id], false);
  const connected = act(loose, { type: "connect", id, branch: "ac" });
  assert.equal(read(connected).power, catalog[kind].watts);
  assert.equal(read(connected).active[id], true);
  const moved = act(connected, { type: "move", id, x: -17, y: 900 });
  assert.deepEqual(read(moved), read(connected));
  assert.equal(moved.devices[0].x, -17);
  assert.equal(moved.devices[0].y, 900);
  assert.equal(connected.devices[0].x, 200);
  const rerouted = act(moved, { type: "connect", id, branch: "lighting" });
  assert.equal(read(rerouted).branches.ac.power, 0);
  assert.equal(read(rerouted).branches.lighting.power, catalog[kind].watts);
  assert.equal(read(act(rerouted, { type: "toggle", id })).power, 0);
  assert.equal(read(act(rerouted, { type: "connect", id, branch: null })).power, 0);
  assert.equal(read(act(rerouted, { type: "remove", id })).power, 0);
}
assert.deepEqual(empty.devices, []);
assert.equal(act(empty, { type: "add", kind: "__proto__", x: 2, y: 4 }), empty);
assert.equal(act(empty, { type: "add", kind: "fan", x: NaN, y: 300 }), empty);
assert.equal(act(example, { type: "connect", id: lastId(example), branch: "main" }), example);

// At exactly the example 10 A rating the lighting branch stays closed.
let limit = add(empty, "heater", "lighting");
for (let i = 0; i < 10; i++) limit = add(limit, "lamp", "lighting");
assert.equal(read(limit).branches.lighting.current, 10);
const overload = add(limit, "lamp", "lighting");
assert.equal(overload.trips.lighting, "overload");
assert.equal(overload.lastTrip.current, 2240 / 220);
assert.equal(read(overload).power, 0);
assert.equal(breaker(overload, "lighting").breakers.lighting, false);
const reduced = act(overload, { type: "remove", id: lastId(overload) });
assert.equal(reduced.trips.lighting, "overload");
assert.equal(read(reduced).power, 0);
assert.equal(read(breaker(reduced, "lighting")).power, 2200);
assert.notEqual(lastId(add(reduced, "tv")), lastId(overload));

// Two independently movable instances of one appliance can overload a branch.
const extraKettle = add(example, "kettle");
const id = lastId(extraKettle);
const branchTrip = act(extraKettle, { type: "connect", id, branch: "socket" });
assert.equal(branchTrip.trips.socket, "overload");
assert.equal(read(branchTrip).power, 1280);
assert.equal(branchTrip.trips.main, null);
assert.equal(read(example).power, 3140);
const split = act(branchTrip, { type: "connect", id, branch: "ac" });
assert.equal(split.breakers.socket, false);
assert.equal(read(split).branches.ac.power, 3000);
assert.equal(read(breaker(split, "socket")).power, 4940);

// Upstream overload without exceeding any downstream breaker's rating.
let balanced = add(empty, "heater", "lighting");
balanced = add(balanced, "heater", "socket");
for (let i = 0; i < 3; i++) balanced = add(balanced, "tv", "socket");
for (const kind of ["heater", "ac", "lamp", "lamp"]) balanced = add(balanced, kind, "ac");
assert.equal(read(balanced).current, 32);
const mainTrip = add(balanced, "lamp", "lighting");
assert.equal(mainTrip.trips.main, "overload");
assert.equal(mainTrip.lastTrip.current, 7080 / 220);
assert.equal(read(mainTrip).power, 0);
assert.equal(read(mainTrip).voltage, 220);
assert.equal(breaker(mainTrip, "main").breakers.main, false);
const mainReduced = act(mainTrip, { type: "toggle", id: lastId(mainTrip) });
assert.equal(read(breaker(mainReduced, "main")).power, 7040);

// On turning mains back on the branch operates first in this idealized model.
const off = breaker(balanced, "main");
const withExtraHeater = add(off, "heater", "socket");
const energized = breaker(withExtraHeater, "main");
assert.equal(energized.lastTrip.branch, "socket");
assert.equal(energized.breakers.main, true);
assert.equal(read(energized).power, 4880);

const wire = (s,id,line,source) => act(s,{type:"wire",id,line,source});
const tripTest = (s,id) => act(s,{type:"test",id});
const toggle = (s,id) => act(s,{type:"toggle",id});
const remove = (s,id) => act(s,{type:"remove",id});

// Disconnecting the protective conductor leaves a healthy metal appliance running.
// The PE terminal stays connected to earth after the mains opens.
let board = add(empty,"kettle","socket");
const kettle = lastId(board);
assert.equal(read(board).grounded[kettle],true);
assert.equal(read(breaker(board,"main")).grounded[kettle],true);
const noPE = wire(board,kettle,"PE",null);
assert.equal(read(noPE).grounded[kettle],false);
assert.equal(read(noPE).power,1800);
board = add(noPE,"earth");
const earth = lastId(board);
board = wire(board,kettle,"PE",earth);
assert.equal(read(board).grounded[kettle],true);
assert.equal(read(remove(board,earth)).grounded[kettle],false);
for (const line of ["L","N"]) assert.equal(read(wire(board,kettle,line,null)).power,0);
assert.equal(wire(board,kettle,"L","lighting"),board);
assert.equal(wire(board,kettle,"L",earth),board);

let lights = add(empty,"switch","lighting");
const lampSwitch = lastId(lights);
lights = add(lights,"lamp","lighting");
const first = lastId(lights);
lights = wire(lights,first,"L",lampSwitch);
lights = add(lights,"lamp","lighting");
assert.equal(read(lights).power,80);
assert.equal(read(toggle(lights,lampSwitch)).power,40);
assert.equal(read(remove(lights,lampSwitch)).power,40);
assert.equal(wire(lights,first,"N",lampSwitch),lights);
assert.equal(wire(lights,first,"PE","lighting"),lights);

// Follow all three separate bus and receptacle channels. A single open neutral
// at the upstream bus removes operating power but preserves protective earth.
let chain = add(empty,"meter","ac");
const meter = lastId(chain);
chain = add(chain,"bus","ac");
const bus = lastId(chain);
for (const line of ["L","N"]) chain = wire(chain,bus,line,meter);
chain = add(chain,"outlet");
const outlet = lastId(chain);
for (const line of ["L","N","PE"]) chain = wire(chain,outlet,line,bus);
chain = add(chain,"ac");
const aircon = lastId(chain);
for (const line of ["L","N","PE"]) chain = wire(chain,aircon,line,outlet);
assert.equal(read(chain).power,1200);
assert.equal(read(chain).grounded[aircon],true);
assert.equal(read(chain).devicePower[meter],1200);
const advance = (s,seconds=60) => act(s,{type:"advance",seconds});
const afterMinute = advance(chain);
assert.equal(afterMinute.devices.find(d=>d.id===meter).energyKWh,0.02);
assert.equal(advance(afterMinute).devices.find(d=>d.id===meter).energyKWh,0.04);
const offMeter = breaker(afterMinute,"main");
assert.equal(advance(offMeter),offMeter);
assert.equal(advance(afterMinute,-60),afterMinute);
assert.equal(read(chain).branchOf[aircon],"ac");
const openBus = wire(chain,bus,"N",null);
assert.equal(read(openBus).power,0);
assert.equal(read(openBus).grounded[aircon],true);
assert.equal(wire(chain,bus,"L",outlet),chain);
assert.equal(wire(chain,meter,"L",bus),chain);
assert.equal(wire(openBus,meter,"L","socket"),openBus);
const disconnectedChain = remove(chain,bus);
assert.deepEqual(disconnectedChain.devices.find(d=>d.id===outlet).inputs,{});
assert.equal(read(disconnectedChain).power,0);

let splitL = add(empty,"junction","lighting");
const node = lastId(splitL);
for (let i=0; i<2; i++) {
  splitL=add(splitL,"lamp","lighting");
  splitL=wire(splitL,lastId(splitL),"L",node);
}
assert.equal(read(splitL).deviceCurrent[node],80/220);
assert.equal(read(wire(splitL,node,"L",null)).power,0);

let protectedLoad = add(empty,"rcd","socket");
const rcd = lastId(protectedLoad);
protectedLoad = add(protectedLoad,"kettle","socket");
const protectedKettle = lastId(protectedLoad);
// Wire while isolated, then energize the balanced working circuit.
protectedLoad = breaker(protectedLoad,"socket");
protectedLoad = wire(protectedLoad,protectedKettle,"L",rcd);
protectedLoad = wire(protectedLoad,protectedKettle,"N",rcd);
assert.equal(tripTest(protectedLoad,rcd),protectedLoad);
protectedLoad = breaker(protectedLoad,"socket");
assert.equal(read(protectedLoad).residualMa[rcd],0);
assert.equal(read(protectedLoad).devicePower[rcd],1800);
const tested = tripTest(protectedLoad,rcd);
assert.equal(tested.lastTrip.reason,"test");
assert.equal(tested.lastTrip.deviceId,rcd);
assert.equal(read(tested).power,0);
assert.equal(read(toggle(tested,rcd)).power,1800);
const bypass = wire(protectedLoad,protectedKettle,"N","socket");
assert.equal(bypass.lastTrip.reason,"leak");
assert.equal(bypass.lastTrip.leakage,1800*1000/220);
assert.equal(bypass.breakers.socket,true);
assert.equal(read(bypass).power,0);
assert.equal(toggle(bypass,rcd).devices.find(d=>d.id===rcd).trip,"leak");
assert.equal(read(toggle(wire(bypass,protectedKettle,"N",rcd),rcd)).power,1800);

let modules = add(empty,"breaker","ac");
const auxiliary = lastId(modules);
for (const kind of ["heater","ac"]) {
  modules = add(modules,kind);
  const loadId = lastId(modules);
  modules = wire(modules,loadId,"N",auxiliary);
  modules = wire(modules,loadId,"L",auxiliary);
}
assert.equal(modules.lastTrip.reason,"overload");
assert.equal(modules.lastTrip.deviceId,auxiliary);
assert.equal(modules.lastTrip.current,3000/220);
assert.equal(modules.breakers.ac,true);
assert.equal(read(modules).power,0);
assert.equal(read(toggle(remove(modules,lastId(modules)),auxiliary)).power,1800);
console.log("自由搭建：逐线连接、断线、接地、串联开关、表计与插座、漏保与各级过载保护通过。");
