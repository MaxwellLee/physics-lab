import { transferCases } from './transfer-cases.js';
import { extraWorked } from './extra-equilibrium.js';
import { methodWorked } from './method-scenes.js';
import { createSpatialView } from './spatial-view.js';
import { lampScene } from './lamp.js';
import { slopeScene } from './space-slope.js';
import { chapters, lessons, inputFor } from './lessons.js';
import { solve, clamp, format, colors, length } from './model.js';
import { apparatus, gripAt, drawApparatus } from './apparatus.js';
import { construction, prepare, drawChart } from './chart.js';
import { W, H, begin, disc, textAt } from './drawing.js';

const $ = id => document.getElementById(id);
const stage = $('apparatus'), graph = $('graph');
const lastLesson = new Map();
let topic, mode, value, splitY, pinned, cache, track, current, layout;
let playing=false, reverse=false, speed=1, stamp=0, animation=0, drag=null;
let forceLabels=[], valueSpans=[];
let predicting=false;
const spatial=createSpatialView({canvas:stage,controls:$('lamp-views'),getState:()=>current,
  setValue:v=>setValue(v,true),stop,redraw:render,scenes:{spaceLamp:lampScene,spaceSlope:slopeScene}});
const button=(label,fn)=>{
  const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',fn);return b;
};
function element(tag,content) {const el=document.createElement(tag);el.textContent=content;return el;}
function range() {return inputFor(topic,mode);}
function quantity(v) {const unit=range()[3];return format(v,unit==='°'?2:1)+(unit==='°'?'':' ')+unit;}
function chartTitle() {
  if(topic.id==='wedgeRange')return mode?'小球三力的首尾相接图':'整体外力的首尾相接图';
  if(topic.id==='spaceLamp')return topic.modes[mode];
  if(topic.id==='spaceSlope')return mode?'垂直坡面的力图':'坡面内的力三角形';
  return ({chain:'各力首尾相接与合力',free:'受力图',balance:'力的首尾相接图',sum:'力的合成图',split:'力的分解图',pair:'相互作用力',function:'手力随方向的变化',lines:'力的作用线'})[current.graph];
}
function syncPlay(){
  $('play').innerHTML=playing?'<span aria-hidden="true">Ⅱ</span> 暂停':'<span aria-hidden="true">▶</span> 播放';
  $('play').setAttribute('aria-label',playing?'暂停演示':'播放演示');
  $('reverse').setAttribute('aria-pressed',String(reverse));$('speed').textContent=speed+'×';
}
function stop(){
  playing=false;stamp=0;cancelAnimationFrame(animation);syncPlay();
}
function tick(now) {
  if(!playing)return;
  if(!stamp)stamp=now;
  const dt=Math.min(.15,(now-stamp)/1000);stamp=now;
  const [lo,hi]=range();
  value=clamp(value+(reverse?-1:1)*(hi-lo)*dt*speed/9,lo,hi);
  render();
  if((reverse&&value<=lo)||(!reverse&&value>=hi))stop();
  else animation=requestAnimationFrame(tick);
}
function setValue(v, snap=false) {
  const [lo,hi]=range();
  value=clamp(v,lo,hi);
  if(snap){
    if(topic.id==='slideHeight'&&Math.abs(value-2.4)<.015)value=2.4;
    if(topic.id==='minPull'&&Math.abs(value-topic.critical)<.55)value=topic.critical;
    if(topic.id==='rubber'&&Math.abs(value-10)<.13)value=10;
    if(topic.id==='vBoards'&&mode&&Math.abs(value-30)<.5)value=30;
  }
  render();
}
function resetInputs() {
  stop();const [, ,initial]=range();value=initial;splitY=6;pinned=null;reverse=false;speed=1;
  track=[];syncPlay();syncPin();
}
function navigate(id){
  if(topic?.id===id)return;
  location.hash=id;
}
function selectFromUrl(){
  const id=location.hash.slice(1);const item=lessons.find(l=>l.id===id)||lessons[0];
  if(topic?.id===item.id)return;
  setPrediction(false,false);
  topic=item;mode=0;drag=null;stage.classList.remove('dragging');resetInputs();
  lastLesson.set(topic.chapter,topic.id);
  $('title').textContent=topic.title;$('question').textContent=topic.question;
  $('action').textContent=topic.action;
  const group=lessons.filter(l=>l.chapter===topic.chapter);
  $('count').textContent=group.length+' 题';
  $('chapters').replaceChildren(...chapters.map((c,i)=>{
    const b=button('',()=>navigate(lastLesson.get(i)||lessons.find(l=>l.chapter===i).id));
    b.innerHTML='<span class="num">'+String(i+1).padStart(2,'0')+'</span><span>'+c+'</span>';
    b.setAttribute('aria-current',String(topic.chapter===i));return b;
  }));
  $('lesson-list').replaceChildren(...group.map(l=>{
    const b=button('',()=>navigate(l.id));b.append(element('b',l.title),element('small',l.method));
    b.setAttribute('aria-current',String(topic.id===l.id));return b;
  }));
  const list=$('lesson-list');
  if(list.clientHeight && list.scrollHeight>list.clientHeight){
    const row=list.querySelector('[aria-current="true"]').getBoundingClientRect();
    const box=list.getBoundingClientRect();
    if(row.top<box.top)list.scrollTop+=row.top-box.top;
    if(row.bottom>box.bottom)list.scrollTop+=row.bottom-box.bottom;
  }
  $('mobile-lesson').replaceChildren(...group.map(l=>new Option(l.title,l.id,false,l.id===topic.id)));
  $('prev').disabled=topic===lessons[0];$('next').disabled=topic===lessons.at(-1);
  $('solution').open=false;
  const transfer=transferCases[topic.id], box=$('transfer');
  box.hidden=!transfer;box.open=false;box.querySelector('details').open=false;
  if(transfer){
    $('transfer-title').textContent='换个条件 · '+transfer.title;
    $('transfer-question').textContent=transfer.question;$('transfer-answer').textContent=transfer.answer;
    $('transfer-link').hidden=topic.id!=='tiltLimit';
  }
  const q=topic.quiz;
  $('quiz-question').textContent=q[0];$('feedback').textContent='';
  $('answers').replaceChildren(...q.slice(1,-2).map((label,i)=>button(label,()=>{
    const ok=i===q.at(-2);
    [...$('answers').children].forEach((b,j)=>{b.className=j===i?(ok?'correct':'wrong'):'';b.setAttribute('aria-pressed',String(j===i));});
    $('feedback').textContent=(ok?'答对了。':'再想一想。')+q.at(-1);
  })));
  $('view').value='both';$('diagrams').dataset.view='both';$('vectors').checked=true;
  $('trace').setAttribute('aria-pressed','false');
  rebuild();
}
function changeMode(i) {
  if(mode===i)return;
  stop();mode=i;drag=null;pinned=null;track=[];
  if(topic.ranges||topic.id==='rubber')value=topic.id==='rubber'?0:range()[2];
  syncPin();rebuild();
}
function rebuild() {
  $('steps').replaceChildren(...(topic.modeSteps?.[mode]||topic.steps).map(text=>element('li',text)));
  cache=prepare(topic,mode);
  cache.geometry=cache.motion.map(s=>apparatus(s));
  $('modes').hidden=!topic.modes;
  $('modes').replaceChildren(...(topic.modes||[]).map((name,i)=>{
    const b=button(name,()=>changeMode(i));b.setAttribute('aria-pressed',String(mode===i));return b;
  }));
  const [lo,hi]=range();
  $('control-name').textContent=topic.controls?.[mode]||topic.control;
  $('low').textContent=quantity(lo);$('high').textContent=quantity(hi);
  const extra=$('extra');extra.replaceChildren();
  if(topic.id==='split'&&!mode){
    const label=element('label','第一分力向上的分量');label.htmlFor='split-y';
    const input=document.createElement('input');input.type='range';input.id='split-y';input.min='0';input.max='10';input.step='.1';input.value=String(splitY);
    const output=element('output',format(splitY)+' N');output.id='split-output';
    input.addEventListener('input',()=>{stop();splitY=Number(input.value);render();});
    extra.append(label,input,output);
  }
  if(topic.id==='rampPush')extra.append(button('定位到摩擦换向',()=>{stop();setValue(20/Math.sqrt(3));}));
  if(topic.id==='wedgeRange'&&mode===0)extra.append(button('定位到摩擦换向',()=>{stop();setValue(80);}));
  if(topic.id==='lamiRing')extra.append(button('定位到左绳力最大',()=>{stop();setValue(60);}));
  if(topic.id==='removeForce')extra.append(button('撤去整股拉力',()=>{stop();setValue(8);}));
  if(topic.id==='slideHeight')extra.append(button('定位到匀速高度',()=>{stop();setValue(2.4);}));
  if(topic.id==='minPull')extra.append(button('定位到垂直于绳',()=>{stop();setValue(topic.critical);}));
  if(topic.id==='vBoards'&&mode)extra.append(button('定位到两板开始同转',()=>{stop();setValue(30);}));
  extra.hidden=!extra.children.length;
  forceLabels=[];valueSpans=[];
  render();
  const varying=cache.path.some(p=>Math.hypot(p.x-cache.path[0].x,p.y-cache.path[0].y)>.01);
  $('trace').hidden=!varying||current.graph==='function'||current.graph==='lines';
  updateTraceLabel();
  stage.style.touchAction=layout.h||['spaceLamp','spaceSlope'].includes(topic.id)?'none':'pan-y';
  $('graph-title').textContent=chartTitle();
}
function makeReadings(s) {
  const names=s.readings.map(r=>r.name);
  if(names.length===forceLabels.length&&names.every((name,i)=>name===forceLabels[i]))return;
  forceLabels=names;valueSpans=[];
  $('readings').replaceChildren(...s.readings.map(r=>{
    const container=element('div','');container.className='readout';
    const f=[...s.forces,...s.parts].find(f=>f.name===r.name);
    container.style.setProperty('--key',f?.color||({'静摩擦力 f':colors.opposing,'支持力 N':colors.support,'摩擦上限':colors.sum}[r.name])||colors.sum);
    const label=element('small','');label.append(element('i',''),document.createTextNode(r.name));
    if(f){const symbol=element('span',f.symbol);symbol.className='force-symbol';label.append(symbol);}
    const num=element('strong','');container.append(label,num,element('em',r.unit));valueSpans.push(num);return container;
  }));
}
function render() {
  current=solve(topic.id,value,mode,splitY);layout=apparatus(current);
  const isSpatial=spatial.setScene(current.id);
  const [lo,hi]=range();
  $('parameter').value=String(Math.round(1000*(value-lo)/(hi-lo)));
  $('parameter').setAttribute('aria-valuetext',quantity(value));$('value').textContent=quantity(value);
  if($('split-y')){$('split-y').value=String(splitY);$('split-output').textContent=format(splitY)+' N';}
  $('note').textContent=current.note;
  const eq=$('working');
  eq.textContent=workedExample(current);eq.hidden=!eq.textContent;
  makeReadings(current);current.readings.forEach((r,i)=>valueSpans[i].textContent=format(r.value,2));
  const a=begin(stage);if(a){
    const showForces=$('vectors').checked&&!predicting;
    if(isSpatial)spatial.draw(a,current,showForces,pinned);
    else drawApparatus(a,current,layout,showForces);
    if(pinned&&!isSpatial){
      const ghost=apparatus(pinned),p=ghost.h||ghost.body;
      disc(a,p,11,null,'#597381',1);
      textAt(a,'定格',p.x+10,p.y+16,'#385566',10,'left',true);
    }
  }
  const g=begin(graph);if(g){
    const trace=$('trace').getAttribute('aria-pressed')==='true';
    drawChart(g,current,cache,trace,pinned);
    if(trace&&topic.id==='split'&&!mode){
      const last=track.at(-1),p=construction(current).vertex;
      if(!last||length({x:last.x-p.x,y:last.y-p.y})>.05){
        track.push(p);if(track.length>500)track.shift();
      }
      g.save();g.setLineDash([3,4]);g.strokeStyle=colors.sum;g.lineWidth=1.5;g.beginPath();
      track.forEach((v,i)=>{const xy=cache.project(v);i?g.lineTo(xy.x,xy.y):g.moveTo(xy.x,xy.y);});g.stroke();g.restore();
    }
  }
}
function workedExample(s){
  const force=i=>format(length(s.forces[i]),2)+' N';
  switch(s.id){
    case 'slideHeight':return '水平跨度 6 m。匀速下滑时 h / 6 m = μ，所以 h = 2.4 m。';
    case 'removeForce':return '其余四力合力 = −F₁（原）。从原来向右的 8 N 撤去 '+format(s.v,2)+' N，合力大小为 '+format(s.v,2)+' N。';
    case 'knot': if(s.mode===2)return s.v===0?'F = 0，T = 40 N。': 'T / sin 90° = F / sin '+format(180-s.v)+'° = 40 N / sin '+format(90+s.v)+'°。算得 T = '+force(0)+'，F = '+force(1)+'。';
      return 'θ = '+format(s.theta)+'°。斜绳 T = 40 / cos θ = '+force(0)+'，横绳 F = 40 tan θ = '+force(1)+'。';
    case 'breakKnot': return '斜绳 T = √(40² + '+format(s.v)+'²) N = '+force(0)+'。到 50 N 时，横绳为 30 N。';
    case 'wallBall': return '斜面支持力 = G / cos θ = '+force(0)+'，挡板支持力 = G tan θ = '+force(1)+'。';
    case 'connected': return s.mode?'中绳拉力 = √(横绳拉力² + 单球重力²) = '+force(0)+'。':'上绳拉力 = 20 / cos θ = '+force(0)+'，横绳拉力 = 20 tan θ = '+force(1)+'。';
    case 'pulleyRod': return '杆力 / OB = 绳力 / BA = 球重 / AO = 10 N/m。当前杆力 '+force(0)+'，绳力 '+force(1)+'。';
    case 'vBoards': {
      const a=180-s.leftAngle,b=s.rightAngle;
      return '左、右支持力分别偏离竖直 α = '+format(a)+'°、β = '+format(b)+'°。左板力 = G sin β / sin(α + β) = '+force(0)+'，右板力 = G sin α / sin(α + β) = '+force(1)+'。';
    }
    case 'minPull':return '手力仰角 φ = '+format(s.v,2)+'°。F = 3 / cos(φ − θ) N = '+force(1)+'。θ 是悬线与竖直方向的夹角。';
    default:return methodWorked(s)||extraWorked(s);
  }
}
function syncPin(){
  $('pin').setAttribute('aria-pressed',String(!!pinned));$('pin').textContent=pinned?'清除定格':'定格对比';
}
function updateTraceLabel(){
  const active=$('trace').getAttribute('aria-pressed')==='true';
  $('trace').textContent=(active?'隐藏':'显示')+(topic.id==='vBoards'?'辅助线':'轨迹');
}
function setPrediction(on,redraw=true){
  predicting=on;
  if(topic)$('transfer').hidden=on||!transferCases[topic.id];
  const panel=$('prediction-panel'),quiz=$('quiz'),study=$('solution').parentElement;
  if(on){
    stop();$('view').value='both';$('diagrams').dataset.view='both';
    $('prediction-slot').append(quiz);$('feedback').textContent='';
    for(const answer of $('answers').children){answer.className='';answer.removeAttribute('aria-pressed');}
  }else study.insertBefore(quiz,$('solution'));
  panel.hidden=!on;study.hidden=on;$('readings').hidden=on;$('note').hidden=on;
  $('graph').style.visibility=on?'hidden':'';$('graph').setAttribute('aria-hidden',String(on));
  $('vectors').disabled=on;$('trace').disabled=on;$('view').disabled=on;
  $('predict').setAttribute('aria-pressed',String(on));$('predict').textContent=on?'结束预测':'先猜再看';
  if(redraw)render();
}
function canvasPoint(e) {
  const r=stage.getBoundingClientRect();
  return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height};
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function studyObjectAt(p){
  if(topic.id==='monkey'){
    if(p.x>54&&p.x<324&&p.y>29&&p.y<95)return 1;
    if(p.x>155&&p.x<286&&p.y>=95&&p.y<218)return 0;
  }
  if(topic.id==='stack'){
    if(p.x>=167&&p.x<=233&&p.y>=128&&p.y<162)return 0;
    if(p.x>=147.5&&p.x<=252.5&&p.y>=162&&p.y<=203)return 1;
  }
  if(topic.id==='connected'){
    if(distance(p,layout.b)<18)return 0;
    if(distance(p,layout.body)<18)return 1;
  }
  return null;
}
stage.addEventListener('pointerdown',e=>{
  if(e.button!==0||drag)return;
  const p=canvasPoint(e), object=studyObjectAt(p);
  if(object!==null){changeMode(object);return;}
  const radius=e.pointerType==='touch'?Math.max(20,22*W/stage.getBoundingClientRect().width):20;
  const grip=gripAt(topic.id,layout,p,radius);
  if(!grip)return;
  // At zero bucket angle the two grips coincide. Choose the hand from the first sideways movement.
  const joined=layout.otherGrip&&distance(layout.h,layout.otherGrip)<1;
  stop();drag={pointer:e.pointerId,grip,joined,dx:layout[grip].x-p.x,dy:layout[grip].y-p.y,start:p,moved:false};
  stage.setPointerCapture(e.pointerId);stage.classList.add('dragging');e.preventDefault();
});
stage.addEventListener('pointermove',e=>{
  const p=canvasPoint(e);
  if(!drag){stage.style.cursor=studyObjectAt(p)!==null?'pointer':gripAt(topic.id,layout,p)?'grab':'default';return;}
  if(e.pointerId!==drag.pointer)return;
  if(!drag.moved&&Math.hypot(p.x-drag.start.x,p.y-drag.start.y)<2)return;
  if(!drag.moved&&drag.joined&&p.x<drag.start.x)drag.grip='otherGrip';
  drag.moved=true;
  p.x+=drag.dx;p.y+=drag.dy;
  if(topic.id==='split'&&!mode){
    splitY=clamp((layout.body.y-p.y)/13,0,10);setValue((layout.body.x-p.x)/13);return;
  }
  // The pulling hand stays level with a horizontal rope as the suspended object rises.
  const horizontal=['knot','breakKnot','connected'].includes(topic.id);
  let best=Infinity,index=0;
  cache.geometry.forEach((geometry,i)=>{
    const grip=geometry[drag.grip];
    const d=(grip.x-p.x)**2+(horizontal?0:(grip.y-p.y)**2);
    if(d<best){best=d;index=i;}
  });
  setValue(cache.motion[index].v,true);
});
function release(){drag=null;stage.classList.remove('dragging');stage.style.cursor='';}
stage.addEventListener('lostpointercapture',release);
stage.addEventListener('pointercancel',release);
stage.addEventListener('pointerup',e=>{
  if(drag?.pointer!==e.pointerId)return;
  if(stage.hasPointerCapture(e.pointerId))stage.releasePointerCapture(e.pointerId);
  release();
});
$('play').onclick=()=>{
  if(playing){stop();return;}
  const [lo,hi]=range();if(!reverse&&value>=hi)value=lo;if(reverse&&value<=lo)value=hi;
  stamp=0;playing=true;syncPlay();animation=requestAnimationFrame(tick);
};
$('reverse').onclick=()=>{reverse=!reverse;syncPlay();};
$('speed').onclick=()=>{const speeds=[.5,1,2];speed=speeds[(speeds.indexOf(speed)+1)%speeds.length];syncPlay();};
$('reset').onclick=()=>{resetInputs();spatial.reset();render();};
$('pin').onclick=()=>{pinned=pinned?null:current;syncPin();render();};
$('trace').onclick=()=>{const b=$('trace');b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));track=[];updateTraceLabel();render();};
$('view').onchange=()=>{$('diagrams').dataset.view=$('view').value;render();};
$('predict').onclick=()=>setPrediction(!predicting);
$('reveal').onclick=()=>{setPrediction(false);$('predict').focus();};
$('vectors').onchange=()=>render();
$('parameter').oninput=e=>{stop();const [lo,hi]=range();setValue(lo+(hi-lo)*Number(e.target.value)/1000,true);};
$('parameter').onkeydown=e=>{
  const k=e.key;if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','End','Home'].includes(k))return;
  e.preventDefault();stop();const [lo,hi]=range(),step=hi-lo<=15?.1:1;
  if(k==='Home'||k==='End')setValue(k==='Home'?lo:hi);
  else setValue(value+(['ArrowLeft','ArrowDown'].includes(k)?-1:1)*step*(e.shiftKey?5:1));
};
$('mobile-lesson').onchange=e=>navigate(e.target.value);
$('prev').onclick=()=>navigate(lessons[lessons.indexOf(topic)-1].id);
$('next').onclick=()=>navigate(lessons[lessons.indexOf(topic)+1].id);
$('info').onclick=()=>{stop();$('notes').showModal();};$('close').onclick=()=>$('notes').close();
$('method-map').addEventListener('click',e=>{if(e.target.closest('a'))$('notes').close();});
$('notes').addEventListener('click',e=>{if(e.target===$('notes')){const r=$('notes').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('notes').close();}});
window.addEventListener('hashchange',selectFromUrl);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
selectFromUrl();
new ResizeObserver(()=>{if(topic)render();}).observe($('diagrams'));
