import { generatorParts, createGenerator, sampleGenerator } from './generator.js';
import { plants, createLandscape, disposePlant } from './plants.js';
import { majorSites } from './sites-major.js';
import { renewableSites } from './sites-renewable.js';
import { otherSites } from './sites-other.js';
import { createGrid, gridParts, gridRoutes } from './power-grid.js';
import { createViewer } from './viewer.js';
import { icon, applyIcons } from './icons.js';
import { mountLessons } from './lessons.js';
import { REFERENCE_OMEGA, IDLE_MS, VoltageRecord, dragSpeed } from './hand-drive.js';

const $ = (id) => document.getElementById(id);
const tau = 2 * Math.PI,
  initial = 68,
  generator = { id: 'generator', name: '交流发电机', parts: generatorParts };
const catalog = [generator, ...plants],
  models = new Map();
const sites = {...majorSites,...renewableSites,...otherSites};
let layer='site', target='home', gridModel, gridStationId;
let scene = generator,
  selected = '',
  model,
  viewer,
  degrees = initial,
  sign = 1,
  playing = false,
  last = 0;
const speeds = () => Number($('speed').value);
const isGenerator = () => scene.id === 'generator';
function partsInView() {
  if (isGenerator()) return scene.parts;
  if (layer === 'grid') return gridParts;
  return layer === 'equipment' ? sites[scene.id].interiorParts : sites[scene.id].parts;
}
const defaultPart=()=>isGenerator()?'coil':layer==='grid'?'source':partsInView()[0].id;
const record = new VoltageRecord();
let drive = 'manual',
  handSpeed = 0,
  held = 0,
  drag = false,
  dragTime = 0,
  pendingAngle = 0;
