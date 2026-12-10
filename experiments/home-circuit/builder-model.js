(() => {
  "use strict";

  const {ratings, watts, heaterWatts} = globalThis.HomeCircuit;
  const voltage = 220;
  const two = ["L", "N"];
  const three = ["L", "N", "PE"];
  const branches = ["socket", "ac", "lighting"];
  const branchNames = {socket:"插座支路", ac:"空调支路", lighting:"照明支路", main:"总开关"};

  function load(name, power, inputs) {
    return {name, watts:power, group:"appliance", inputs, outputs:[], switchable:true,
      description:inputs.includes("PE") ? "L、N 接入工作回路，PE 接金属外壳。" : "本例为两线用电器，通过 L、N 接入工作回路。"};
  }
  function part(name, group, inputs, outputs, description, switchable = false) {
    return {name, group, inputs, outputs, description, switchable, watts:0};
  }
  const catalog = {
    lamp:load("照明灯", watts.lamp1, two),
    fan:load("电风扇", watts.fan, three),
    tv:load("电视机", 120, two),
    kettle:load("电热水壶", watts.kettle, three),
    ac:load("空调", watts.ac, three),
    heater:load("电暖器", heaterWatts, three),
    meter:part("电能表", "protection", two, two, "将电能表串接在负载上游。模拟用电一段时间，表的示数按实际用电功率累计，单位为 kW·h。"),
    breaker:part("空气开关", "protection", two, two, "本例为 10 A 双极断路器。相线过载后跳闸，分闸时同时断开 L、N。",true),
    rcd:part("漏电保护器", "protection", two, two, "本例兼有 10 A 过流保护。L、N 电流之差达到 30 mA 时跳闸，试验按钮模拟电流不平衡。",true),
    earth:part("接地体", "protection", [], ["PE"], "提供保护接地连接。保护线接至金属外壳，与各开关独立。"),
    bus:part("三线母线槽", "connector", three, three, "L、N、PE 三根母线彼此绝缘，各自可向多条支线配电。"),
    junction:part("分线端子", "connector", ["L"], ["L"], "本例端子用于分接相线，多条输出支线连接同一电气节点。"),
    switch:part("灯开关", "connector", ["L"], ["L"], "串接在相线与灯之间，控制输出端的相线。",true),
    outlet:part("三孔插座", "connector", three, three, "面对插座，左孔接 N，右孔接 L，上孔接 PE。输出端对应插头的三个触点。"),
  };
  const layouts = [
    ["fan","socket",110], ["kettle","socket",292], ["ac","ac",508],
    ["lamp","lighting",735], ["lamp","lighting",904],
  ];

  function directInputs(kind, branch) {
    if (!branch) return {};
    return Object.fromEntries(catalog[kind].inputs.map(line => [line,branch]));
  }
  function create(template = "example") {
    if (template !== "empty" && template !== "example") throw new RangeError("未知搭建模板");
    const devices = template === "empty" ? [] : layouts.map(([kind,branch,x], i) => ({
      id:"device-" + (i+1), kind, x, y:355, branch, inputs:directInputs(kind,branch), on:true, trip:null
    }));
    return {
      devices, nextId:devices.length+1,
      breakers:{main:true, socket:true, ac:true, lighting:true},
      trips:{main:null, socket:null, ac:null, lighting:null}, lastTrip:null,
    };
  }

  function inputMap(device) {
    // Accept snapshots from the earlier whole-cable builder.
    return device.inputs || directInputs(device.kind,device.branch);
  }
  function indexDevices(state) {
    return new Map(state.devices.map(d => [d.id,d]));
  }

  // Follow a conductor through matching terminals, including the parts it traverses.
  // Keep the physical route when a contact opens, but mark it as de-energized.
  function trace(state, devices, source, line) {
    const path = [];
    const visited = new Set();
    let closed = true;
    while (devices.has(source)) {
      const part = devices.get(source);
      if (visited.has(source) || !catalog[part.kind].outputs.includes(line)) break;
      path.push(source);
      visited.add(source);
      if (part.kind === "earth") return {root:"earth", live:line==="PE", path};
      if (catalog[part.kind].switchable && !part.on) closed = false;
      source = inputMap(part)[line];
    }
    if (!branches.includes(source)) return {root:null,live:false,path};
    const fed = state.breakers.main && (state.breakers[source] || (source === "lighting" && line === "N"));
    return {root:source,live:line==="PE" || (closed && fed),path};
  }

  function read(state) {
    const devices = indexDevices(state);
    const active = {}, grounded = {}, branchOf = {}, devicePower = {}, returnPower = {}, deviceCurrent = {}, residualMa = {};
    const readings = Object.fromEntries(branches.map(b => [b,{power:0,current:0}]));
    let power = 0;
    for (const device of state.devices) {
      devicePower[device.id] = 0;
      returnPower[device.id] = 0;
    }
    for (const device of state.devices) {
      const spec = catalog[device.kind];
      const inputs = inputMap(device);
      const phase = trace(state,devices,inputs.L,"L");
      const neutral = trace(state,devices,inputs.N,"N");
      branchOf[device.id] = phase.root;
      grounded[device.id] = device.kind === "earth" || (spec.inputs.includes("PE") && trace(state,devices,inputs.PE,"PE").live);
      const supplied = phase.live && (!spec.inputs.includes("N") || (neutral.live && neutral.root === phase.root));
      active[device.id] = device.kind === "earth" || (supplied && (!spec.switchable || device.on));
      if (spec.group !== "appliance" || !active[device.id]) continue;
      power += spec.watts;
      readings[phase.root].power += spec.watts;
      devicePower[device.id] = spec.watts;
      for (const upstream of phase.path) devicePower[upstream] += spec.watts;
      for (const upstream of neutral.path) returnPower[upstream] += spec.watts;
    }
    for (const b of branches) readings[b].current = readings[b].power / voltage;
    for (const device of state.devices) {
      deviceCurrent[device.id] = devicePower[device.id] / voltage;
      residualMa[device.id] = Math.abs(devicePower[device.id] - returnPower[device.id]) * 1000 / voltage;
    }
    return {voltage,power,current:power/voltage,active,grounded,branchOf,devicePower,deviceCurrent,residualMa,branches:readings};
  }

  function protectiveDepth(state, device, devices) {
    return trace(state,devices,inputMap(device).L,"L").path.length;
  }
  function tripModule(state, device, reason, reading) {
    const current = reading.deviceCurrent[device.id];
    return {...state,
      devices:state.devices.map(d => d.id === device.id ? {...d,on:false,trip:reason} : d),
      lastTrip:{branch:reading.branchOf[device.id],deviceId:device.id,kind:device.kind,reason,current,
        power:reading.devicePower[device.id],rating:10,leakage:reason==="test" ? 30 : reading.residualMa[device.id]},
    };
  }

  function protect(state) {
    if (!state.breakers.main) return state;
    let result = state;
    let reading = read(result);
    const deviceMap = indexDevices(state);
    const protective = state.devices.filter(d => d.on && (d.kind === "breaker" || d.kind === "rcd"));
    // Ideal selective coordination: an overloaded downstream device opens before its feeder.
    protective.sort((a,b) => protectiveDepth(state,b,deviceMap)-protectiveDepth(state,a,deviceMap));
    for (const device of protective) {
      const residual = device.kind === "rcd" && reading.residualMa[device.id] >= 30;
      const overload = reading.deviceCurrent[device.id] > 10;
      if (residual || overload) {
        result = tripModule(result,device,residual ? "leak" : "overload",reading);
        reading = read(result);
      }
    }
    let remaining = reading.power;
    for (const branch of [...branches,"main"]) {
      const power = branch === "main" ? remaining : reading.branches[branch].power;
      if (power <= ratings[branch]*voltage) continue;
      remaining -= power;
      result = {...result,
        breakers:{...result.breakers,[branch]:false}, trips:{...result.trips,[branch]:"overload"},
        lastTrip:{branch,reason:"overload",power,current:power/voltage,rating:ratings[branch]},
      };
    }
    return result;
  }

  function position(x,y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    return {x,y};
  }

  function withInputs(device, inputs) {
    const lines = catalog[device.kind].inputs;
    const first = lines.length && inputs[lines[0]];
    const branch = branches.includes(first) && lines.every(line => inputs[line] === first) ? first : null;
    return {...device,inputs,branch};
  }

  function editWiring(state, device, inputs) {
    const index = indexDevices(state);
    const changed = withInputs(device,inputs);
    index.set(changed.id,changed);
    for (const item of index.values()) {
      const pins = inputMap(item);
      if (!pins.L || !pins.N) continue;
      const phase = trace(state,index,pins.L,"L").root;
      const neutral = trace(state,index,pins.N,"N").root;
      if (phase && neutral && phase !== neutral) return {error:"相线与中性线应来自同一支路，请先断开原连接。"};
    }
    return {device:changed};
  }
  function checkWire(state,id,line,source) {
    const index = indexDevices(state);
    const device = index.get(id);
    if (!device || !catalog[device.kind].inputs.includes(line)) return {error:"请选中与导线对应的输入端。"};
    if (source !== null) {
      const upstream = index.get(source);
      if (!branches.includes(source) && (!upstream || !catalog[upstream.kind].outputs.includes(line))) {
        return {error:"请连接同线别的输出端和输入端。"};
      }
      if (source === id || trace(state,index,source,line).path.includes(id)) return {error:"这会形成回接，请选择上游的输出端。"};
    }
    const inputs = {...inputMap(device)};
    if (source === null) delete inputs[line];
    else inputs[line] = source;
    return editWiring(state,device,inputs);
  }
  function wireError(state,id,line,source) {
    return checkWire(state,id,line,source).error || "";
  }
  function act(state,action) {
    if (!action) return state;
    const {type,kind,id} = action;
    if (type === "advance") {
      if (!Number.isFinite(action.seconds) || action.seconds <= 0) return state;
      const reading = read(state);
      let measured = false;
      const devices = state.devices.map(d => {
        if (d.kind !== "meter" || !reading.active[d.id] || !reading.devicePower[d.id]) return d;
        const energyKWh = (d.energyKWh || 0) + reading.devicePower[d.id] * action.seconds / 3600000;
        if (!Number.isFinite(energyKWh)) return d;
        measured = true;
        return {...d,energyKWh};
      });
      return measured ? {...state,devices} : state;
    }
    if (type === "breaker") {
      if (!Object.hasOwn(ratings,id)) return state;
      return protect({...state,breakers:{...state.breakers,[id]:!state.breakers[id]},trips:{...state.trips,[id]:null}});
    }
    if (type === "add") {
      const branch = action.branch ?? null;
      const point = position(action.x,action.y);
      if (!point || !Object.hasOwn(catalog,kind) || (branch !== null && !branches.includes(branch))) return state;
      const device = withInputs({...point,id:"device-"+state.nextId,kind,on:true,trip:null},directInputs(kind,branch));
      if (kind === "meter") device.energyKWh = 0;
      return protect({...state,nextId:state.nextId+1,devices:[...state.devices,device]});
    }
    const index = state.devices.findIndex(d => d.id === id);
    if (index < 0) return state;
    const device = state.devices[index];
    if (type === "remove") {
      const devices = state.devices.filter(d => d.id !== id).map(d => {
        const wires = Object.entries(inputMap(d));
        if (!wires.some(([,source]) => source === id)) return d;
        return withInputs(d,Object.fromEntries(wires.filter(([,source]) => source !== id)));
      });
      return protect({...state,devices});
    }
    let next;
    if (type === "move") {
      const point = position(action.x,action.y);
      if (!point || (point.x===device.x && point.y===device.y)) return state;
      next = {...device,...point};
    } else if (type === "wire") {
      const {error,device:changed} = checkWire(state,id,action.line,action.source);
      if (error || inputMap(device)[action.line] === changed.inputs[action.line]) return state;
      next = changed;
    } else if (type === "connect") {
      if (action.branch !== null && !branches.includes(action.branch)) return state;
      const inputs = directInputs(device.kind,action.branch);
      if (catalog[device.kind].inputs.every(line => inputs[line]===inputMap(device)[line])) return state;
      const change = editWiring(state,device,inputs);
      if (change.error) return state;
      next = change.device;
    } else if (type === "toggle" && catalog[device.kind].switchable) {
      next = {...device,on:!device.on,trip:null};
    } else if (type === "test" && device.kind === "rcd" && device.on) {
      const reading = read(state);
      if (!reading.active[id]) return state;
      return tripModule(state,device,"test",reading);
    } else return state;
    const devices = state.devices.slice();
    devices[index] = next;
    const changed = {...state,devices};
    return type === "move" ? changed : protect(changed);
  }

  globalThis.BuilderModel = {create,act,read,wireError,catalog,branches,branchNames,ratings,inputMap};
})();
