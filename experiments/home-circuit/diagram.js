(() => {
  "use strict";

  const colors = { L: "#c33534", N: "#226cc0", PE: "#227749" };
  const names = {
    meter: "电能表", main: "总开关", socket: "插座支路漏电保护断路器",
    "ac-breaker": "空调支路断路器", lighting: "照明支路断路器",
    outlet1: "电风扇三孔插座", outlet2: "电热水壶三孔插座", "outlet-ac": "空调三孔插座",
    earth: "保护接地", fan: "电风扇", kettle: "电热水壶", ac: "空调",
    lamp1: "灯 1", lamp2: "灯 2", switch1: "灯 1 开关", switch2: "灯 2 开关"
  };
  const testPoints = [
    ["supply-L", 55, 169, "进户相线"], ["supply-N", 55, 189, "进户中性线"],
    ["PE", 96, 214, "保护线"], ["socket-L", 260, 243, "插座相线"],
    ["socket-N", 228, 260, "插座中性线"], ["ac-L", 562, 202, "空调相线"],
    ["ac-N", 554, 258, "空调中性线"], ["lighting-L", 825, 235, "照明相线"],
    ["lighting-N", 845, 275, "照明中性线"], ["lamp1-L", 742, 368, "灯 1 开关后"],
    ["lamp2-L", 890, 368, "灯 2 开关后"]
  ];

  const label = (x, y, text, size = 15, color = "#223a4e", extra = "") =>
    `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" fill="${color}" ${extra}>${text}</text>`;
  const box = (x, y, w, h, r, fill, stroke = "none") =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`;
  const circle = (x, y, r, fill, stroke = "none", sw = 1) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  const line = (d, color, width, extra = "") =>
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  const screw = (x, y, r = 3.7) => circle(x, y, r, "#707f87", "#c1cacb") +
    line(`M${x-r/2} ${y+r/2}l${r} ${-r}`, "#33434c", 1.1);

  const defs = `<defs>
    <linearGradient id="hc-ivory" x2=".2" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#f8f3e6"/><stop offset=".62" stop-color="#dddccd"/><stop offset="1" stop-color="#b7bdba"/></linearGradient>
    <linearGradient id="hc-blue" x2="0" y2="1"><stop stop-color="#6394b7"/><stop offset=".5" stop-color="#36729f"/><stop offset="1" stop-color="#254b6a"/></linearGradient>
    <linearGradient id="hc-metal"><stop stop-color="#8399a5"/><stop offset=".2" stop-color="#d8e0df"/><stop offset=".55" stop-color="#eff2e8"/><stop offset="1" stop-color="#889fa7"/></linearGradient>
    <linearGradient id="hc-glass" x2=".3" y2="1"><stop stop-color="#896748"/><stop offset=".6" stop-color="#f4c469"/><stop offset="1" stop-color="#ffdf89"/></linearGradient>
    <radialGradient id="hc-light"><stop stop-color="#ffda8a" stop-opacity=".36"/><stop offset=".55" stop-color="#ffd58e" stop-opacity=".12"/><stop offset="1" stop-color="#ffd58e" stop-opacity="0"/></radialGradient>
    <pattern id="hc-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" stroke="#b9cfdc" stroke-width=".6" opacity=".45" fill="none"/></pattern>
    <style>
      .hc-part,.hc-point{cursor:pointer;outline:none}
      .hc-part:hover .hc-ring,.hc-part:focus-visible .hc-ring,.hc-selected .hc-ring{opacity:1}
      .hc-ring{fill:transparent;stroke:#0876b2;stroke-width:1.5;stroke-dasharray:4 3;opacity:0}
      .hc-point:hover .hc-halo,.hc-point:focus-visible .hc-halo,.hc-chosen .hc-halo{stroke:#083f70;stroke-width:3}
      .hc-probing .hc-part{pointer-events:none}
      @media(prefers-reduced-motion:no-preference){.hc-spin{animation:hc-spin 4s linear infinite}}
      @keyframes hc-spin{to{transform:rotate(360deg)}}
    </style>
  </defs>`;

  function wire(kind, d) {
    // The white clearance at an unconnected crossing distinguishes it from a junction dot.
    return line(d, "#ffffff", 7.1) + line(d, colors[kind], 3.1);
  }
  const junction = (kind, x, y) => circle(x, y, 3.8, colors[kind], "#ffffff", .7);

  function meter() {
    return box(2, 4, 92, 93, 6, "#b9c8cc") + box(0, 0, 92, 91, 6, "url(#hc-ivory)", "#82939c") +
      box(7, 7, 78, 46, 3, "#d5d7c9", "#90998e") + box(12, 13, 68, 24, 2, "#233b41") +
      label(46, 30, "kW·h", 13, "#b5d5bd", 'font-family="monospace" letter-spacing="2"') +
      line("M15 44h38m-38 4h25", "#969d93", 1.5) + circle(73, 45, 2.7, "#a44b3e") +
      box(4, 60, 84, 28, 3, "#d0d0c5", "#abb2a6") +
      [14, 34, 61, 79].map(x => screw(x, 78)).join("") +
      label(46, 57, "单相电能表", 6.8, "#404c50");
  }

  function breaker(width, amp, on, tripped, rcd, single) {
    const core = rcd ? 54 : width;
    const poles = single ? [18] : (rcd ? [13, 42] : [15, 41]);
    const y = on ? 41 : 51;
    return box(2, 4, width, 80, 4, "#b9c8cc") + box(0, 0, width, 80, 3, "url(#hc-ivory)", "#abb4b0") +
      box(2, 19, core-4, 3.7, 0, "#497b9b") +
      (single ? "" : line(`M${core/2} 0v80`, "#adb4ae", .9)) +
      poles.map(x => screw(x, 9, 4.2) + screw(x, 72, 4.2)).join("") +
      box(5, 37, core-10, 25, 2, "#465460") +
      box(4, y+2, core-8, 9, 2, "#263d48") + box(3, y, core-6, 8, 2, "url(#hc-blue)", "#466e8a") +
      label(core/2, 32, "C" + amp, 8.5, "#314650", 'font-weight="700"') +
      (rcd ? line("M54 0v80", "#9da79e", 1) + box(60, 25, 13, 11, 2, "#eaa052", "#b07f50") +
        label(66, 34, "T", 8, "#473f34") + label(66, 53, "30", 8.5, "#455456") + label(66, 61, "mA", 6, "#455456") : "") +
      circle(core-7, 30, 1.8, tripped ? "#c97929" : on ? "#45816e" : "#8e9693");
  }

  function outlet() {
    return box(2, 3, 58, 57, 7, "#bdcbd0") + box(0, 0, 58, 56, 6, "url(#hc-ivory)", "#aab1aa") +
      box(5, 5, 48, 46, 5, "none", "#c0c5b9") + box(26.5, 12, 5, 11, 1, "#39464a") +
      line("M16 29l5 8m21-8-5 8", "#38464b", 4.8) +
      '<path d="M21 9Q29 6 37 9L46 28Q48 35 42 40L34 45V50H24V45L16 40Q10 36 12 28Z" fill="#64858d" fill-opacity=".26" stroke="#6f898d" stroke-width="1.2"/>' +
      box(25, 45, 8, 13, 3, "#8da1a5", "#647d83") + line("M25 48h8m-8 4h8", "#667c80", 1);
  }

  function rocker(on) {
    return box(2, 3, 48, 47, 6, "#bdcbd0") + box(0, 0, 48, 46, 5, "url(#hc-ivory)", "#aab4ad") +
      box(9, 6, 30, 34, 3, "#8d9c97") + box(10, on ? 7 : 9, 28, 29, 2, "#e6e7db", "#b2bbb4") +
      line("M20 12h8", on ? "#398879" : "#909e9c", 2.2);
  }

  function fan(on) {
    return box(-3, 15, 7, 23, 2, "url(#hc-metal)") + box(-24, 35, 48, 6, 3, "#b5c2c3", "#84969d") +
      circle(0, 0, 33, "#bccac8", "#71878e", 2) + circle(0, 0, 29, "#455d64") +
      `<g class="${on ? "hc-spin" : ""}">` + [0, 90, 180, 270].map(a =>
        `<path transform="rotate(${a})" d="M0 0Q-16-4-20-15Q-8-29 7-24Q13-15 0 0" fill="#97bab2"/>`).join("") + "</g>" +
      [11, 20, 27, 31].map(r => circle(0, 0, r, "none", "#aebfc1", .9)).join("") +
      [0, 30, 60, 90, 120, 150].map(a => line("M0 -30V30", "#bcc8c9", .8, `transform="rotate(${a})"`)).join("") +
      circle(0, 0, 5.8, "url(#hc-metal)", "#81959b");
  }

  function kettle(on) {
    return line("M15 -17Q38 -22 30 8Q27 21 17 21", "#a3adab", 7) +
      line("M17 -16Q35 -20 28 8", "#344953", 3.5) +
      '<path d="M-18-20Q-10-26 15-20L20 19Q20 28 12 30H-18Q-27 27-25 18L-20-9-29-19Z" fill="url(#hc-metal)" stroke="#879ba0" stroke-width="1.4"/>' +
      box(-19, -24, 36, 6, 3, "#52676d") + box(-8, -28, 14, 5, 2, "#91a1a3") +
      box(-2, -8, 5, 27, 2, "#739098") + box(-26, 29, 50, 7, 3, "#495c65", "#8c9b9f") +
      circle(14, 32.5, 1.6, on ? "#f9ac6c" : "#66777b");
  }

  function airConditioner(on) {
    return box(-69, -22, 138, 52, 9, "#b7c7cc") +
      '<path d="M-69-16Q-69-25-60-25H59Q68-25 69-16L67 15Q66 22 59 23H-60Q-66 23-67 16Z" fill="url(#hc-ivory)" stroke="#9caeb2"/>' +
      line("M-60 10h120", "#929f9e", 1.4) + box(-57, 14, 115, on ? 6 : 2.3, 2, "#52646a") +
      line("M-54 17h108", "#9eaeac", 1) + label(45, 0, on ? "26°" : "·", 9, on ? "#325f54" : "#6a7879", 'font-family="monospace"');
  }

  function bulb(on, broken) {
    return (on ? circle(0, 24, 53, "url(#hc-light)") : "") +
      '<path d="M-11 10Q-11 15-17 21C-36 46-13 65 0 65S35 47 18 22Q11 14 11 10Z" fill="' +
      (on ? "url(#hc-glass)" : "#607079") + '" stroke="' + (on ? "#ffdfa1" : "#96a6a8") + '" stroke-width="1.4"/>' +
      line(broken ? "M-6 13l-3 24 4 5m11-7 2-22" : "M-6 13l2 26 4 4 4-4 2-26", broken ? "#ebe1c7" : on ? "#fff5bf" : "#b4bfbb", 1.6) +
      box(-13, -10, 26, 24, 4, "url(#hc-metal)", "#86989e") +
      [-4, 1, 6].map(y => line(`M-10 ${y+2}l20 -3`, "#7f8c90", 1.45)).join("") +
      box(-16, -15, 32, 8, 3, "#415660", "#a0aeaf");
  }

  function render(container, state, options = {}) {
    const reading = HomeCircuit.read(state);
    const visibleFault = options.challenge ? null : state.fault;
    const showLabels = options.labels !== false;
    const caption = (x, y, text, size = 15) => showLabels ? label(x, y, text, size) : "";
    const part = (id, x, y, x0, y0, w, h, art) =>
      `<g class="hc-part ${options.selected === id ? "hc-selected" : ""}" transform="translate(${x} ${y})" data-part="${id}" ${options.probeMode ? "" : 'role="button" tabindex="0"'} aria-label="${names[id]}"><title>${names[id]}</title>
      <rect class="hc-ring" x="${x0}" y="${y0}" width="${w}" height="${h}" rx="7"/>${art}</g>`;
    const stateCaption = (x, y, id) => (showLabels ? circle(x-38, y-5, 2.6, reading.active[id] ? "#338657" : "#788b97") +
      label(x, y, names[id], 16) : "");
    const coreCaption = (x, y, name, id) => {
      const text = state.trips[id] ? "跳闸" : state.breakers[id] ? "合" : "分";
      return caption(x, y, name, 14) + (showLabels ? label(x, y+15, text, 11.5, state.trips[id] ? "#93410d" : "#455f72") : "");
    };
    function conductor(point, path) {
      const lineType = point === "PE" ? "PE" : point.slice(-1);
      const hit = options.probeMode ? `<path data-test-wire="${point}" role="button" aria-label="测量导线" d="${path}" fill="none" stroke="transparent" stroke-width="12" pointer-events="stroke" style="cursor:crosshair"/>` : "";
      return wire(lineType, path) + hit;
    }
    const circuit = [
      conductor("supply-L", "M26 169H86V155"), conductor("supply-N", "M26 189H133V155"),
      conductor("supply-L", "M106 155V169H182V59H225V85"), conductor("supply-N", "M151 155V184H195V73H251V85"),
      conductor("main-L", "M225 163V181H280V44H770"), conductor("main-N", "M251 163V195H294V61H944"),
      conductor("PE", "M46 234V214H614"),
      conductor("main-L", "M347 44V94"), conductor("main-N", "M376 61V94"),
      conductor("main-L", "M562 44V94"), conductor("main-N", "M588 61V94"), conductor("main-L", "M770 44V94"),
      conductor("socket-L", "M347 174V243H169V303"), conductor("socket-L", "M347 243V303"),
      conductor("socket-N", "M376 174V260H133V303"), conductor("socket-N", "M311 260V303"),
      conductor("PE", "M401 214V279H151V303"), conductor("PE", "M329 279V303"),
      conductor("ac-L", "M562 174V247H590V303"), conductor("ac-N", "M588 174V226H554V303"),
      conductor("PE", "M614 214V278H572V303"),
      conductor("lighting-L", "M770 174V235H742V303"), conductor("lighting-L", "M770 235H890V303"),
      conductor("main-N", visibleFault === "neutral-open" ? "M944 61V185" : "M944 61V196"),
      conductor("lighting-N", visibleFault === "neutral-open" ? "M944 207V275H781V388H753" : "M944 196V275H781V388H753"),
      conductor("lighting-N", "M929 275V388H901"),
      conductor("lamp1-L", "M742 346V383"), conductor("lamp2-L", "M890 346V383"),
      junction("L",347,44), junction("L",562,44), junction("N",376,61), junction("N",588,61),
      junction("PE",401,214), junction("L",347,243), junction("N",311,260), junction("PE",329,279),
      junction("L",770,235), junction("N",929,275)
    ].join("");
    const applianceCord = d => line(d, "#657780", 5) + line(d, "#93a1a9", 2.8);
    const cords = applianceCord("M151 360C151 384 109 368 111 404Q111 428 138 436") +
      applianceCord("M329 360C329 378 282 377 283 406Q284 438 312 449") +
      applianceCord("M572 360C572 383 619 362 621 389V400");
    const faultCaption = (x, y, text) => label(x,y,text,12,"#93410d",'paint-order="stroke" stroke="#ffffff" stroke-width="3"');
    let mark = "";
    if (visibleFault === "short") {
      mark = conductor("lighting-L","M814 235V275") + junction("L",814,235) + junction("N",814,275) + faultCaption(847,260,"短接线");
    } else if (visibleFault === "neutral-open") {
      mark = circle(944,185,3.2,"#ffffff",colors.N,2) + circle(944,207,3.2,"#ffffff",colors.N,2) +
        faultCaption(899,200,"中性线断点");
    } else if (visibleFault === "lamp-open") {
      mark = faultCaption(742,373,"灯丝断开");
    } else if (visibleFault === "leak") {
      mark = line("M348 420l17-14h19", "#ac6526", 1.2) +
        faultCaption(417,405,"外壳绝缘故障") + faultCaption(424,422,"带电时经 PE 漏电");
    }
    const graphic = circuit + cords +
      caption(119, 34, "进户配电", 16) + caption(377, 25, "插座分支回路", 16) +
      caption(575, 25, "空调分支回路", 16) + caption(845, 25, "照明分支回路", 16) +
      label(18, 174, "L", 13, colors.L) + label(18, 194, "N", 13, colors.N) +
      part("meter",72,65,-4,-4,100,100,meter()) + caption(119, 58, "电能表", 13) +
      part("main",210,84,-4,-4,64,88,breaker(56,HomeCircuit.ratings.main,state.breakers.main,false,false,false)) +
      coreCaption(239, 29, "总开关", "main") +
      part("socket",334,94,-4,-4,88,88,breaker(80,HomeCircuit.ratings.socket,state.breakers.socket,state.trips.socket,true,false)) +
      coreCaption(461, 109, "带漏保空开", "socket") +
      part("ac-breaker",547,94,-4,-4,64,88,breaker(56,HomeCircuit.ratings.ac,state.breakers.ac,state.trips.ac,false,false)) +
      coreCaption(646, 109, "普通空开", "ac") +
      part("lighting",752,94,-4,-4,44,88,breaker(36,HomeCircuit.ratings.lighting,state.breakers.lighting,state.trips.lighting,false,true)) +
      coreCaption(834, 109, "普通空开", "lighting") +
      part("earth",46,237,-36,-6,72,41,line("M0 -4v8m-13 0h26m-21 5h16m-12 5h8", colors.PE,2.2) + caption(0,34,"保护接地",12)) +
      part("outlet1",122,303,-3,-4,64,63,outlet()) +
      part("outlet2",300,303,-3,-4,64,63,outlet()) +
      part("outlet-ac",543,303,-3,-4,64,63,outlet()) +
      part("switch1",718,301,-4,-4,56,55,rocker(state.loads.lamp1)) +
      part("switch2",866,301,-4,-4,56,55,rocker(state.loads.lamp2)) +
      caption(699,332,"S₁",13) + caption(848,332,"S₂",13) +
      part("fan",151,416,-39,-39,78,85,fan(reading.active.fan)) +
      part("kettle",329,422,-34,-34,75,75,kettle(reading.active.kettle)) +
      part("ac",572,423,-75,-32,150,68,airConditioner(reading.active.ac)) +
      part("lamp1",742,397,-36,-19,72,90,bulb(reading.active.lamp1, visibleFault === "lamp-open")) +
      part("lamp2",890,397,-36,-19,72,90,bulb(reading.active.lamp2)) +
      stateCaption(151,489,"fan") + stateCaption(329,489,"kettle") + stateCaption(572,489,"ac") +
      stateCaption(742,489,"lamp1") + stateCaption(890,489,"lamp2") + mark +
      (state.fault === "overload" ? box(177,368,139,22,4,"#fff3e4","#d3a56d") +
        label(246.5,383,"另接电暖器 1800 W",12,"#804012") : "");
    const points = options.probeMode ? testPoints.map(([id,x,y,name]) =>
      `<g class="hc-point ${options.selected === id ? "hc-chosen" : ""}" data-probe="${id}" role="button" tabindex="0" aria-label="检测${name}">
      <title>检测${name}</title>${circle(x,y,13,"transparent")}<circle class="hc-halo" cx="${x}" cy="${y}" r="7.2" fill="#fffaee" stroke="#995400" stroke-width="1.8"/>${circle(x,y,2.8,"#b1600c")}</g>`
    ).join("") : "";
    const zoom = Number.isFinite(options.zoom) && options.zoom > 0 ? options.zoom : 1;
    container.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" class="hc-diagram ${options.probeMode ? "hc-probing" : ""}" role="group" aria-label="家庭电路配电图" viewBox="0 0 1000 512" style="display:block;width:${zoom*100}%;height:auto;font-family:system-ui,'Microsoft YaHei',sans-serif">
      ${defs}<rect width="1000" height="512" fill="url(#hc-grid)"/>${graphic}${points}</svg>`;
    const svg = container.firstElementChild;
    if (options.probeMode) HomeProbeTool.bind(svg, options, testPoints);
    function activate(event) {
      if (event.type === "keydown" && !["Enter"," "].includes(event.key)) return;
      const target = event.target.closest("[data-part]");
      if (!target) return;
      if (options.probeMode) return;
      event.preventDefault();
      const id = target.dataset.part;
      options.onPart?.(id);
      if (event.type === "keydown") {
        container.querySelector(`[data-part="${id}"]`)?.focus();
      }
    }
    svg.addEventListener("click", activate);
    svg.addEventListener("keydown", activate);
  }

  globalThis.HomeDiagram = {
    render,
    art: { defs, meter, breaker, fan, kettle, airConditioner, bulb }
  };
})();
