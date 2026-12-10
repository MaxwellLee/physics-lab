(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const model = window.BuilderModel;
  const canvas = window.BuildCanvas;
  const typicalBranch = { lamp: "lighting", switch: "lighting", ac: "ac" };
  const templates = new Map();
  let template = "home";
  let pending = null;
  const startHint = "点一个出线端，再点同字母的进线端接线。点已有导线可拆线；滚轮缩放，拖动空白处平移。";
  let note = startHint;
  const camera = HomeViewport.attach({scroll:$("build-scroll"), drawing:$("build-drawing"),
    smaller:$("build-smaller"), larger:$("build-larger"), fit:$("build-fit"), scale:$("build-scale"), hint:$("build-pan-hint")});

  function partName(id) {
    if (model.branchNames[id]) return model.branchNames[id];
    const devices = workspace().state.devices;
    const device = devices.find(d => d.id === id);
    if (!device) return "";
    const same = devices.filter(d => d.kind === device.kind);
    return model.catalog[device.kind].name + (same.length > 1 ? " " + (same.indexOf(device)+1) : "");
  }

  function tripMessage(trip) {
    const name = trip.deviceId ? model.catalog[trip.kind].name : model.branchNames[trip.branch];
    if (trip.reason === "test") return name + "试验跳闸。可合闸复位。";
    if (trip.reason === "leak") return name + "检测到相线与中性线的电流差约 " + trip.leakage.toFixed(0) + " mA，已跳闸。";
    return name + "过载跳闸，动作前 " + trip.current.toFixed(2) + " A，额定 " + trip.rating + " A。";
  }

  function workspace() {
    if (!templates.has(template)) {
      const initial = model.create(template === "home" ? "example" : "empty");
      templates.set(template, {
        state: initial, initial,
        selected: null,
        history: []
      });
    }
    return templates.get(template);
  }

  const tripNote = document.createElement("p");
  tripNote.className = "build-trip";
  tripNote.hidden = true;
  $("build-watts").closest("section").append(tripNote);

  function recordUndo(draft) {
    draft.history.push({state: draft.state, selected: draft.selected});
    if (draft.history.length > 80) draft.history.shift();
  }

  function update(action, message) {
    const draft = workspace();
    const previous = draft.state;
    const state = model.act(previous, action);
    if (previous === state) {
      if (action.type === "test") note = "试验前请接通漏保的 L、N 进线并合闸。";
      if (action.type === "advance") note = "当前没有电能表记录到下游用电，累计电能保持原值。";
      if (action.type === "connect") note = "请先检查下游线路，工作回路的 L、N 应来自同一支路。";
      render();
      return;
    }
    recordUndo(draft);
    draft.state = state;
    if (action.type === "add") draft.selected = state.devices.at(-1).id;
    else if (action.type === "remove") draft.selected = null;
    else if (action.id && action.type !== "breaker") draft.selected = action.id;
    note = message || "";
    if (state.lastTrip && state.lastTrip !== previous.lastTrip) {
      note = tripMessage(state.lastTrip);
    }
    pending = null;
    render();
  }

  function connect(id, branch) {
    const device = workspace().state.devices.find(item => item.id === id);
    if (!device) return;
    pending = null;
    if (device.branch === branch && (branch || !Object.keys(model.inputMap(device)).length)) {
      note = branch ? "这个电器已接入" + model.branchNames[branch] + "。" : "这个电器的电源线已经断开。";
      render();
      return;
    }
    update({type:"connect", id, branch}, model.catalog[device.kind].name + (branch ? "已接入" + model.branchNames[branch] : "已断开连接") + "。");
  }

  function selectTerminal(pin) {
    const draft = workspace();
    if (!pin || !["in","out"].includes(pin.side)) return;
    if (pending?.id === pin.id && pending.line === pin.line && pending.side === pin.side) return cancelWiring();
    if (pending && pending.side !== pin.side) {
      if (pending.line !== pin.line) {
        note = "已选 " + pending.line + " 端。请选择另一元件的 " + pending.line + " 端。";
        render();
        return;
      }
      const input = pin.side === "in" ? pin : pending;
      const output = pin.side === "out" ? pin : pending;
      const error = model.wireError(draft.state, input.id, input.line, output.id);
      if (error) { note = error; render(); return; }
      update({type:"wire",id:input.id,line:input.line,source:output.id}, partName(output.id) + " → " + partName(input.id) + "，" + pin.line + " 已接通。");
      return;
    }
    pending = pin;
    draft.selected = model.branchNames[pin.id] ? null : pin.id;
    note = "已选" + partName(pin.id) + "的 " + pin.line + (pin.side === "out" ? " 出线端，请点同线别的进线端。" : " 进线端，请点同线别的出线端。");
    render();
  }

  function selectWire({id,line}) {
    pending = null;
    selectTerminal({id,line,side:"in"});
  }

  function unwire() {
    if (pending?.side !== "in") return;
    update({type:"wire",id:pending.id,line:pending.line,source:null}, "已拆下" + partName(pending.id) + "的 " + pending.line + " 导线。");
  }

  function select(id) {
    workspace().selected = id;
    pending = null;
    note = id ? "已选中" + partName(id) + "。拖动或用方向键移动，点击带字母的端子接线。" : "从元件库拖入或点击添加元件。";
    render();
  }

  function switchDevice(id) {
    const device = workspace().state.devices.find(item => item.id === id);
    if (device) update({type:"toggle", id}, partName(id) + (device.on ? "的开关已断开。" : "的开关已闭合。"));
  }

  function remove(id) {
    if (id) update({type:"remove", id}, "已移除元件和与它相连的导线，可撤销。");
  }

  function cancelWiring() {
    if (!pending) return;
    pending = null;
    note = "已取消改接。";
    render();
  }

  const canvasHandlers = {
    onSelect: select,
    onMove(id,x,y) {
      update({type:"move", id, x, y}, "元件已移动，导线随端子位置更新。");
    },
    onToggle: switchDevice,
    onBreaker(id) {
      const closing = !workspace().state.breakers[id];
      const roles = {
        main:"总开关控制全部分支。",
        socket:"教材插座支路的漏保兼有过载、短路保护。",
        ac:"教材图在这里画普通空开。现行新建住宅规范也要求空调插座回路具备剩余电流保护。",
        lighting:"本例照明支路由普通空气开关提供过载、短路保护。"
      };
      update({type:"breaker", id}, model.branchNames[id] + (closing ? "已合闸。" : "已断开。") + roles[id]);
    },
    onTerminal: selectTerminal,
    onWire: selectWire,
    onRemove: remove,
    onCancel: cancelWiring
  };

  function renderTerminals(device, spec) {
    const section = $("build-terminals");
    section.replaceChildren();
    for (const [side, pins] of [["in",spec.inputs],["out",spec.outputs]]) {
      if (!pins.length) continue;
      const row = document.createElement("div");
      row.className = "terminal-row";
      row.append(side === "in" ? "进线" : "出线");
      for (const line of pins) {
        const button = document.createElement("button");
        button.textContent = line;
        button.dataset.line = line;
        const source = model.inputMap(device)[line];
        button.title = side === "in" ? (source ? "来自" + partName(source) : "尚未接线") : "选择此出线端";
        button.setAttribute("aria-pressed",String(pending?.id === device.id && pending.line === line && pending.side === side));
        button.onclick = () => selectTerminal({id:device.id,line,side});
        row.append(button);
      }
      section.append(row);
    }
  }

  function render() {
    const {state, selected, history, initial} = workspace();
    const result = model.read(state);
    canvas.render($("build-drawing"), state, {...canvasHandlers, selected, pending});
    camera.refresh();
    $("build-count").textContent = state.devices.length + " 个元件";
    $("build-amps").textContent = result.current.toFixed(2);
    $("build-compact-amps").textContent = result.current.toFixed(2) + " A";
    $("build-compact-amps").setAttribute("aria-label","干路电流 " + result.current.toFixed(2) + " 安");
    $("build-watts").textContent = result.power.toLocaleString("zh-CN");
    const tripped = Object.keys(state.trips).find(key => state.trips[key]) || state.devices.find(d => d.trip)?.id;
    const status = $("build-status");
    status.className = "state-chip" + (tripped ? " fault" : state.breakers.main ? "" : " off");
    status.lastElementChild.textContent = tripped ? partName(tripped) + "跳闸" : state.breakers.main ? "总闸合闸" : "总闸断开";
    tripNote.hidden = !state.lastTrip;
    if (state.lastTrip) {
      tripNote.textContent = "上次动作：" + tripMessage(state.lastTrip);
    }
    $("build-undo").disabled = !history.length;
    $("build-reset").disabled = state === initial;
    $("build-note").textContent = note;
    const device = state.devices.find(item => item.id === selected);
    $("build-inspector").hidden = !device;
    $("build-selection-name").textContent = device ? partName(device.id) : "点选元件，查看接线";
    $("build-pending").hidden = !pending;
    if (pending) {
      const source = device && model.inputMap(device)[pending.line];
      $("build-wire-label").textContent = partName(pending.id) + " · " + pending.line + (pending.side === "in" ? " 进线" + (source ? " ← " + partName(source) : "未接") : " 出线");
      $("build-unwire").hidden = pending.side !== "in" || !source;
    }
    if (device) {
      const spec = model.catalog[device.kind];
      const running = result.active[device.id];
      const condition = running ? "正在工作" : !device.on ? "电器开关断开" : "工作回路未接通";
      const pe = spec.inputs.includes("PE") ? (result.grounded[device.id] ? " · 外壳已接保护线" : " · 保护线未接通") : "";
      $("build-selection-state").textContent = spec.watts ? spec.watts + " W · " + condition + pe : spec.description;
      if (device.kind === "meter") $("build-selection-state").textContent = "累计 " + (device.energyKWh || 0).toFixed(4) + " kW·h，当前下游功率 " + result.devicePower[device.id] + " W。";
      $("build-test").hidden = device.kind !== "rcd" && device.kind !== "meter";
      $("build-test").textContent = device.kind === "meter" ? "模拟用电 1 分钟" : "漏保试验";
      $("build-toggle").hidden = !spec.switchable;
      $("build-toggle").textContent = spec.watts ? (device.on ? "关电器" : "开电器") : (device.on ? "分闸" : "合闸");
      $("build-connection").closest("label").hidden = !spec.inputs.length;
      $("build-connection").value = device.branch || (Object.keys(model.inputMap(device)).length ? "custom" : "none");
      renderTerminals(device,spec);
    }
  }

  function undo() {
    const draft = workspace();
    const prior = draft.history.pop();
    if (!prior) return;
    draft.state = prior.state;
    draft.selected = prior.selected;
    pending = null;
    note = "已撤销上一步操作。";
    render();
  }

  // Clicking the palette also works on touchscreens and with a keyboard.
  function findSpace(branch) {
    const devices = workspace().state.devices;
    const view = camera.visibleBounds();
    const anchor = {socket:320, ac:570, lighting:820}[branch] || (view.left+view.right)/2;
    let best, bestScore = -Infinity;
    for (const v of [0.6,0.8,0.4,0.2]) {
      const y = view.top + v*(view.bottom-view.top);
      for (const u of [0.1,0.25,0.4,0.55,0.7,0.85,0.95]) {
        const x = view.left + u*(view.right-view.left);
        if (!canvas.placement(x,y)) continue;
        const gap = devices.reduce((min,d) => Math.min(min, Math.hypot((x-d.x)*0.85,y-d.y)), 155);
        const score = gap - Math.abs(x-anchor)*0.08;
        if (score > bestScore) { bestScore = score; best = {x,y}; }
      }
    }
    return best || {x:(view.left+view.right)/2,y:230};
  }

  function add(kind, at) {
    const route = $("build-route").value;
    const branch = route === "auto" ? (typicalBranch[kind] || "socket") : route === "none" ? null : route;
    const point = at || findSpace(branch);
    const name = model.catalog[kind].name;
    const message = branch && model.catalog[kind].inputs.length ? name + "已接入" + model.branchNames[branch] + "。" : name + "已放置，点击同字母的出线端和进线端接线。";
    update({type:"add", kind, branch, x:point.x, y:point.y}, message);
    if (!at) camera.revealPoint(point);
  }

  function populatePalette() {
    const groups = {};
    for (const [key,title] of [["protection","电源与保护"],["appliance","用电器"],["connector","连接件"]]) {
      const group = document.createElement("details");
      group.className = "palette-group";
      group.dataset.group = key;
      group.open = window.innerWidth > 740 || key === "appliance";
      const heading = document.createElement("summary");
      heading.textContent = title;
      groups[key] = document.createElement("div");
      groups[key].className = "palette-items";
      group.append(heading,groups[key]);
      $("build-palette").append(group);
    }
    const source = document.createElement("button");
    source.className = "build-item";
    source.disabled = true;
    source.title = "进户线已接入配电板";
    source.innerHTML = '<span class="build-preview">L/N</span><span><strong>进户线</strong><small>配电板自带</small></span>';
    groups.protection.append(source);
    const captions = {meter:"计量电能",breaker:"双极 · 10 A",rcd:"10 A / 30 mA",earth:"保护接地",bus:"L / N / PE",junction:"相线分接",switch:"控制相线",outlet:"左 N 右 L 上 PE"};
    for (const [kind,{name,watts,group,description}] of Object.entries(model.catalog)) {
      const button = document.createElement("button");
      button.className = "build-item";
      button.dataset.add = kind;
      button.setAttribute("aria-label", "添加" + name + (watts ? "，" + watts + " 瓦" : ""));
      button.title = description;
      button.innerHTML = '<span class="build-preview" aria-hidden="true"></span><span><strong></strong><small></small></span><i class="build-grip" aria-hidden="true"></i>';
      button.firstElementChild.innerHTML = canvas.thumbnail(kind);
      button.querySelector("strong").textContent = name;
      button.querySelector("small").textContent = watts ? watts + " W" : captions[kind];
      button.addEventListener("pointerdown", startPaletteDrag);
      button.addEventListener("click", event => {
        if (event.detail === 0) add(kind);
      });
      groups[group].append(button);
    }
  }

  function startPaletteDrag(event) {
    if (event.button !== 0 || !event.isPrimary) return;
    const button = event.currentTarget;
    const {clientX:startX, clientY:startY, pointerId} = event;
    const kind = button.dataset.add;
    const board = $("build-drawing").closest(".panel");
    let ghost = null;
    button.setPointerCapture(pointerId);
    function move(e) {
      if (e.pointerId !== pointerId) return;
      if (!ghost && Math.hypot(e.clientX-startX,e.clientY-startY) < 5) return;
      if (!ghost) {
        ghost = document.createElement("div");
        ghost.className = "palette-ghost";
        ghost.textContent = "＋ " + model.catalog[kind].name;
        document.body.append(ghost);
      }
      ghost.style.transform = "translate(" + (e.clientX+12) + "px," + (e.clientY+12) + "px)";
      board.classList.toggle("drop-ready", Boolean(canvas.pointAt(e.clientX,e.clientY)));
    }
    function finish(e) {
      if (e.pointerId !== pointerId) return;
      const dragged = Boolean(ghost) || Math.hypot(e.clientX-startX,e.clientY-startY) >= 5;
      ghost?.remove();
      board.classList.remove("drop-ready");
      button.removeEventListener("pointermove",move);
      button.removeEventListener("pointerup",finish);
      button.removeEventListener("pointercancel",finish);
      button.removeEventListener("lostpointercapture",finish);
      if (button.hasPointerCapture(pointerId)) button.releasePointerCapture(pointerId);
      if (e.type !== "pointerup") return;
      if (!dragged) return add(kind);
      const point = canvas.pointAt(e.clientX,e.clientY);
      if (point) add(kind,point);
      else {
        note = "请在工作台的空白处松开，配电板周围都可以放置元件。";
        $("build-note").textContent = note;
      }
    }
    button.addEventListener("pointermove",move);
    button.addEventListener("pointerup",finish);
    button.addEventListener("pointercancel",finish);
    button.addEventListener("lostpointercapture",finish);
  }

  $("build-template").onchange = event => {
    template = event.target.value;
    pending = null;
    note = template === "empty" ? "拖入元件。在元件库选择「逐线手接」可从空端子开始接线。" : startHint;
    render();
  };
  $("build-undo").onclick = undo;
  $("build-reset").onclick = () => {
    const draft = workspace();
    if (draft.state === draft.initial) return;
    recordUndo(draft);
    draft.state = draft.initial;
    draft.selected = pending = null;
    note = "已恢复这块配电板的初始状态，可撤销。";
    render();
  };
  $("build-toggle").onclick = () => switchDevice(workspace().selected);
  $("build-delete").onclick = () => remove(workspace().selected);
  $("build-test").onclick = () => {
    const device = workspace().state.devices.find(d => d.id === workspace().selected);
    if (device?.kind === "meter") update({type:"advance",seconds:60},"已按当前电路模拟用电 1 分钟。");
    if (device?.kind === "rcd") update({type:"test",id:device.id},"已按下漏保试验按钮。");
  };
  $("build-unwire").onclick = unwire;
  $("build-cancel").onclick = cancelWiring;
  $("build-connection").onchange = e => connect(workspace().selected,e.target.value === "none" ? null : e.target.value);
  document.addEventListener("keydown", event => {
    if ($("builder").hidden || document.querySelector("dialog[open]")) return;
    if (event.key === "Escape") cancelWiring();
    if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === "z") {
      event.preventDefault();
      undo();
    }
  });

  let initialized = false;
  window.HomeBuilder = {
    show() {
      if (!initialized) {
        populatePalette();
        initialized = true;
      }
      render();
    }
  };
})();
