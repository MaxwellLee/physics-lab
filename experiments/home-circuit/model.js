(() => {
  "use strict";

  const voltage = 220;
  const watts = { lamp1: 40, lamp2: 40, fan: 60, kettle: 1800, ac: 1200 };
  const branchLoads = { lighting: ["lamp1", "lamp2"], socket: ["fan", "kettle"], ac: ["ac"] };
  const ratings = { main: 32, lighting: 10, socket: 10, ac: 16 };
  const faults = ["lamp-open", "short", "overload", "leak", "neutral-open"];
  const heaterWatts = 1800;
  const leakageMilliamps = 60;
  const residualRating = 30;

  function create(scenario = "normal") {
    if (scenario !== "normal" && !faults.includes(scenario)) throw new RangeError("未知实验场景");
    return protect({
      scenario,
      fault: scenario === "normal" ? null : scenario,
      loads: { lamp1: true, lamp2: true, fan: true, kettle: true, ac: true },
      breakers: { main: true, lighting: true, socket: true, ac: true },
      trips: { main: null, lighting: null, socket: null, ac: null },
      lastTrip: null,
    });
  }

  function read(state) {
    const active = {};
    const branches = {};
    let power = 0;
    for (const [branch, loads] of Object.entries(branchLoads)) {
      const closed = state.breakers[branch];
      const energized = closed && state.breakers.main;
      let branchPower = 0;
      for (const load of loads) {
        const brokenReturn = branch === "lighting" && state.fault === "neutral-open";
        const brokenFilament = load === "lamp1" && state.fault === "lamp-open";
        active[load] = energized && state.loads[load] && !brokenReturn && !brokenFilament;
        if (active[load]) branchPower += watts[load];
      }
      if (branch === "socket" && energized && state.fault === "overload") branchPower += heaterWatts;
      const reason = state.trips[branch];
      branches[branch] = { closed, energized, tripped: Boolean(reason), reason, current: branchPower / voltage, power: branchPower };
      power += branchPower;
    }
    // All reported readings describe the settled state after protective operation.
    const leakage = state.fault === "leak" && active.kettle ? leakageMilliamps : 0;
    return { voltage, power, current: power / voltage, leakage, active, branches };
  }

  function protect(state) {
    if (!state.breakers.main) return state;
    const { branches, leakage } = read(state);
    let branch;
    let reason;
    if (branches.lighting.energized && state.fault === "short") {
      branch = "lighting";
      reason = "short";
    } else if (leakage >= residualRating) {
      branch = "socket";
      reason = "leak";
    } else if (branches.socket.current > ratings.socket) {
      // The virtual overload scene compresses the thermal trip delay.
      branch = "socket";
      reason = "overload";
    }
    if (branch) {
      state.lastTrip = { branch, reason, current: branches[branch].current, leakage };
      state.breakers[branch] = false;
      state.trips[branch] = reason;
    }
    return state;
  }

  function act(previous, action, id) {
    const state = { ...previous, loads: { ...previous.loads }, breakers: { ...previous.breakers }, trips: { ...previous.trips } };
    if (action === "toggleLoad" && Object.hasOwn(watts, id)) {
      state.loads[id] = !state.loads[id];
    } else if (action === "toggleBreaker" && Object.hasOwn(ratings, id)) {
      state.breakers[id] = !state.breakers[id];
      state.trips[id] = null;
    } else if (action === "repair") {
      state.fault = null;
    } else {
      return previous;
    }
    return protect(state);
  }

  function probe(state, point) {
    const lightingFed = state.breakers.main && state.breakers.lighting;
    const returnAtLinePotential = state.fault === "neutral-open" && lightingFed && (state.loads.lamp1 || state.loads.lamp2);
    let live;
    if (point === "main-L") {
      live = state.breakers.main;
    } else if (point === "main-N") {
      live = false;
    } else if (point === "supply-L") {
      live = true;
    } else if (point === "supply-N" || point === "PE") {
      live = false;
    } else if (["lighting-L", "socket-L", "ac-L"].includes(point)) {
      live = state.breakers.main && state.breakers[point.split("-")[0]];
    } else if (point === "lamp1-L" || point === "lamp2-L") {
      live = returnAtLinePotential || (lightingFed && state.loads[point.split("-")[0]]);
    } else if (point === "lighting-N") {
      // A closed switch and intact filament pull the isolated downstream neutral
      // toward line potential even though the lamp has no operating current.
      live = returnAtLinePotential;
      if (live) return { live, text: "氖管发光。断点下游的中性线经已接通的灯丝与相线相连。" };
    } else if (point === "socket-N" || point === "ac-N") {
      live = false;
    } else {
      return { live: null, text: "请选择图中标记的测点。" };
    }
    return { live, text: live ? "氖管发光。此点相对大地有较高电压。" : "氖管不发光。在本模型中，此点对地电压未使氖管发光。" };
  }

  globalThis.HomeCircuit = { create, act, read, probe, watts, ratings, heaterWatts, leakageMilliamps, residualRating };
})();