const manual = () => isGenerator() && drive === 'manual';
const polarity = () => ($('flip-field').checked ? -1 : 1);
const wrap = (a) => ((a % 360) + 360) % 360;
const fmt = (v) => (Math.abs(v) < 0.005 ? '0.00' : (v > 0 ? '+' : '−') + Math.abs(v).toFixed(2));
applyIcons();
const refList = [
  ['国家发展改革委 · 供电营业规则（供电电压）','https://zfxxgk.ndrc.gov.cn/wap/iteminfo.jsp?id=20347'],
  ['生态环境部 · 电磁辐射科普（发电、输电和配电）','https://nnsa.mee.gov.cn/ztzl/haqshmhsh/hyfsaqkp/cbw/202406/P020250425581376718613.pdf#page=33'],
  [
    'OpenStax 大学物理 · 发电机与电磁感应',
    'https://openstax.org/books/university-physics-volume-2/pages/13-6-electric-generators-and-back-emf',
  ],
  [
    '美国能源信息署 · 发电原理',
    'https://www.eia.gov/energyexplained/electricity/how-electricity-is-generated.php',
  ],
  ['美国地质调查局 · 火电厂与冷却用水', 'https://pubs.usgs.gov/chapter11/chapter11J.html'],
  ['美国核管理委员会 · 压水堆', 'https://www.nrc.gov/reactors/power/pwrs'],
  [
    '美国能源部 · 光伏与逆变器',
    'https://www.energy.gov/cmei/systems/solar-integration-inverters-and-grid-services-basics',
  ],
  ['美国能源部 · 风力机', 'https://www.energy.gov/cmei/systems/how-do-wind-turbines-work'],
  ['美国能源部 · 地热发电', 'https://www.energy.gov/hgeo/geothermal/geothermal-electricity-generation'],
  ['美国能源信息署 · 潮汐能', 'https://www.eia.gov/energyexplained/hydropower/tidal-power.php'],
  [
    '美国能源部 · 塔式光热电站',
    'https://www.energy.gov/cmei/systems/power-tower-system-concentrating-solar-thermal-power-basics',
  ],
  ['美国能源部 · 燃气轮机电站', 'https://www.energy.gov/hgeo/how-gas-turbine-power-plants-work'],
];
for (const [name, url] of refList) {
  const a = document.createElement('a');
  a.textContent = name;
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  $('refs').append(a);
}
$('notes').onclick = () => $('guide').showModal();
$('close-notes').onclick = () => $('guide').close();
$('guide').onclick = (e) => {
  if (e.target === $('guide')) {
    const b = $('guide').getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
      $('guide').close();
  }
};
function navLabel(text) {
  const h = document.createElement('p');
  h.className = 'nav-head';
  h.textContent = text;
  $('scenarios').append(h);
}
for (const [i, item] of catalog.entries()) {
  if (!i) navLabel('原理实验');
  if (i === 1) navLabel('发电厂类型');
  const b = document.createElement('button');
  b.className = 'scenario';
  b.dataset.scene = item.id;
  b.innerHTML =
    '<i>' + icon(item.id === 'gas' ? 'thermal' : item.id === 'csp' ? 'solar' : item.id) + '</i><span></span>';
  b.lastChild.textContent = item.name;
  if(sites[item.id]) b.title=sites[item.id].station;
  b.onclick = () => {
    if (scene.id !== item.id) {
      history.replaceState(null, '', '#' + item.id);
      openScene(item);
    }
  };
  $('scenarios').append(b);
}
const routes = [
  {
    name: '燃煤发电',
    ids: ['fuel', 'boiler', 'turbine', 'generator'],
    color: '#ea9655',
    note: '煤燃烧放热。沿橙色主蒸汽管找到汽轮机，再沿转轴找到发电机。蒸汽推叶片，转轴传递机械能。',
  },
  {
    name: '汽水循环',
    ids: ['boiler', 'turbine', 'condenser', 'pump', 'boiler'],
    color: '#64a9d3',
    note: '做功后的乏汽沿银灰色管道进入凝汽器，放热液化。凝结水沿蓝色管路经泵送回锅炉，再次受热。',
  },
  {
    name: '江水直流冷却',
    ids: ['cooling', 'condenser', 'cooling'],
    color: '#61c9be',
    note: '沿青绿色管道观察取水、换热和排水。江水在凝汽器管内流过，带走管外乏汽的热量，再排回长江；凝结水经给水系统回到锅炉。',
  },
  {
    name: '烟气排放',
    ids: ['boiler', 'chimney'],
    color: '#adb6bd',
    note: '从锅炉沿烟道找到净化设备和烟囱。燃烧烟气经过处理后排出，凝汽器的冷却水沿另一条水路回到长江。',
  },
];
function showRoute(n, focus = true) {
  const route = routes[n];
  $('thermal-guide').style.setProperty('--route', route.color);
  for (const [i, b] of Array.from($('routes').children).entries())
    b.setAttribute('aria-pressed', String(i === n));
  $('route-note').textContent = route.note;
  $('stations').replaceChildren();
  for (const [i, id] of route.ids.entries()) {
    if (i) {
      const a = document.createElement('i');
      a.textContent = '→';
      $('stations').append(a);
    }
    const b = document.createElement('button');
    b.dataset.stop = id;
    b.textContent = partsInView().find((p) => p.id === id).name;
    b.onclick = () => pick(id, true);
    $('stations').append(b);
  }
  if (focus) pick(route.ids[0], true);
}
for (const [i, route] of routes.entries()) {
  const b = document.createElement('button');
  b.textContent = route.name;
  b.onclick = () => showRoute(i);
  $('routes').append(b);
}
function pick(id, fromModel = false, preserveView = false) {
  const item = partsInView().find((p) => p.id === id);
  if (!item) return;
  selected = id;
  for (const b of $('parts').children) b.setAttribute('aria-pressed', String(b.dataset.part === id));
  $('part-name').textContent = item.name;
  $('part-role').textContent = item.role;
  $('part-detail').textContent = item.detail;
  const go=$('part-action');
  go.hidden=isGenerator()||!(layer==='site'||layer==='grid'&&gridRoutes[target].steps.includes(id)&&id!==target);
  if(!go.hidden){
    if(layer==='site'){
      go.textContent=id==='export'?'追踪并网后的电能 →':'在原位透视设备 →';
      go.onclick=()=>changeLayer(id==='export'?'grid':'equipment');
    }
    else {const path=gridRoutes[target].steps, next=path[path.indexOf(id)+1];
      go.textContent='下一站 · '+gridParts.find(x=>x.id===next).name+' →';
      go.onclick=()=>pick(next,true);
    }
  }
  if(layer==='grid'&&!isGenerator()){
    if(gridRoutes[id]&&id!==target) setTarget(id,false);
    for(const step of $('grid-steps').querySelectorAll('button'))step.setAttribute('aria-pressed',String(step.dataset.id===id));
  }
  for (const stop of $('stations').querySelectorAll('button'))
    stop.setAttribute('aria-pressed', String(stop.dataset.stop === id));
  const touch = $('touch-detail');
  touch.hidden = !fromModel || !matchMedia('(max-width:670px)').matches;
  if (!touch.hidden) {
    touch.querySelector('strong').textContent = item.name;
    touch.querySelector('p').textContent = item.role + ' ' + item.detail;
  }
  if (!isGenerator() && layer === 'equipment') {
    const parts = partsInView();
    const index = parts.indexOf(item);
    $('inside-step').textContent = (index + 1) + ' / ' + parts.length + '　' + item.name;
    $('inside-prev').disabled = index === 0;
    $('inside-next').disabled = index === parts.length - 1;
  }
  viewer?.setPart(id, item.name, preserveView);
  viewer?.draw(true);
}
function renderTrace() {
  if (!isGenerator()) return;
  if (manual()) {
    const { scale, coordinates } = record.points();
    const path = 'M' + coordinates.map(([x, y]) => x.toFixed(1) + ' ' + y.toFixed(1)).join(' L');
    $('trace').setAttribute('d', path);
    $('area').setAttribute('d', path + ' L600 48 L' + coordinates[0][0].toFixed(1) + ' 48 Z');
    document.querySelector('.yaxis').firstElementChild.textContent = '+' + scale;
    document.querySelector('.yaxis').lastElementChild.textContent = '−' + scale;
    $('probe').setAttribute('x1', 600);
    $('probe').setAttribute('x2', 600);
    $('probe-dot').setAttribute('cx', 600);
    $('probe-dot').setAttribute('cy', coordinates.at(-1)[1]);
    return;
  }
  document.querySelector('.yaxis').firstElementChild.textContent = '+2';
  document.querySelector('.yaxis').lastElementChild.textContent = '−2';
  const coords = [];
  for (let a = 0; a <= 360; a += 3)
    coords.push(
      ((a / 360) * 600).toFixed(2) +
        ' ' +
        waveY(sampleGenerator((a * tau) / 360, sign * speeds(), true, polarity()).emf).toFixed(2)
    );
  const path = 'M' + coords.join(' L');
  $('trace').setAttribute('d', path);
  $('area').setAttribute('d', path + ' L600 48 L0 48 Z');
}
function waveY(value) {
  return 48 - value * 19.5;
}
$('grids').innerHTML =
  [9, 28.5, 48, 67.5, 87]
    .map(
      (y) =>
        '<path d="M0 ' +
        y +
        ' H600" stroke="' +
        (y === 48 ? '#4e636b' : '#27343e') +
        '" stroke-dasharray="' +
        (y === 48 ? '4 4' : '2 5') +
        '"/>'
    )
    .join('') +
  [0, 150, 300, 450, 600]
    .map((x) => '<path d="M' + x + ' 2 V94" stroke="#34424a" stroke-dasharray="2 5"/>')
    .join('');
