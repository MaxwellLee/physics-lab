(() => {
  "use strict";

  const model = globalThis.BuilderModel;
  const art = globalThis.HomeDiagram.art;
  let board;
  let thumbnailId = 0;

  function picture(kind, on, tripped = false) {
    switch (kind) {
      case "lamp": return `<g transform="translate(0,-22) scale(.88)">${art.bulb(on)}</g>`;
      case "fan": return art.fan(on);
      case "kettle": return art.kettle(on);
      case "ac": return `<g transform="scale(.88)">${art.airConditioner(on)}</g>`;
      case "tv": return `<rect x="-49" y="-29" width="98" height="61" rx="5" fill="#0b141c" stroke="#8a9a9d" stroke-width="2"/>
        <rect x="-45" y="-25" width="90" height="51" rx="2" fill="${on ? "#205b6a" : "#1c2c37"}"/>
        ${on ? '<circle cx="-21" cy="-10" r="5" fill="#e3cb8c"/><path d="M-45 20l22-18 17 11 17-22 34 26v9h-90Z" fill="#538e8e"/><path d="M-45 24l28-9 22 5 23-12 17 9v9h-90Z" fill="#345d60"/>' : ""}
        <path d="M-22 39l6-6m38 6-6-6" stroke="#aab6b6" stroke-width="4" stroke-linecap="round"/>
        <circle cx="41" cy="29.5" r="1.6" fill="${on ? "#a3e5c0" : "#b88174"}"/> `;
      case "heater": return `<rect x="-41" y="-29" width="82" height="65" rx="7" fill="url(#hc-ivory)" stroke="#95a3a6"/>
        <rect x="-34" y="-17" width="68" height="43" rx="4" fill="#2c3a41"/>
        <path d="M-27-8h54m-54 12h54m-54 12h54" stroke="${on ? "#f3ae68" : "#6f7778"}" stroke-width="4" stroke-linecap="round"/>
        <path d="M-23-14v36m12-36v36M1-14v36m12-36v36m12-36v36" stroke="#98a3a0" stroke-width="1.6"/>
        <circle cx="27" cy="-23" r="2.7" fill="#4c5f64"/><rect x="-33" y="33" width="13" height="6" rx="2" fill="#606f72"/><rect x="20" y="33" width="13" height="6" rx="2" fill="#606f72"/> `;
      default: return artExtras(kind,on,tripped);
    }
  }

  function artExtras(kind,on,tripped) {
  switch(kind) {
    case "meter": return `<g transform="translate(-35 -34) scale(.73)">${art.meter()}</g>`;
    case "breaker": return `<g transform="translate(-23 -31) scale(.80)">${art.breaker(56,10,on,tripped,false,false)}</g>`;
    case "rcd": return `<g transform="translate(-31 -31) scale(.76)">${art.breaker(80,10,on,tripped,true,false)}</g>`;
    case "earth": return `<rect x="-22" y="18" width="44" height="6" rx="2" fill="#bad9c6"/><path d="M-1-20v38m-19 0h38m-30 6h23m-17 6h12" fill="none" stroke="#24784c" stroke-width="3.5"/><circle cy="-20" r="5" fill="#fff" stroke="#24784c" stroke-width="3"/>`;
    case "bus": return `<rect x="-52" y="-28" width="104" height="56" rx="5" fill="url(#hc-metal)" stroke="#667f8f"/><rect x="-46" y="-23" width="92" height="46" rx="2" fill="#f5f8fa"/>
      ${["L","N","PE"].map((c,i)=>`<path d="M-38 ${-15+i*15}h76" stroke="${lineStyles[c].color}" stroke-width="5" stroke-linecap="round"/>`+[-28,0,28].map(x=>`<circle cx="${x}" cy="${-15+i*15}" r="3.2" fill="#e7ebec" stroke="#5e7782"/>`).join("")).join("")}`;
    case "junction": return `<rect x="-40" y="-19" width="80" height="40" rx="6" fill="#ede6d6" stroke="#83847d"/><rect x="-34" y="-10" width="68" height="20" fill="#c5a27a" stroke="#83705e"/>`+[-24,-8,8,24].map(x=>`<circle cx="${x}" r="6.4" fill="url(#hc-metal)" stroke="#717b7e"/><path d="M${x-3} 3l6-6" stroke="#586770"/>`).join("");
    case "switch": return `<rect x="-27" y="-28" width="54" height="56" rx="5" fill="url(#hc-ivory)" stroke="#87969c"/><rect x="-16" y="-21" width="32" height="41" rx="3" fill="${on?"#eeeae0":"#dddcd5"}" stroke="#96a6a7"/><path d="M-7 ${on?-13:12}h14" stroke="${on?"#23806c":"#90989b"}" stroke-width="3"/>`;
    case "outlet": return `<rect x="-29" y="-29" width="58" height="59" rx="6" fill="url(#hc-ivory)" stroke="#82939a"/><rect x="-24" y="-24" width="48" height="49" rx="4" fill="none" stroke="#aaaead"/><g stroke="#39474d" stroke-width="4.5"><path d="M0-18v11M-15 5l6 9m24-9-6 9"/></g>`;
    default: return "";
  }
}

  function thumbnail(kind) {
    const prefix = "palette-" + (++thumbnailId) + "-";
    const gradients = art.defs.replace(/<style>[\s\S]*?<\/style>/, "");
    return `<svg viewBox="-72 -48 144 96" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
      ${(gradients + picture(kind, true)).replaceAll("hc-", prefix)}</svg>`;
  }

  function text(x, y, content, size, color, anchor = "middle", weight = 500) {
    return `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}" font-size="${size}" font-weight="${weight}">${content}</text>`;
  }


  const lineStyles = {
    L: {color:"#c33534", tint:"#ffefed", name:"相线"},
    N: {color:"#226cc0", tint:"#edf5ff", name:"中性线"},
    PE: {color:"#227749", tint:"#eaf7ed", name:"保护线"}
  };
  const lines = Object.keys(lineStyles);
  const ports = {socket:355, ac:592, lighting:827};
  const boardStyle = `<style>
    .bc-svg{display:block;width:100%;height:auto;user-select:none;-webkit-user-select:none;font-family:system-ui,"Microsoft YaHei",sans-serif}
    .bc-svg [role=button]{cursor:pointer;outline:none;touch-action:manipulation}
    .bc-svg [data-move]{cursor:grab;touch-action:none}
    .bc-svg [data-device].moving [data-move]{cursor:grabbing}
    .bc-svg .focus-ring{opacity:0;pointer-events:none;fill:none;stroke:#1979ac;stroke-width:1.8}
    .bc-svg [role=button]:focus-visible>.focus-ring,.bc-svg [role=button]:hover>.focus-ring,.bc-svg .selected [data-move]>.focus-ring,.bc-svg .moving [data-move]>.focus-ring{opacity:1}
    .bc-svg text{pointer-events:none}
    .bc-svg .bc-wire:hover .conductor,.bc-svg .bc-wire:focus-visible .conductor{stroke-width:5}
  </style>`;

  function terminalPoint(device, id, line, side) {
    if (!device) return {x:ports[id]+(lines.indexOf(line)-1)*30, y:151};
    const list = model.catalog[device.kind][side==="in" ? "inputs" : "outputs"];
    return {
      x:device.x + (list.indexOf(line) - (list.length-1)/2)*32,
      y:device.y + (side==="in" ? -49 : 64)
    };
  }

  function terminal(id, line, side, x, y, name, connected, pending) {
    const style = lineStyles[line];
    const selected = pending?.id===id && pending.line===line && pending.side===side;
    const candidate = pending && pending.id!==id && pending.line===line && pending.side!==side;
    const title = name + " · " + style.name + (side === "in" ? "输入端" : "输出端");
    return `<g transform="translate(${x} ${y})" data-${side}="${id}:${line}" role="button" tabindex="0" aria-label="${title}">
      <title>${title}</title><rect x="-15" y="-13" width="30" height="26" fill="transparent"/>
      ${candidate || selected ? `<rect x="-14" y="-11" width="28" height="22" rx="6" stroke="${selected?"#a45d08":"#2789ae"}" stroke-width="1.7" fill="white" stroke-dasharray="${selected?"none":"3 2"}"/>` : ""}
      <rect x="-10.5" y="-7.5" width="21" height="15" rx="4" fill="${connected?style.tint:"#fff"}" stroke="${style.color}" stroke-width="${selected?2:1.4}" ${connected?"":'stroke-dasharray="3 1.4"'}/>
      ${text(0,4,line,11,style.color,"middle",700)}
      <rect x="-14" y="-11" width="28" height="22" rx="6" class="focus-ring"/></g>`;
  }

  function strand(line, path) {
    return `<path d="${path}" fill="none" stroke="white" stroke-width="5.5" stroke-linejoin="round"/><path d="${path}" fill="none" stroke="${lineStyles[line].color}" stroke-width="2.6" stroke-linejoin="round"/>`;
  }

  function cabinet(state, data, pending) {
    const ground = `<path d="M39 136v7m-11 0h22m-19 5h16m-12 5h8" fill="none" stroke="${lineStyles.PE.color}" stroke-width="2.5"/>`;
    const top = 54, scale = .62;
    const fixedSwitch = (branch, x, infoX, instrument, name) => {
      const closed = state.breakers[branch], trip = state.trips[branch];
      const status = trip ? "跳闸" : closed ? "合闸" : "断开";
      const current = branch==="main" ? data.current : data.branches[branch].current;
      return `<g data-breaker="${branch}" role="button" tabindex="0" aria-label="${name}，${status}，切换开关">
        <title>${name} · 点击切换</title><rect x="${x-5}" y="${top-5}" width="${infoX-x+100}" height="63" fill="transparent"/>
        <g transform="translate(${x} ${top}) scale(${scale})">${instrument}</g>
        ${text(infoX,70,name,15,"#243e4d","start",700)}
        ${text(infoX,87,current.toFixed(2)+" / "+model.ratings[branch]+" A",12,"#425a69","start")}
        ${text(infoX,104,status,12,trip?"#a74b13":closed?"#22704d":"#636d76","start")}
        <rect x="${x-4}" y="${top-5}" width="${infoX-x+94}" height="62" rx="5" class="focus-ring"/></g>`;
    };
    const mainX=145, mainL=mainX+15*scale, mainN=mainX+41*scale;
    let wiring = strand("L","M18 114h35.5v-12") + strand("N","M18 123h64.2v-21") +
      strand("L",`M65.7 102v5H112V39H${mainL}v15`) + strand("N",`M93.2 102v13H123V46H${mainN}v8`) +
      strand("L",`M${mainL} 103.5v15H283V18H${ports.lighting-32+18*scale}`) +
      strand("N",`M${mainN} 103.5v9H273V30H${ports.lighting}`) +
      strand("PE",`M39 143v-10H${ports.lighting+30}`);
    let branchArt = "";
    for (const [id,center] of Object.entries(ports)) {
      const single=id==="lighting", rcd=id==="socket", instrumentX=center-32;
      const poleL=instrumentX+(single?18:rcd?13:15)*scale;
      const poleN=instrumentX+(rcd?42:41)*scale;
      const output=key=>terminalPoint(null,id,key,"out").x;
      wiring += strand("L",`M${poleL} 18V${top}`) + strand("L",`M${poleL} 103.5V114H${output("L")}V151`);
      if (single) wiring += strand("N",`M${center} 30V151`);
      else wiring += strand("N",`M${poleN} 30V${top}`) + strand("N",`M${poleN} 103.5V119H${output("N")}V151`);
      wiring += strand("PE",`M${output("PE")} 133V151`);
      if (!single) wiring += `<circle cx="${poleL}" cy="18" r="3" fill="${lineStyles.L.color}"/><circle cx="${poleN}" cy="30" r="3" fill="${lineStyles.N.color}"/><circle cx="${output("PE")}" cy="133" r="3" fill="${lineStyles.PE.color}"/>`;
      branchArt += fixedSwitch(id,instrumentX,center+30,art.breaker(single?36:rcd?80:56,model.ratings[id],state.breakers[id],state.trips[id],rcd,single),model.branchNames[id]);
      for (const key of lines) branchArt += terminal(id,key,"out",output(key),151,model.branchNames[id],true,pending);
    }
    return `<rect x="6" y="5" width="988" height="161" fill="#f7fafb" stroke="#c3d3da" rx="7"/>
      ${wiring}${ground}
      ${text(12,110,"L",11,lineStyles.L.color)}${text(12,127,"N",11,lineStyles.N.color)}
      ${text(72,41,"进户电能表",12,"#3f5663")}
      <g transform="translate(45 47) scale(.61)">${art.meter()}</g>
      ${text(77,151,"保护接地",11,"#246942","start")}
      ${fixedSwitch("main",mainX,mainX+42,art.breaker(56,32,state.breakers.main,state.trips.main,false,false),"总开关")}
      ${branchArt}`;
  }

  function drawDevice(device, data, selected, pending, number, used) {
    const {id,kind,x,y,on} = device;
    const spec = model.catalog[kind];
    const name = spec.name + (number ? " " + number : "");
    const active = data.active[id], module = spec.group!=="appliance";
    const brokenPE = spec.inputs.includes("PE") && !data.grounded[id] && !module;
    const icon = picture(kind, module ? on : active, device.trip);
    const bottom = spec.outputs.length ? 69 : 59;
    const contacts = [];
    for (const side of ["in","out"]) {
      const keys = side==="in" ? spec.inputs : spec.outputs;
      for (const key of keys) {
        const point = terminalPoint(device,id,key,side);
        const linked = side === "in" ? Boolean(model.inputMap(device)[key]) : Boolean(used[`${id}:${key}`]);
        contacts.push(terminal(id,key,side,point.x-x,point.y-y,name,linked,pending));
      }
    }
    return `<g data-device="${id}" transform="translate(${x} ${y})" class="${selected?"selected":""}">
      <g data-move="${id}" role="button" tabindex="0" aria-label="${name}，方向键移动">
        <title>${name} · 拖动移动，方向键微调</title>
        <rect x="-69" y="-39" width="138" height="${bottom+38}" rx="6" fill="transparent"/>
        ${spec.inputs.map((line,i)=>{const xx=(i-(spec.inputs.length-1)/2)*32;return strand(line,`M${xx} -41v6l${-xx*.64} 12v5`);}).join("")}
        ${module?'<rect x="-58" y="-39" width="116" height="96" rx="6" fill="#f8fafc" stroke="#c5d6e3"/>':""}
        ${icon}
        ${device.trip?text(56,-8,"跳闸",11,"#a25416"):""}
        <text x="0" y="49" font-size="15" text-anchor="middle" font-weight="650" fill="#263f4e" stroke="white" stroke-width="4" paint-order="stroke">${name}</text>
        ${!module?text(0,66,spec.watts+" W"+(brokenPE?" · 缺PE":""),12,brokenPE?"#995022":"#495f6c"):""}
        <rect x="-71" y="-39" width="142" height="${bottom+42}" rx="7" class="focus-ring" stroke-dasharray="4 4"/>
      </g>
      ${spec.switchable ? `<g data-toggle="${id}" role="button" tabindex="0" aria-label="${name}开关，${on?"开":"关"}">
        <title>切换${name}</title><circle cx="59" cy="20" r="15" fill="transparent"/>
        <circle cx="59" cy="20" r="9.5" fill="${on?"#e8f5eb":"#eef1f3"}" stroke="${on?"#5a9e76":"#95a4aa"}"/>
        <path d="M59 14v6m-3-4a5 5 0 1 0 6 0" fill="none" stroke="${on?"#347c55":"#687a83"}" stroke-width="1.6"/>
        <circle cx="59" cy="20" r="13" class="focus-ring"/></g>`:""}
      ${module && spec.inputs.length ? text(-48,-46,"入",10,"#526977","end") : ""}
      ${module && spec.outputs.length ? text(-48,67,"出",10,"#526977","end") : ""}
      ${contacts.join("")}</g>`;
  }

  function localPoint(svg, clientX, clientY) {
    const matrix = svg.getScreenCTM();
    if (!matrix || !matrix.a || !matrix.d) return null;
    return new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
  }

  function placement(x,y) {
    if (x >= 6 && x <= 994 && y >= 5 && y <= 166) return null;
    return {x:Math.round(x), y:Math.round(y)};
  }

  function pointAt(clientX, clientY) {
    if (!board) return null;
    const rect = (board.closest("#build-scroll") || board).getBoundingClientRect();
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) return null;
    const p = localPoint(board, clientX, clientY);
    return p && placement(p.x,p.y);
  }

  function bind(svg, state, options) {
    let drag = null;
    const handlers = {toggle:"onToggle", breaker:"onBreaker"};
    function activate(target) {
      const terminal = target.closest("[data-in],[data-out],[data-wire]");
      if (terminal) {
        const side = terminal.hasAttribute("data-in") ? "in" : terminal.hasAttribute("data-out") ? "out" : "wire";
        const [id,line] = terminal.dataset[side].split(":");
        if (side === "wire") options.onWire?.({id,line});
        else options.onTerminal?.({id,line,side});
        return true;
      }
      for (const [attribute, callback] of Object.entries(handlers)) {
        const control = target.closest("[data-" + attribute + "]");
        if (control) {
          options[callback]?.(control.dataset[attribute]);
          return true;
        }
      }
      return false;
    }
    svg.addEventListener("click", e => activate(e.target));
    // Chromium can begin viewport panning on a touched SVG shape despite
    // touch-action on its enclosing <g>. Claim only appliance-body gestures.
    svg.addEventListener("touchstart", e => {
      if (e.cancelable && (drag || e.target.closest("[data-move]"))) e.preventDefault();
    }, {passive:false});
    svg.addEventListener("pointerdown", e => {
      const body = e.target.closest("[data-move]");
      if (!body || e.button !== 0 || !e.isPrimary || drag) return;
      const device = state.devices.find(d => d.id === body.dataset.move);
      const p = localPoint(svg, e.clientX, e.clientY);
      if (!device || !p) return;
      drag = {device, start: p, x: device.x, y: device.y, pointer: e.pointerId, moved:false};
      svg.setPointerCapture(e.pointerId);
    });
    function preview(x, y) {
      const g = svg.querySelector(`[data-device="${drag.device.id}"]`);
      g.setAttribute("transform", `translate(${x} ${y})`);
      g.classList.toggle("moving", drag.moved);
      svg.querySelector("[data-conductors]").innerHTML = wirePaths(state,options.selected,options.pending,{id:drag.device.id,x,y});
    }
    svg.addEventListener("pointermove", e => {
      if (!drag || drag.pointer !== e.pointerId) return;
      const p = localPoint(svg, e.clientX, e.clientY);
      if (!p) return;
      const dx = p.x - drag.start.x, dy = p.y - drag.start.y;
      if (!drag.moved && Math.hypot(dx,dy)<3) return;
      drag.moved = true;
      const target = placement(drag.device.x+dx, drag.device.y+dy);
      if (!target) return;
      drag.x = target.x;
      drag.y = target.y;
      preview(drag.x, drag.y);
    });
    svg.addEventListener("pointerup", e => {
      if (!drag || drag.pointer !== e.pointerId) return;
      const completed = drag;
      drag = null;
      if (svg.hasPointerCapture(e.pointerId)) svg.releasePointerCapture(e.pointerId);
      if (completed.moved) options.onMove(completed.device.id, completed.x, completed.y);
      else options.onSelect(completed.device.id);
    });
    function cancel(e) {
      if (!drag || drag.pointer !== e.pointerId) return;
      drag.moved = false;
      preview(drag.device.x, drag.device.y);
      drag = null;
    }
    svg.addEventListener("pointercancel", cancel);
    svg.addEventListener("lostpointercapture", cancel);
    svg.addEventListener("keydown", e => {
      const target = e.target.closest("[role=button]");
      if (!target) return;
      const id = target.dataset.move;
      const delta = e.shiftKey ? 25 : 8;
      const directions = {ArrowLeft:[-delta,0], ArrowRight:[delta,0], ArrowUp:[0,-delta], ArrowDown:[0,delta]};
      if (id && directions[e.key]) {
        const d = state.devices.find(item => item.id === id);
        const [dx,dy] = directions[e.key];
        const point = placement(d.x+dx, d.y+dy);
        if (point) options.onMove(id, point.x, point.y);
      } else if (id && (e.key === "Delete" || e.key === "Backspace")) {
        options.onRemove?.(id);
      } else if (e.key === "Escape") {
        options.onCancel?.();
      } else if (e.key === "Enter" || e.key === " ") {
        if (id) options.onSelect(id);
        else activate(target);
      } else return;
      e.preventDefault();
      const key = Object.keys(target.dataset)[0];
      board?.querySelector(`[data-${key}="${target.dataset[key]}"]`)?.focus({preventScroll:true});
    });
  }


  function wirePaths(state, selected, pending, moved) {
    const devices = state.devices.map(d=>moved?.id===d.id?{...d,x:moved.x,y:moved.y}:d);
    const byId = new Map(devices.map(d=>[d.id,d]));
    const drafts = [], wireGroups = [];
    for (const device of devices) {
      const segments = [];
      for (const [line, source] of Object.entries(model.inputMap(device))) {
        if (!source) continue;
        const sourceDevice = byId.get(source);
        if (!sourceDevice && !(source in ports)) continue;
        const a = terminalPoint(sourceDevice,source,line,"out");
        const b = terminalPoint(device,device.id,line,"in");
        a.y += 7;
        b.y -= 7;
        const slot = lines.indexOf(line)-1;
        let path, y;
        if (b.y >= a.y+2) {
          const direction = device.x>=(sourceDevice?.x??ports[source])?1:-1;
          const delta=b.y-a.y;
          y = a.y + Math.round(Math.min(80,delta*.48) - direction*slot*Math.min(9,delta*.16));
          path = `M${a.x} ${a.y}V${y}H${b.x}V${b.y}`;
        } else {
          // Route behind or alongside a pair whose lower module feeds an upper input.
          const srcX = sourceDevice?.x ?? ports[source];
          const direction = device.x >= srcX ? 1 : -1;
          let side = direction>0 ? Math.max(device.x,srcX)+76 : Math.min(device.x,srcX)-76;
          if (!sourceDevice && b.y < 166) side = direction>0 ? Math.max(side,1010) : Math.min(side,-10);
          const gutter = side+4*slot*direction;
          y=a.y+11+slot*4;
          path = `M${a.x} ${a.y}V${y}H${gutter}V${b.y-15+slot*4}H${b.x}V${b.y}`;
        }
        const key = `${device.id}:${line}`;
        const highlight = (pending?.side==="in" && pending.id===device.id && pending.line===line) ||
          (pending?.side==="out" && pending.id===source && pending.line===line);
        const focused = highlight || selected===device.id;
        segments.push(`<g class="bc-wire" data-wire="${key}" tabindex="0" role="button" aria-label="选择${model.catalog[device.kind].name}的${lineStyles[line].name}">
          <title>${lineStyles[line].name} · 点击选择这根线</title>
          <path d="${path}" fill="none" stroke="transparent" stroke-width="10" pointer-events="stroke"/>
          <path d="${path}" fill="none" stroke="white" stroke-width="${focused?7:5.4}" pointer-events="none"/>
          <path class="conductor" d="${path}" fill="none" stroke="${lineStyles[line].color}" stroke-width="${focused?3.6:2.7}" pointer-events="none"/></g>`);
        drafts.push({source,line,x:a.x,y,exitX:b.x,direct:b.y>=a.y+2});
      }
      wireGroups.push(`<g data-cord="${device.id}" stroke-linejoin="round" stroke-linecap="round">${segments.join("")}</g>`);
    }
    // A shared terminal can feed several loads. Mark the true tee even when
    // two routes share an entire horizontal segment before they diverge.
    const dots = new Set();
    function mark(x,y,line) {
      dots.add(`<circle cx="${x}" cy="${y}" r="3.2" fill="${lineStyles[line].color}" pointer-events="none"/>`);
    }
    for (const a of drafts) {
      if (a.x===a.exitX) continue;
      for (const b of drafts) {
        if (a===b || a.source!==b.source || a.line!==b.line) continue;
        if (b.y>a.y) mark(a.x,a.y,a.line);
        if (a.y!==b.y || !a.direct || !b.direct) continue;
        if ((a.exitX-a.x)*(b.exitX-b.x)<0) mark(a.x,a.y,a.line);
        if (a.exitX>Math.min(b.x,b.exitX) && a.exitX<Math.max(b.x,b.exitX)) mark(a.exitX,a.y,a.line);
      }
    }
    return wireGroups.join("") + [...dots].join("");
  }
  function render(container, state, options = {}) {
    const data = model.read(state), used = {};
    const counts = {}, seen = {};
    for (const d of state.devices) {
      counts[d.kind] = (counts[d.kind] || 0) + 1;
      for (const [line,source] of Object.entries(model.inputMap(d))) if (source) used[`${source}:${line}`] = true;
    }
    const items = state.devices.map(d=>{
      seen[d.kind]=(seen[d.kind]||0)+1;
      return drawDevice(d,data,options.selected===d.id,options.pending,counts[d.kind]>1?seen[d.kind]:0,used);
    });
    const index = state.devices.findIndex(d=>d.id===options.selected);
    if (index>=0) items.push(items.splice(index,1)[0]);
    const empty = state.devices.length?"":text(500,331,"从元件库拖入元件，点两个同色端子接线",18,"#637b89");
    const body = `${art.defs}${boardStyle}
      <rect data-workspace-grid width="1000" height="520" fill="url(#hc-grid)"/>
      <g data-workspace-content>${empty}${cabinet(state,data,options.pending)}
      <g data-conductors>${wirePaths(state,options.selected,options.pending)}</g>
      ${items.join("")}</g>`;
    container.innerHTML = `<svg class="bc-svg" viewBox="0 0 1000 520" role="group" aria-label="三线家庭配电工作区" xmlns="http://www.w3.org/2000/svg">${body.replaceAll("hc-","bc-art-")}</svg>`;
    board = container.firstElementChild;
    bind(board,state,options);
  }
  globalThis.BuildCanvas = { render, pointAt, placement, thumbnail };
})();
