(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const circuit = window.HomeCircuit;
  const scenes = {
    normal: { name: "正常供电", title: "关掉一盏灯，另一盏会怎样？", prompt: "点图中的灯开关，再观察另一盏灯和干路电流。试着断开照明分路开关，比较两次操作的影响范围。" },
    "lamp-open": { name: "灯丝断路", title: "灯开关都闭合，为什么只有一盏灯熄灭？", prompt: "比较两盏灯和照明分路开关。用虚拟测电笔检查灯 1 的相线端，判断故障在公共线路还是在单个用电器。", why: "灯 1 的灯丝断开，该灯无法形成闭合回路。并联的灯 2 仍然发光。" },
    short: { name: "照明支路短路", title: "为什么两盏灯同时熄灭，空调仍在工作？", prompt: "查看照明分路开关和跳闸前的记录，再观察插座与空调是否仍然有电。", why: "照明支路的相线与中性线在灯开关上游直接相连，短路电流使分路断路器跳闸，其他支路继续工作。" },
    overload: { name: "插座支路过载", title: "多接一台电暖器，哪一级保护会动作？", prompt: "比较插座支路的额定电流与跳闸前读数。先关闭水壶，再尝试合上插座分路开关，观察其余负载。", why: "同一插座支路接入风扇、水壶和电暖器，总功率过大，电流超过示例额定值 10 A，持续过载使保护器动作。" },
    leak: { name: "水壶漏电", title: "电流没超过 10 A，插座支路为何跳闸？", prompt: "观察跳闸前相线、中性线电流之差。再到教材对照中查看三脚插头的保护线接到哪里。", why: "水壶的相线与金属外壳之间绝缘损坏，部分电流经保护线返回。漏电保护装置检测到相线与中性线的电流不平衡并切断支路。" },
    "neutral-open": { name: "照明中性线断路", title: "照明分路开关仍合闸，两盏灯为何都不亮？", prompt: "保持两只灯开关闭合，用虚拟测电笔分别检查照明支路的相线和中性线测点，比较灯的状态。", why: "照明支路公共中性线断开，两盏灯都失去回路。开关闭合时，断点下游的中性线经灯丝与相线相连，虚拟测电笔在此处也会发光。" }
  };
  const faults = Object.keys(scenes).filter(id => id !== "normal");
  const branchNames = {main:"总开关", socket:"插座支路", ac:"空调支路", lighting:"照明支路"};
  const partNames = { meter:"电能表",main:"总开关",socket:"插座分路保护器","ac-breaker":"空调分路开关",lighting:"照明分路开关",outlet1:"风扇插座",outlet2:"水壶插座","outlet-ac":"空调插座",fan:"电风扇",kettle:"电热水壶",ac:"空调",lamp1:"灯 1",lamp2:"灯 2",switch1:"灯 1 开关",switch2:"灯 2 开关",earth:"保护线" };
  const partFacts = {
    meter:"电能表装在家庭电路的进户处，累计记录用电器消耗的电能，常用单位为 kW·h。",
    main:"总开关控制三条分支。断开总开关后，各分支停止供电，电源侧的进户相线仍有电。",
    socket:"这只带漏保的空气开关兼有两种保护。过载或短路可触发过流保护，L、N 电流之差达到示例值 30 mA 可触发漏电保护。跳闸后，其他支路仍可工作。",
    "ac-breaker":"教材图中的空调专用回路由普通空气开关控制。它保护过载和短路。按现行住宅项目规范，新建住宅的空调插座回路还须设剩余电流保护，详见“空开与漏保”。",
    lighting:"照明支路的普通空气开关在持续过载或短路时切断电源。它没有专门的漏电检测功能。每盏灯的相线开关负责手动通断。",
    outlet1:"正对三孔插座，左孔接中性线，右孔接相线，上孔接保护线。",
    outlet2:"水壶的金属外壳通过三脚插头与保护线相连。正常工作电流经过相线和中性线。",
    "outlet-ac":"空调插座接在专用分支上，保护线与设备的金属外壳相连。",
    fan:"电风扇与电热水壶在插座支路中并联。本实验取工作功率 60 W。",
    kettle:"电热水壶的示例功率为 1800 W。在 220 V 下，它工作时会使该支路电流增加约 8.18 A。",
    ac:"空调示例功率为 1200 W。空调分路开关和用电器自身的开关都闭合时，空调才能工作。",
    lamp1:"灯 1 的示例功率为 40 W。可用自己的开关控制，灯丝断开时即使开关闭合也无法发光。",
    lamp2:"灯 2 的示例功率为 40 W。它和灯 1 并联，共用照明支路的供电线路。",
    switch1:"灯 1 的开关与灯串联，接在相线与灯之间。断开它只切断灯 1 的工作回路。",
    switch2:"灯 2 的开关与灯串联，接在相线与灯之间。断开它只切断灯 2 的工作回路。",
    earth:"保护线绕过电能表和各开关，连接三孔插座的保护孔。用电器正常工作时，保护线不承担工作电流。"
  };
  const testNames = {"supply-L":"进户相线","supply-N":"进户中性线",PE:"保护线","lighting-L":"照明支路相线","lighting-N":"照明支路中性线（灯侧）","socket-L":"插座支路相线","socket-N":"插座支路中性线","ac-L":"空调支路相线","ac-N":"空调支路中性线","lamp1-L":"灯 1 开关与灯之间","lamp2-L":"灯 2 开关与灯之间"};
  testNames["main-L"] = "总开关出线侧相线";
  testNames["main-N"] = "总开关出线侧公共中性线";
  const breakerIds = {main:"main",lighting:"lighting",socket:"socket","ac-breaker":"ac"};
  const switchIds = {switch1:"lamp1",switch2:"lamp2"};
  const branchParts = {main:"main",lighting:"lighting",socket:"socket",ac:"ac-breaker"};
  let state = circuit.create(), challenge = false, solved = false, probeMode = false;
  let building = true;
  let selected = null, testPoint = null, taskNumber = 0, questionOrder = [];
  let probeContact = null;
  const camera = HomeViewport.attach({scroll:$("drawing-scroll"), drawing:$("drawing"),
    smaller:$("smaller"), larger:$("larger"), fit:$("fit"), scale:$("zoom"), hint:document.querySelector(".scroll-help")});
  let note = "", feedback = "", exploreScene = "normal";
  const sceneMenu = $("scenario");
  for (const [id, scene] of Object.entries(scenes)) {
    sceneMenu.add(new Option(scene.name,id));
    if (id !== "normal") $("answer").add(new Option(scene.name,id));
  }
  $("answer").add(new Option("选择可能的原因",""),0);
  const pressed = (id,value) => $(id).setAttribute("aria-pressed", String(value));
  const diagramOptions = () => ({onPart: selectPart, onProbe: measure, probeMode, selected: testPoint || selected,
    contact: probeMode && testPoint && probeContact ? {...probeContact,live:circuit.probe(state,testPoint).live} : null,
    labels:true, zoom:1, challenge: challenge && !solved});
  function paintDiagram() {
    HomeProbeTool.disconnect();
    window.HomeDiagram.render($("drawing"), state, diagramOptions());
    camera.refresh();
  }
  function tripEvidence() {
    const trip = state.lastTrip;
    if (!trip) return "";
    const sample = trip.reason === "short" ? "电流瞬间急剧增大，超出量程" : "工作负载电流约 " + trip.current.toFixed(2) + " A，相线和中性线电流之差约 " + trip.leakage + " mA";
    return "上次跳闸前的虚拟采样：" + branchNames[trip.branch] + "，" + sample + "。";
  }
  function renderDetail() {
    $("probe-closeup").hidden = !probeMode;
    $("probe-instruction").hidden = !probeMode;
    $("lift-probe").hidden = !testPoint;
    if (probeMode) {
      $("detail-heading").textContent = "虚拟测电笔";
      const r = testPoint && circuit.probe(state,testPoint);
      $("detail-title").textContent = r ? testNames[testPoint] : "选择一个测点";
      $("probe-closeup").innerHTML = HomeProbeTool.closeup(Boolean(r?.live));
      $("detail-text").textContent = r ? (challenge && !solved ? (r.live ? "氖管发光。" : "氖管不发光。") : r.text) : "手指按住金属笔卡，笔尖对准导体。选择一个测点开始观察。";
    } else {
      $("detail-heading").textContent = "元件观察";
      $("detail-title").textContent = selected ? partNames[selected] : "从进户线开始";
      $("detail-text").textContent = selected ? partFacts[selected] : "沿相线经过电能表、总开关，找到三个并联的分支。点击图中的元件可查看其作用。";
    }
  }
  function render() {
    const data = circuit.read(state);
    const tripped = Object.values(state.trips).some(Boolean);
    const overall = $("overall");
    overall.className = "state-chip " + (!state.breakers.main ? "off" : tripped ? "fault" : "");
    overall.lastElementChild.textContent = !state.breakers.main ? "总闸断开" : tripped ? "支路跳闸" : "总闸合闸";
    $("amps").textContent = data.current.toFixed(2);
    $("volts").textContent = data.voltage;
    $("watts").textContent = data.power.toLocaleString("zh-CN");
    for (const row of $("switches").children) {
      const branch = row.dataset.branch;
      const badge = row.lastElementChild;
      badge.textContent = state.trips[branch] ? "跳闸" : state.breakers[branch] ? "合闸" : "断开";
      badge.className = state.trips[branch] ? "trip" : state.breakers[branch] ? "" : "open";
      row.setAttribute("aria-label",branchNames[branch] + "，" + badge.textContent + "，点击切换");
    }
    pressed("challenge",!building && challenge);
    pressed("explore",!building && !challenge);
    const task=$("task"), rail=document.querySelector(".rail"), layout=document.querySelector(".layout");
    if (challenge && task.parentElement !== rail) rail.prepend(task);
    if (!challenge && task.parentElement !== layout) layout.append(task);
    pressed("probe",probeMode); pressed("operate",!probeMode);
    sceneMenu.hidden = $("scene-label").hidden = challenge;
    $("next").hidden = !challenge;
    $("board-note").textContent = note || (probeMode ? "仅作屏幕模拟。图上的测点代表可接触的导体测试端，氖管不亮不能证明真实线路可触摸。" : "点开关切换通断，点电表、插座或保护线查看用途。");
    const scene = scenes[state.scenario];
    $("task-label").textContent = challenge ? "故障挑战 · 第 " + taskNumber + " 题" : "观察任务";
    $("task-title").textContent = challenge ? (solved ? "判断正确 · " + scene.name : "根据电路现象，找出故障原因。") : scene.title;
    $("task-text").textContent = (challenge ? (solved ? scene.why : "先看哪些用电器停止工作，再查开关状态。必要时使用虚拟测电笔。") : scene.prompt) + (tripEvidence() ? " " + tripEvidence() : "");
    $("answer-area").hidden = !challenge || solved;
    $("repair").hidden = !state.fault || (challenge && !solved);
    $("feedback").textContent = feedback;
    paintDiagram();
    renderDetail();
  }
  function initScene(id) {
    state = circuit.create(id); selected = null; testPoint = null; solved = false;
    probeMode = false; note = ""; feedback = "";
    $("answer").value = ""; render();
  }
  function selectPart(id) {
    if (!partNames[id]) return;
    selected = id; testPoint = null;
    const branch = breakerIds[id], load = switchIds[id] || (Object.hasOwn(circuit.watts,id) ? id : null);
    if (branch) {
      state = circuit.act(state,"toggleBreaker",branch);
      note = state.trips[branch] ? branchNames[branch] + "再次跳闸。观察跳闸前的模拟记录。" : branchNames[branch] + (state.breakers[branch] ? "已合闸。" : "已断开。");
    } else if (load) {
      state = circuit.act(state,"toggleLoad",load);
      note = partNames[load] + "的开关已" + (state.loads[load] ? "闭合" : "断开") + "，" + (circuit.read(state).active[load] ? "用电器正在工作。" : "用电器未工作。");
    } else note = partNames[id] + " · " + partFacts[id];
    if (!state.fault && state.scenario!=="normal" && state.breakers.main && state.breakers[["leak","overload"].includes(state.scenario)?"socket":"lighting"]) {
      feedback = "故障已排除，原故障支路已恢复供电。" + scenes[state.scenario].why;
    }
    render();
  }
  function measure(id,location) {
    if (!Object.hasOwn(testNames,id)) return;
    testPoint = id;
    probeContact = location;
    note = testNames[id] + " · " + (circuit.probe(state,id).live ? "氖管发光。" : "氖管不发光。");
    render();
  }
  for (const [id,name] of Object.entries(branchNames)) {
    const b = document.createElement("button"); b.className="sw-row"; b.dataset.branch=id;
    b.innerHTML="<span></span><span></span>"; b.firstElementChild.textContent=name;
    b.onclick=()=>{probeMode=false;selectPart(branchParts[id]);}; $("switches").append(b);
  }
  sceneMenu.onchange = () => {exploreScene = sceneMenu.value; initScene(exploreScene);};
  function nextChallenge() {
    const previous = state.scenario;
    if (!questionOrder.length) {
      questionOrder = faults.slice();
      for (let i=questionOrder.length-1;i>0;i--) {
        const j=Math.floor(Math.random()*(i+1));
        [questionOrder[i],questionOrder[j]]=[questionOrder[j],questionOrder[i]];
      }
      if (questionOrder[0]===previous) [questionOrder[0],questionOrder[1]]=[questionOrder[1],questionOrder[0]];
    }
    taskNumber++; initScene(questionOrder.shift());
  }
  function chooseMode(mode) {
    building = mode === "build";
    $("builder").hidden = !building;
    $("textbook-workspace").hidden = building;
    pressed("build",building);
    $("mode-intro").textContent = {
      build: "拖入一只电器，观察干路电流怎样改变。",
      explore: "断开一条支路，哪些用电器还在工作？",
      challenge: "看灯的亮灭、开关的位置和测电笔读数，找出故障。"
    }[mode];
    if (building) {
      pressed("challenge",false);
      pressed("explore",false);
      window.HomeBuilder.show();
    } else if (mode === "challenge" && !challenge) {
      challenge = true;
      nextChallenge();
    } else if (mode === "explore" && challenge) {
      challenge = false;
      initScene(exploreScene);
    } else {
      render();
    }
  }
  for (const mode of ["build","explore","challenge"]) $(mode).onclick=()=>chooseMode(mode);
  $("next").onclick=nextChallenge;
  $("reset").onclick=()=>initScene(state.scenario);
  for (const [id,mode] of [["probe",true],["operate",false]]) $(id).onclick=()=>{
    probeMode=mode;testPoint=null;note="";render();
  };
  $("check").onclick=()=>{
    const choice = $("answer").value;
    solved = choice === state.scenario;
    feedback = solved ? "可以模拟排除故障，再检查支路能否恢复供电。" : choice ? "这个原因与当前现象不符。对照灯的工作状态、分闸位置和测电结果，再试一次。" : "请先选择一个故障原因。";
    render();
  };
  $("repair").onclick=()=>{
    const branch = ["overload","leak"].includes(state.fault) ? "socket" : "lighting";
    if (state.breakers.main && state.breakers[branch]) {
      feedback = "请先在图中断开" + branchNames[branch] + "的分路开关或总开关，再模拟排故。";
    } else {
      const cause = state.fault;
      state=circuit.act(state,"repair");
      const fixed = {"lamp-open":"已更换断丝灯泡",short:"已清除相线与中性线间的短接",overload:"已移除额外电暖器",leak:"已修复水壶的绝缘","neutral-open":"已恢复照明支路中性线的连接"};
      feedback=fixed[cause]+"。合上断开的开关，观察哪些用电器恢复工作。";
      note=feedback;
    }
    render();
  };
  const refs = {
    distribution:[["distribution","图 19.2-11　家庭电路配电示意图","139"]],
    schematic:[["schematic","图 19.2-9　家庭电路简化图","138"]],
    parts:[["fuse","图 19.2-2　熔断器","135"],["breaker","图 19.2-3　一种常见的低压断路器","135"],["socket","图 19.2-7　三孔插座和三脚插头","137"],["rcd","图 19.2-8　漏电保护器","137"]]
  };
  function showReference(view="distribution") {
    $("dialog-title").textContent="教材对照";
    const body=$("reference-body");
    body.innerHTML='<div class="ref-tabs"></div><div id="figures"></div><p>来源：人教版《物理》九年级全一册，第十九章。</p>';
    for (const [key,name] of [["distribution","配电示意图"],["schematic","家庭电路简化图"],["parts","元件实物与接线"]]) {
      const b = document.createElement("button");
      b.textContent = name;
      b.setAttribute("aria-pressed", String(key === view));
      b.onclick = () => {
        showReference(key);
        body.querySelector('[aria-pressed="true"]').focus();
      };
      body.firstElementChild.append(b);
    }
    const figures = $("figures");
    figures.className = view === "parts" ? "ref-grid" : "";
    for (const [file,label,page] of refs[view]) {
      const figure = document.createElement("figure");
      const img = document.createElement("img");
      const caption = document.createElement("figcaption");
      img.src = "assets/textbook-" + file + ".webp";
      img.alt = label;
      caption.textContent = label + " · 第 " + page + " 页";
      figure.append(img, caption);
      figures.append(figure);
    }
    if (!$("reference").open) $("reference").showModal();
  }
  $("book").onclick=()=>showReference();
  function showProtectionGuide() {
    $("dialog-title").textContent = "空气开关与漏电保护器";
    const body = $("reference-body");
    body.replaceChildren($("protection-content").content.cloneNode(true));
    for (const button of body.querySelectorAll("[data-protection-scene]")) {
      button.onclick = () => {
        const id = button.dataset.protectionScene;
        $("reference").close();
        chooseMode("explore");
        sceneMenu.value = exploreScene = id;
        initScene(id);
        sceneMenu.focus({preventScroll:true});
      };
    }
    $("reference").showModal();
  }
  document.querySelectorAll("[data-protection-guide]").forEach(button => {
    button.onclick = showProtectionGuide;
  });
  $("assumptions").onclick=()=>{
    $("dialog-title").textContent="模型说明";
    if (building) {
      $("reference-body").innerHTML = `<h3>配电板与电源线</h3>
        <p>红色 L 是相线，蓝色 N 是中性线，绿色 PE 是保护线。接通 L 和 N 构成工作回路。三线用电器的 PE 接金属外壳，缺失 PE 时电器仍可能工作。进户线、电能表、总开关及三条分支属于配电板的固定部分。</p>
        <p>每根导线连接同线别的出线端与进线端。一个出线端可分接多条线，每个进线端接一根线。本模式限同一支路的正常配线与断线，短路和外壳漏电现象可在“教材探究”中观察。电能表按模拟用电时间累计电能。</p>
        <h3>功率、电流与跳闸</h3>
        <p>进户电压取 220 V 有效值，功率因数取 1，忽略线损。各支路电流等于正在工作的电器总功率除以 220 V。示例额定电流为插座支路 10 A、照明支路 10 A、空调支路 16 A、总开关 32 A。</p>
        <p>超过额定电流时，模拟器压缩热脱扣的等待过程，优先切除过载支路。跳闸后，先减少负荷，再手动合闸。真实装置的动作时间取决于过载程度和保护器特性。</p>`;
      $("reference").showModal();
      return;
    }
    $("reference-body").innerHTML="<h3>线路与测量</h3><p>接线依据教材图 19.2-11 重绘。图中长度、元件大小和位置按教学需要调整。颜色和字母用于区分导线。测电笔只显示理想条件下氖管是否发光，不能显示电压数值，也不能用来确认真实线路可以接触。</p><h3>电流与功率</h3><p>进户端交流电压取有效值 220 V，忽略线路电阻，假设用电器功率因数为 1。工作时按给定功率计算，干路电流 I = P总 / U。图中的电能表用于识别元件，右侧读数由虚拟仪表给出。</p><h3>保护装置</h3><p>本例取总开关 32 A、插座支路 10 A、空调支路 16 A、照明支路 10 A。插座支路采用兼有过电流保护的漏电保护器，示例剩余动作电流为 30 mA。漏电情境取水壶经保护线产生 60 mA 漏电。模型假设故障由本支路优先切除，跳过热脱扣等待过程。短路电流受真实线路阻抗限制，本实验只作定性判断。</p><p>进入故障情境时，保护器已执行动作。实时读数表示动作后的稳态，跳闸前的虚拟采样用于对照。操作仅限屏幕模拟。</p>";
    $("reference").showModal();
  };
  $("close-dialog").onclick=()=>$("reference").close();
  $("lift-probe").onclick = () => {
    testPoint = null;
    probeContact = null;
    note = "";
    render();
  };
  $("probe-guide").onclick = () => {
    $("dialog-title").textContent = "测电笔的握法与读数";
    const reading = testPoint ? circuit.probe(state,testPoint) : null;
    $("reference-body").innerHTML = `<div class="probe-guide-model">${HomeProbeTool.gripGuide(Boolean(reading?.live))}</div>
      <p><b>手指按住金属笔卡，其余手指握住绝缘笔身。</b>前端金属笔尖接触被测导体，手指避开笔尖。透过观察窗看氖管是否发光。</p>
      <figure><img src="${HomeProbeArt.source}" alt="教材测电笔结构、正确与错误握法"><figcaption>人教版《物理》九年级全一册 · ${HomeProbeArt.caption}</figcaption></figure>`;
    $("reference").showModal();
  };
  $("reference").onclick=e=>{if(e.target===$("reference") && (e.offsetX<0||e.offsetX>e.target.clientWidth||e.offsetY<0||e.offsetY>e.target.clientHeight)) e.target.close();};
  chooseMode(location.hash === "#textbook" ? "explore" : location.hash === "#challenge" ? "challenge" : "build");
})();