function readout(time = performance.now()) {
  const radians = (degrees * tau) / 360,
    signed = manual() ? handSpeed : sign * speeds();
  if (isGenerator()) {
    model?.update(radians, signed, $('field').checked, $('closed').checked, manual(), polarity(),
      manual() ? !!(held || drag) : playing);
    const sample = sampleGenerator(radians, signed, $('closed').checked, polarity());
    const magnitude = Math.abs(sample.current);
    const direction = $('wire-direction');
    direction.hidden = magnitude <= 0.005;
    if (!direction.hidden) {
      const text = sample.current > 0 ? '开关 → 灯泡' : '灯泡 → 开关';
      if (direction.textContent !== text) direction.textContent = text;
    }
    const diagramDots = $('diagram-dots');
    diagramDots.style.display = magnitude > 0.005 ? '' : 'none';
    diagramDots.setAttribute('stroke-dashoffset', String(-8 * (model?.currentDotPhase ?? 0)));
    $('circuit-switch').setAttribute('d', $('closed').checked ? 'M104 18H135' : 'M104 17l28 -12');
    $('circuit-arrow').style.display = magnitude > 0.005 ? '' : 'none';
    $('circuit-arrow').setAttribute(
      'transform',
      'translate(173 18) scale(' + (sample.current < 0 ? -1 : 1) + ' 1)'
    );
    $('circuit-bulb').setAttribute(
      'fill',
      magnitude > 0.015 ? 'hsl(43 100% ' + (97 - 39 * Math.min(1, magnitude * magnitude)) + '%)' : 'white'
    );
    $('voltage').textContent = fmt(sample.emf);
    $('current').textContent = fmt(sample.current);
    $('angle').textContent = Math.round(degrees) + '°';
    $('phase').value = String(Math.round(degrees));
    $('bench-closed').checked = $('closed').checked;
    if (manual()) {
      $('manual-angle').textContent = $('angle').textContent;
      $('manual-current').textContent = fmt(sample.current);
      const bright = Math.abs(sample.current) > 0.015;
      $('lamp-state').textContent = bright ? '灯丝发光' : '灯泡熄灭';
      $('manual-stats').classList.toggle('lamp-on', bright);
      $('manual-motion').textContent =
        signed === 0
          ? '摇柄静止'
          : (signed > 0 ? '正摇 ' : '反摇 ') + (Math.abs(signed) * 15).toFixed(0) + ' 转/分';
      $('status').textContent = signed === 0 ? '等待摇动' : '手摇发电中';
      $('viewport').classList.toggle('playing', signed !== 0);
      if (held || drag || record.samples.at(-1)?.value) record.add(time, sample.emf);
      renderTrace();
    } else {
      const x = (degrees / 360) * 600;
      $('probe').setAttribute('x1', x);
      $('probe').setAttribute('x2', x);
      $('probe-dot').setAttribute('cx', x);
      $('probe-dot').setAttribute('cy', waveY(sample.emf));
    }
  } else model?.update(radians, signed);
  viewer?.draw(true);
}
function playState() {
  $('play').firstElementChild.innerHTML = icon(playing ? 'pause' : 'play');
  $('play').lastElementChild.textContent = playing ? '暂停' : '播放';
  $('play').setAttribute('aria-label', playing ? '暂停' : '播放');
  $('status').textContent = playing
    ? sign === 1
      ? '运行中'
      : isGenerator()
        ? '反转中'
        : '倒放中'
    : isGenerator()
      ? '匀速定格'
      : '已暂停';
  $('viewport').classList.toggle('playing', playing);
}
function directionState() {
  $('reverse').setAttribute('aria-pressed', String(sign < 0));
  const action = isGenerator()
    ? sign > 0
      ? '切换为反转'
      : '切换为正转'
    : sign > 0
      ? '倒放演示'
      : '正放演示';
  $('reverse').title = action;
  $('reverse').setAttribute('aria-label', action);
}
function reset() {
  viewer?.cancelCrankDrag();
  stopHand(false);
  record.clear();
  degrees = isGenerator() ? initial : 0;
  sign = 1;
  playing = false;
  last = 0;
  $('speed').value = '1';
  $('closed').checked = true;
  $('field').checked = false;
  $('flip-field').checked = false;
  updateModeControls();
  viewer?.home();
  $('view').lastElementChild.textContent = '正视图';
  directionState();
  playState();
  renderTrace();
  readout();
  if (scene.id === 'thermal'&&layer==='equipment') showRoute(0, false);
  pick(defaultPart());
}
function updateModeControls() {
  const gen = isGenerator(),
    hand = manual();
  document.body.dataset.drive = gen ? drive : 'plant';
  if (gen) $('model-note').textContent = hand
    ? '光点沿约定电流方向移动，松手即停。电压、电流都是相对值，1 对应每 4 秒转一周时各自的峰值。'
    : '1× 转速下每 4 秒转一周，电压、电流各以此转速下的峰值为 1。光点沿约定电流方向移动。';
  $('manual-controls').hidden = $('manual-stats').hidden = !hand;
  $('auto-controls').hidden = hand;
  $('generator-mode').hidden = $('inquiry').hidden = !gen;
  $('manual-mode').setAttribute('aria-pressed', String(hand));
  $('auto-mode').setAttribute('aria-pressed', String(gen && !hand));
  $('plot-title').textContent = hand ? '手摇电压记录' : '感应电压与转角';
  $('wave').setAttribute('aria-label', hand ? '最近六秒实际摇动产生的电压' : '匀速演示时感应电压随转角变化');
  const ticks = hand ? ['−6 s', '−4.5 s', '−3 s', '−1.5 s', '0 s'] : ['0°', '90°', '180°', '270°', '360°'];
  document.querySelectorAll('.axis span').forEach((el, i) => (el.textContent = ticks[i]));
  $('crank-tag').hidden = !hand || !viewer;
}
function setDrive(next) {
  if (!isGenerator() || drive === next) return;
  viewer?.cancelCrankDrag();
  stopHand(false);
  playing = false;
  drive = next;
  record.clear();
  last = 0;
  updateModeControls();
  playState();
  renderTrace();
  readout();
}
function stopHand(refresh = true) {
  const moving = held || drag || handSpeed;
  held = 0;
  drag = false;
  handSpeed = 0;
  pendingAngle = 0;
  for (const id of ['hold-forward', 'hold-back']) $(id).classList.remove('held');
  if (refresh && moving && manual()) readout();
}
function startHold(direction) {
  if (!manual()) return;
  stopHand(false);
  held = direction;
  handSpeed = direction;
  last = performance.now();
  record.add(last, 0);
  $(held > 0 ? 'hold-forward' : 'hold-back').classList.add('held');
  readout(last);
}
for (const [id, direction] of [
  ['hold-forward', 1],
  ['hold-back', -1],
]) {
  const button = $(id);
  button.onpointerdown = (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    e.preventDefault();
    button.focus({ preventScroll: true });
    button.setPointerCapture(e.pointerId);
    startHold(direction);
  };
  button.onpointerup =
    button.onpointercancel =
    button.onlostpointercapture =
      () => {
        if (held === direction) stopHand();
      };
  button.onkeydown = (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (!e.repeat) startHold(direction);
    }
  };
  button.onkeyup = (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      stopHand();
    }
  };
  button.onblur = () => {
    if (held === direction) stopHand();
  };
}
$('manual-mode').onclick = () => setDrive('manual');
$('auto-mode').onclick = () => setDrive('auto');
$('manual-reset').onclick = reset;
$('bench-closed').onchange = () => {
  $('closed').checked = $('bench-closed').checked;
  readout();
};
$('focus-part').onclick = () => {
  viewer?.focusPart();
  $('view').lastElementChild.textContent = '正视图';
};
function expand(on) {
  viewer?.cancelCrankDrag();
  document.body.classList.toggle('expanded', on);
  const label = on ? '退出放大' : '放大观察';
  $('expand').setAttribute('aria-pressed', String(on));
  $('expand').setAttribute('aria-label', label);
  $('expand').title = label;
  $('expand').lastElementChild.textContent = label;
  viewer?.invalidate();
}
$('expand').onclick = () => expand(!document.body.classList.contains('expanded'));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.body.classList.contains('expanded')) {
    expand(false);
    $('expand').focus();
  }
});
window.addEventListener('blur', () => stopHand());
document.addEventListener('visibilitychange', () => {
  last = 0;
  if (document.hidden) stopHand();
});
function writeLink(){
  const hash=scene.id+(isGenerator()||layer==='site'?'':'/'+layer+(layer==='grid'?'/'+target:''));
  history.replaceState(null,'','#'+hash);
}
function changeLayer(next){
  if(isGenerator()||layer===next)return;
  openScene(scene,next,target);
  writeLink();
}
for(const b of $('station-views').querySelectorAll('button')) b.onclick=()=>changeLayer(b.dataset.layer);
for (const [button, offset] of [['inside-prev', -1], ['inside-next', 1]]) {
  $(button).onclick = () => {
    const parts = partsInView();
    const next = parts[parts.findIndex(part => part.id === selected) + offset];
    if (next) pick(next.id);
  };
}
$('inside-focus').onclick = () => viewer?.focusPart();
for(const [id,route] of Object.entries(gridRoutes)){
  const b=document.createElement('button');b.textContent=route.name;b.dataset.target=id;b.onclick=()=>setTarget(id,true);$('targets').append(b);
}
function setTarget(id,selectEnd){
  target=id;
  for(const b of $('targets').children)b.setAttribute('aria-pressed',String(b.dataset.target===id));
  $('end-use').textContent=gridRoutes[id].end;
  $('grid-steps').replaceChildren();
  for(const [i,step] of gridRoutes[id].steps.entries()){
    if(i){const a=document.createElement('i');a.textContent='→';$('grid-steps').append(a);}
    const b=document.createElement('button');b.dataset.id=step;b.textContent=gridParts.find(p=>p.id===step).name;b.onclick=()=>pick(step,true);$('grid-steps').append(b);
  }
  gridModel?.selectTarget(id,degrees*tau/360);
  writeLink();
  if(selectEnd)pick(id,true);
}
const gridServiceAreas = {
  hydro: '三峡电能送往华中、华东、南方和川渝电网。',
  nuclear: '大亚湾核电站向香港和广东供电。',
  geothermal: '本例取自羊八井地热电厂历史发电时期。',
  tidal: '江厦潮汐电站接入当地电网。小型电站的电能也可以就近消纳。',
};

function openScene(item,requestedLayer='site',requestedTarget='home') {
  const sameStation = scene.id === item.id && item.id !== 'generator';
  const preserveView = sameStation && layer !== 'grid' && requestedLayer !== 'grid';
  const previousPart = selected;
  const previousAnchor = preserveView ? model?.anchors[previousPart] : null;
  if(scene.id!==item.id){
    gridModel?.clearStation();gridStationId=null;
    for(const [key,cached] of models)if(key!=='generator'){disposePlant(cached);models.delete(key);}
  }
  scene = item;
  const gen = isGenerator();
  layer=['site','equipment','grid'].includes(requestedLayer)?requestedLayer:'site';
  target=Object.hasOwn(gridRoutes,requestedTarget)?requestedTarget:'home';
  const site=sites[item.id];
  document.body.dataset.stationLayer=gen?'':layer;
  $('stage-title').textContent = gen?item.name:site.station;
  document.querySelector('.stage-head h2').dataset.sceneName = item.name;
  $('subject').innerHTML = gen
    ? '电磁感应 <span>/</span> ELECTROMAGNETIC INDUCTION'
    : '发电厂 <span>/</span> POWER STATION';
  $('subtitle').textContent = gen ? '拖住摇柄绕轴转圈，观察线圈、电流方向和小灯泡。' : item.name+' · '+site.location;
  for (const b of $('scenarios').querySelectorAll('button'))
    b.setAttribute('aria-current', String(b.dataset.scene === item.id));
  $('options').hidden = $('signal').hidden = $('phase-wrap').hidden = !gen;
  $('chain-panel').hidden = gen||layer==='grid';
  $('thermal-guide').hidden = item.id !== 'thermal'||layer!=='equipment';
  $('station-card').hidden=gen;
  $('station-views').hidden=gen;
  if (!gen) $('wire-direction').hidden = true;
  $('inside-guide').hidden=gen||layer!=='equipment';
  $('destination-bar').hidden=$('grid-guide').hidden=gen||layer!=='grid';
  if (!gen) {
    $('model-note').textContent = layer === 'grid'
      ? '金色光点表示电能输送方向。设备与输电距离采用不同的教学比例。'
      : layer === 'equipment' ? '屋顶与外壳原位透视。内部设备的间距与运行速度采用教学比例。'
      : '场站按公开资料简化。建筑、地形和设备间距采用教学比例，可在“资料与建模比例”查看本例依据。';
    for(const b of $('station-views').children)b.setAttribute('aria-pressed',String(b.dataset.layer===layer));
    $('station-region').textContent=site.location;
    $('station-heading').textContent=layer==='equipment'?site.station+' · 内部结构':layer==='grid'?'电能从哪里来':item.name+' · 场站观察';
    const gridDescription = (gridServiceAreas[item.id] || (site.station + '是本次追踪的电源示例。')) +
      '沿图中的典型输配电路径，可以追踪电能怎样到达用户。各段按教学比例展示。';
    $('station-description').textContent = layer === 'site' ? site.description
      : layer === 'grid' ? gridDescription : site.interiorNote || item.summary;
    $('station-facts').replaceChildren();
    if(layer==='site') for(const fact of site.facts){const li=document.createElement('li');li.textContent=fact;$('station-facts').append(li);}
    $('station-links').replaceChildren();
    for(const s of [...site.sources,...(layer==='grid'?[{label:refList[0][0],url:refList[0][1]},{label:refList[1][0],url:refList[1][1]}]:[])]){
      const a=document.createElement('a');a.textContent=s.label;a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';$('station-links').append(a);
    }
    $('station-scale').textContent=site.scale+(layer==='grid'?' 电网模型演示典型供电路径，设备、城市和距离均为教学示意。':'');
    $('chain').replaceChildren();
    for (const [i, label] of item.chain.entries()) {
      if (i) {
        const arrow = document.createElement('i');
        arrow.textContent = '→';
        $('chain').append(arrow);
      }
      const step = document.createElement('span');
      step.textContent = label;
      $('chain').append(step);
    }
    $('plant-summary').textContent = item.summary;
  }
  $('parts').replaceChildren();
  const parts=partsInView();
  $('count').textContent = parts.length + ' 项';
  for (const [i, p] of parts.entries()) {
    const b = document.createElement('button');
    b.className = 'part';
    b.dataset.part = p.id;
    b.innerHTML = '<small>' + String(i + 1).padStart(2, '0') + '</small><span></span>';
    b.lastChild.textContent = p.name;
    b.onclick = () => pick(p.id);
    $('parts').append(b);
  }
  if (viewer) {
    const key=gen?'generator':item.id;
    if(!models.has(key))models.set(key,gen?createGenerator():createLandscape(site.build));
    model=models.get(key);
    if(!gen)model.setCutaway(layer==='equipment');
    if(!gen&&layer==='grid'){
      if(!gridModel)gridModel=createGrid();
      if(gridStationId!==item.id){gridModel.insertStation(model);gridStationId=item.id;}
      model=gridModel;
    }
    viewer.setModel(model, gen?'generator':layer);
    viewer.setPins(gen?[]:parts);
  }
  if(!gen&&layer==='grid')setTarget(target,false);
  if (gen) drive = 'manual';
  if (preserveView) {
    if (item.id === 'thermal' && layer === 'equipment') showRoute(0, false);
    let corresponding = parts.find(p => p.id === previousPart);
    if (!corresponding && previousAnchor) {
      let smallest = Infinity;
      for (const p of parts) {
        const distance = model.anchors[p.id]?.distanceToSquared(previousAnchor);
        if (distance < smallest) { smallest = distance; corresponding = p; }
      }
    }
    pick(corresponding?.id || defaultPart(), false, true);
    readout();
  } else reset();
  if(!gen&&layer==='grid'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){playing=true;playState();}
}
$('play').onclick = () => {
  playing = !playing;
  last = 0;
  playState();
};
$('reverse').onclick = () => {
  sign *= -1;
  directionState();
  renderTrace();
  playState();
  readout();
};
$('speed').onchange = () => {
  renderTrace();
  readout();
};
$('phase').oninput = () => {
  degrees = Number($('phase').value);
  playing = false;
  playState();
  readout();
};
$('closed').onchange = $('field').onchange = () => readout();
$('flip-field').onchange = () => {
  // Swapping the magnets sets up a new static field for the next observation.
  // No transient from physically moving the magnets is included in the model.
  renderTrace();
  readout();
  if (selected === 'north' || selected === 'south') {
    viewer?.setPart(selected, $('part-name').textContent);
  }
};
$('view').onclick = () => {
  $('view').lastElementChild.textContent = viewer?.toggleView() ? '立体视图' : '正视图';
};
$('home-view').onclick = () => {
  viewer?.home();
  $('view').lastElementChild.textContent = '正视图';
};
$('reset').onclick = reset;
$('touch-detail').querySelector('button').onclick = () => {
  $('touch-detail').hidden = true;
};
try {
  viewer = createViewer(
    $('viewport'),
    (id) => pick(id, true),
    () => {
      $('view').lastElementChild.textContent = '正视图';
    }
  );
  viewer.installCrankDrag({
    start(time = performance.now()) {
      if (!isGenerator()) return false;
      setDrive('manual');
      stopHand(false);
      drag = true;
      dragTime = time;
      record.add(time, 0);
      return true;
    },
    move(delta, time) {
      if (!drag || !manual() || !Number.isFinite(delta)) return;
      degrees = wrap(degrees + (delta * 360) / tau);
      pendingAngle += delta;
      const elapsed = time - dragTime;
      if (elapsed >= 4) {
        handSpeed = dragSpeed(pendingAngle, elapsed);
        dragTime = time;
        pendingAngle = 0;
        readout(time);
      }
    },
    end() {
      if (drag) stopHand();
    },
  });
} catch (error) {
  $('fallback').hidden = false;
  $('view').disabled = $('home-view').disabled = true;
  $('focus-part').disabled = true;
  console.warn('3D display unavailable', error.message);
}
function fromHash() {
  const [id,view,destination]=location.hash.slice(1).split('/');
  openScene(catalog.find(item=>item.id===id)||generator,view,destination);
}
fromHash();
mountLessons((preset) => {
  if (!isGenerator()) return;
  if (preset.part) {
    pick(preset.part);
    viewer?.focusPart();
  } else {
    setDrive(preset.drive || 'auto');
    stopHand(false);
    viewer?.home();
    $('view').lastElementChild.textContent = '正视图';
    playing = false;
    $('closed').checked = preset.closed ?? true;
    $('field').checked = preset.field ?? false;
    $('flip-field').checked = preset.flipped ?? false;
    if (!manual()) {
      degrees = preset.angle;
      sign = preset.sign ?? 1;
      $('speed').value = String(preset.speed ?? 1);
      if (preset.speed === 0.5) $('speed').value = '.5';
    }
    directionState();
    playState();
    renderTrace();
    readout();
  }
  document.querySelector('.stage').scrollIntoView({ block: 'nearest' });
});
window.addEventListener('hashchange', fromHash);
document.body.dataset.ready = 'true';
function tick(time) {
  if (manual() && !document.hidden && held) {
    const dt = last ? Math.max(0, Math.min(0.1, (time - last) / 1000)) : 0;
    handSpeed = held;
    degrees = wrap(degrees + held * dt * 90);
    readout(time);
  } else if (manual() && drag && handSpeed !== 0 && time - dragTime > IDLE_MS) {
    handSpeed = 0;
    pendingAngle = 0;
    readout(time);
  } else if (playing && !document.hidden) {
    const dt = last ? Math.min(0.15, (time - last) / 1000) : 0;
    degrees = wrap(degrees + dt * (isGenerator() ? (REFERENCE_OMEGA * 360) / tau : 48) * sign * speeds());
    readout();
  } else viewer?.draw();
  last = time;
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
