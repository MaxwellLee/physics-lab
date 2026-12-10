import {FREQUENCY,DT,PRESETS,clamp,configFor,stateAt,recordHand,dots,countPoints,measurement,centeredVelocity,extent,graphSamples} from './model.js';

const $=id=>document.getElementById(id);
const fmt=(x,n=2)=>Math.abs(x)<.5*10**-n?(0).toFixed(n):x.toFixed(n);
const label=i=>i<26?String.fromCharCode(65+i):`P${i}`;
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const color={current:'#6be3da',a:'#ffc585',b:'#c7b1ff',negative:'#ff9c9c'};
const STORAGE='physics-motion-lab-v1';
let config=configFor(),t=0,mode='guided',step=0,playing=false,direction=1,group=5,axis=1,selected=0;
let saved={a:null,b:null},previous=null,zoom=false,hintLevel=0,handRecording=false,lastFrame=0,handAccumulator=0;
let storeAvailable=true,powered=false,graphCounter=0;
const lessons=[
  {title:'点的疏密，究竟说明什么？',text:'先选“向右匀速”播放，再与“向右匀加速”对比。每次打点间隔相同，点间距离却可能不同。也可以切到“手拉纸带”，自己改变快慢。',question:'预测：小车跑得更快时，相邻点会更密还是更疏？',hints:['先想：两次打点之间经过的时间有没有改变？','都是0.02 s。相同时间内走得越远，点间距离越大。','点越来越疏说明单向运动越来越快，但还不能据此判定加速度恒定。']},
  {title:'一条纸带，怎样同时记录时间和位移？',text:'点击“查看完整模拟记录”，在纸带上选定起终点。先数原始时间间隔，再用标尺读出两点位置；试着改变取点间隔。',question:'预测：从第0个原始点到第5个原始点，经过多少秒？',hints:['6个点之间有几个间隔？','共有5个间隔，每个0.02 s。相邻计数点可能跨过多个原始间隔。','Δt = 5 × 0.02 s = 0.10 s；位移要用末位置减初位置。']},
  {title:'怎样从纸带读出某一时刻的速度？',text:'展开数据表，选择一个中间计数点。用它前后两点间的位移除以对应时间，估算这一时刻的速度，再观察 v–t 图中的位置。',question:'预测：求B时刻速度，为什么使用A到C这一段？',hints:['瞬时速度描述一个时刻，纸带上却只能量出一段距离。','取B前后对称的一小段时间，用这一段的平均速度估算。','恒加速度且两端时刻关于B对称时，这个平均速度等于B时刻速度；一般运动只能近似。']},
  {title:'把速度变化画出来，方程就有了含义。',text:'打开方向箭头和图像斜率。调节初速度或加速度，应用后完成记录；观察 v–t 图的起点和倾斜程度分别怎样改变。',question:'预测：保持加速度不变，初速度增大，v–t 图怎样改变？',hints:['初速度决定t=0时图像从哪里开始。','加速度决定速度图像的斜率；初速度增加时整条直线平移。','恒加速度时 v = v₀ + at。速度图与时间轴之间的有向面积是位移。']},
  {title:'把文字题翻译成一段确定的运动。',text:'选择“刹车后停住”，先确定停车时刻，再研究更长的时间。切换坐标正方向，观察运动不变但符号改变。完成后进入“独立挑战”。',question:'预测：小车已经停住后，还能继续套用原来的减速公式吗？',hints:['先用 v=0 求停车时间，确定题目是否跨越停车时刻。','停车后保持静止是另一段运动，不能继续代入原减速公式。','读题顺序：选过程 → 定方向 → 列已知量 → 判断适用条件 → 选方程。']}
];
function notify(message){$('notice').textContent=message;}
function persist(){
  try{localStorage.setItem(STORAGE,JSON.stringify({saved,notes:['change','evidence','conclusion'].map(k=>$(`note-${k}`).value),predictions}));}
  catch{if(storeAvailable){notify('浏览器未允许本地保存，请用“导出实验记录”保留结果。');storeAvailable=false;}}
}
let predictions=Array(5).fill('');
try{
  const data=JSON.parse(localStorage.getItem(STORAGE)||'null');
  if(data){for(const key of ['a','b'])if(data.saved?.[key]){const c=data.saved[key];if(PRESETS[c.preset]&&Number.isFinite(c.v0)&&Number.isFinite(c.a)&&Number.isFinite(c.duration)&&c.duration>=.4&&c.duration<=8&&c.kind!=='hand')saved[key]=configFor(c.preset,c);else if(c.kind==='hand'&&Array.isArray(c.samples)&&c.samples.length<=402&&c.samples.length&&c.samples.every((p,i)=>['t','x','v','a'].every(k=>Number.isFinite(p[k]))&&Math.abs(p.t-i*DT)<1e-6))saved[key]=configFor('hand',c);}
    ['change','evidence','conclusion'].forEach((k,i)=>{$(`note-${k}`).value=typeof data.notes?.[i]==='string'?data.notes[i]:'';});
    if(Array.isArray(data.predictions))predictions=lessons.map((_,i)=>typeof data.predictions[i]==='string'?data.predictions[i]:'');
  }
}catch{notify('旧记录无法读取，已打开新的实验；可以正常开始。');}

function activeEnd(){return config.kind==='hand'?config.samples.at(-1).t:config.duration;}
function recordEnd(c){return c.kind==='hand'?c.samples.at(-1).t:c.duration;}
function setPlaying(value,dir=1){playing=value;direction=dir;lastFrame=performance.now();$('play').textContent=playing?(dir<0?'Ⅱ 暂停倒放':'Ⅱ 暂停'):'▶ 播放';$('reverse').setAttribute('aria-pressed',String(playing&&dir<0));}
function stop(){setPlaying(false);}
function renderLesson(){
  $('steps').innerHTML=lessons.map((s,i)=>`<button data-step="${i}" aria-pressed="${step===i}"><b>0${i+1}</b><span>${['认识打点','测量纸带','读出速度','图像与方程','迁移应用'][i]}<small>${['等时记录','时间与位移','平均与瞬时','发现规律','过程与符号'][i]}</small></span></button>`).join('');
  const item=lessons[step];$('lesson-kicker').textContent=`研究 ${step+1} / 5`;$('lesson-title').textContent=item.title;$('lesson-text').textContent=item.text;$('prediction-label').textContent=item.question;$('prediction').value=predictions[step];$('hint-text').hidden=true;hintLevel=0;$('next-step').textContent=step===4?'进入独立挑战 →':'下一步 →';
  const showAll=mode==='explore';$('analysis').hidden=!showAll&&step<2;$('equations').hidden=!showAll&&step<3;$('data-details').open=showAll||step>=2;
}
function setMode(value){stop();mode=value;document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));$('lab').hidden=mode==='challenge';$('challenge').hidden=mode!=='challenge';$('lesson').hidden=mode!=='guided';$('steps').hidden=mode!=='guided';$('research').hidden=mode!=='explore';renderLesson();if(mode==='challenge')renderChallenge();else render();}
function syncControls(){
  $('scenario').value=config.preset;$('v0').value=config.v0;$('acceleration').value=config.a;$('duration').value=config.duration;
  const fixed=config.kind==='apparatus'||config.kind==='hand';
  $('v0-control').hidden=fixed;$('a-control').hidden=fixed;
  $('duration').disabled=config.kind==='apparatus';$('hand-controls').hidden=config.kind!=='hand';
  $('power-controls').hidden=!fixed;$('power').textContent=powered?'打点电源已启动':'① 启动打点电源';$('power').setAttribute('aria-pressed',String(powered));$('graph-parameters').hidden=fixed;
  $('acceleration').min=config.kind==='brake'?-2:-2;$('acceleration').max=config.kind==='brake'?-.1:2;$('v0').min=config.kind==='brake'?.1:-2;
  $('model-note').textContent={constant:'理想直线运动：在整个记录时段内加速度恒定。允许速度过零后反向。',brake:'沿初速度方向匀减速，速度达到零后保持静止；停车后加速度设为零，必须分段分析。',variable:'对照模型：a(t) = a₀ + jt，j固定为0.8 m/s³，即每秒加速度增加0.8 m/s²。参数中的a表示初始加速度；不可套用恒加速度公式。',apparatus:'理想槽码牵引演示：忽略摩擦和绳、滑轮质量，固定 a = 0.40 m/s²、由静止释放。只展示1.6 s内的有效记录，槽码尚未落地；不在此场景研究质量与力。',hand:'用拉动速度滑块模拟手拉。每0.02 s采样一次，速度在相邻采样间连续过渡；启停与改变快慢都可留下记录。它不是恒加速度实验。'}[config.kind];
  $('scene-name').textContent=config.name;updateDraft();
}
function updateDraft(){
  $('v0-value').textContent=`${fmt(Number($('v0').value),1)} m/s`;$('a-value').textContent=`${fmt(Number($('acceleration').value),1)} m/s²`;$('duration-value').textContent=`${fmt(Number($('duration').value),1)} s`;
  $('graph-v0').min=$('v0').min;$('graph-v0').value=$('v0').value;$('graph-acceleration').max=$('acceleration').max;$('graph-acceleration').value=$('acceleration').value;$('graph-v0-value').textContent=$('v0-value').textContent;$('graph-a-value').textContent=$('a-value').textContent;
  const dirty=Number($('v0').value)!==config.v0||Number($('acceleration').value)!==config.a||Number($('duration').value)!==config.duration;
  $('draft-note').textContent=dirty?'参数待应用。点击上方按钮生成新实验；先保存 A/B 可保留比较。':'当前条件已应用。改变参数后需重新实验，已有记录不会随之改变。';
}
function applyConfig(next){stop();previous=structuredClone(config);config=next;t=0;selected=0;powered=false;handRecording=false;handAccumulator=0;$('measure-answer').hidden=true;$('manual-distance').value='';syncControls();render();notify(`${config.name}已准备好。点击播放，或查看完整模拟记录。`);}
function moveTime(value){stop();t=clamp(Number(value)||0,0,activeEnd());render();}

function line(x1,y1,x2,y2,stroke='#385061',width=1,extra=''){return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${width}" ${extra}/>`;}
function text(x,y,value,fill,extra=''){return `<text x="${x}" y="${y}" ${fill?`style="fill:${fill}"`:''} ${extra}>${value}</text>`;}
function arrow(x1,y,x2,color,labelText){if(Math.abs(x2-x1)<.1)return text(x1,y-6,labelText,color);const sign=Math.sign(x2-x1);return line(x1,y,x2,y,color,2.5)+`<path d="M${x2-sign*7},${y-5} L${x2},${y} L${x2-sign*7},${y+5}" fill="none" stroke="${color}" stroke-width="2"/>`+text((x1+x2)/2,y-9,labelText,color,'text-anchor="middle"');}
function renderApparatus(){
  const s=stateAt(config,t),e=extent(config),span=Math.max(.4,e.max-e.min),X=x=>200+(x-e.min)/span*520,cx=X(s.x);
  let out=`<defs><linearGradient id="car-paint" x2="0" y2="1"><stop stop-color="#8cede4"/><stop offset="1" stop-color="#397d8b"/></linearGradient></defs>`;
  out+=line(170,175,790,175,'#526d7d',5)+line(178,180,178,220)+line(784,180,784,220);
  for(let i=0;i<=5;i++){const x=e.min+span*i/5;out+=line(X(x),180,X(x),188)+text(X(x),205,fmt(axis*x,2),null,'text-anchor="middle"');}
  out+=text(805,204,'位置 / m')+arrow(695,240,axis===1?805:585,color.current,`正方向 ${axis===1?'→':'←'}`);
  out+=`<rect x="40" y="117" width="93" height="58" rx="8" fill="#233749" stroke="#587385"/><rect x="53" y="128" width="47" height="18" rx="3" fill="#0a1726"/>`+text(59,141,'50 Hz',color.current)+`<circle cx="119" cy="139" r="4" fill="${playing?color.current:'#526472'}"/><rect x="26" y="159" width="135" height="9" fill="#f0eedb"/>`+text(85,98,'电火花计时器',null,'text-anchor="middle"');
  // The physical strip travels; marks are emitted at the fixed electrode, not ahead of the car.
  out+=`<path d="M133 163 H${cx}" stroke="#e2dfc6" stroke-width="6"/>`;
  if(playing&&direction>0)out+=`<path d="M117 146l-5 8 9-3-4 10" fill="none" stroke="#ffc585" stroke-width="2"/>`;
  if(config.kind==='apparatus')out+=line(cx+30,143,813,143,'#b4c2c9',1.5)+`<circle cx="813" cy="153" r="10" fill="#172c3b" stroke="#658390"/>`+line(823,153,823,172+s.x/span*45,'#b4c2c9',1.5)+`<rect x="813" y="${172+s.x/span*45}" width="21" height="24" rx="2" fill="#ab9677"/>`+text(850,192,'槽码')+text(470,28,'槽码牵引 · 先打点，再释放小车','#a7c8d4','text-anchor="middle"');
  else out+=text(460,28,config.kind==='hand'?'手拉纸带 · 拖动拉速滑块留下自己的记录':'理想运动模型 · 参数与纸带由同一运动生成','#a7c8d4','text-anchor="middle"');
  if(config.kind==='hand')out+=`<path d="M${cx-20} 147 q12 -18 23 -8 l24 5 v22 h-35 z" fill="#d6b28a" stroke="#ffe0b8"/>`+text(cx,129,'拉动端',null,'text-anchor="middle"');
  else out+=`<rect x="${cx-30}" y="137" width="60" height="28" rx="6" fill="url(#car-paint)"/><rect x="${cx-16}" y="129" width="32" height="12" rx="4" fill="#9be7e6"/><circle cx="${cx-19}" cy="168" r="7" fill="#101c29" stroke="#9ab3c1"/><circle cx="${cx+19}" cy="168" r="7" fill="#101c29" stroke="#9ab3c1"/>`;
  if($('vectors').checked){out+=arrow(cx,65,cx+clamp(s.v*42,-100,100),color.current,`v ${fmt(s.v*axis)} m/s`);out+=arrow(cx,102,cx+clamp(s.a*25,-100,100),color.a,`a ${fmt(s.a*axis)} m/s²`);}
  $('apparatus').innerHTML=out;
  $('metric-t').textContent=`${fmt(t)} s`;$('metric-x').textContent=`${fmt(s.x*axis,3)} m`;$('metric-v').textContent=`${fmt(s.v*axis)} m/s`;$('metric-a').textContent=config.kind==='hand'?'观察速度变化':`${fmt(s.a*axis)} m/s²`;
  $('timeline').max=activeEnd();$('timeline').value=t;$('finish').disabled=config.kind==='hand';$('future').disabled=config.kind==='hand';
}

function visiblePoints(){return countPoints(config,group,config.kind==='hand'||$('future').checked?activeEnd():t);}
function renderTape(){
  const end=config.kind==='hand'||$('future').checked?activeEnd():t,raw=dots(config,end),points=visiblePoints(),e=extent(config),span=Math.max(.1,e.max-e.min),X=x=>60+(x-e.min)/span*780;
  const turning=config.kind!=='hand'&&config.kind!=='brake'&&config.v0*stateAt(config,activeEnd()).v<0;
  $('tape-note').textContent=turning?'此过程发生反向：下图切换为等时位置记录，序号仍按时间排列；重合位置不代表同一时刻。这不是可往返拉动的真实纸带装置。':`50 Hz：相邻原始点间隔0.02 s。每${group}个原始间隔选一个计数点，T = ${fmt(group*DT)} s；下图按记录坐标展开。`;
  let out=`<rect width="900" height="160" rx="10" fill="#edf1eb"/>`+line(55,108,855,108,'#839491');
  for(let i=0;i<=20;i++){const x=e.min+span*i/20;out+=line(X(x),108,X(x),i%5===0?122:115,'#839491');if(i%5===0)out+=text(X(x),142,`${fmt(x*100*axis,1)}`,'#425554','text-anchor="middle"');}
  out+=text(866,140,'cm','#425554');
  for(const p of raw)out+=`<circle cx="${X(p.x)}" cy="68" r="1.6" fill="#6d7977"/>`;
  for(const p of points){out+=`<g data-point="${p.n}" tabindex="0" role="button" aria-label="计数点${label(p.n)}，时刻${fmt(p.t)}秒"><circle cx="${X(p.x)}" cy="68" r="${p.n===selected?7:4}" fill="${p.n===selected?'#16766f':'#314c53'}"/><circle cx="${X(p.x)}" cy="68" r="14" fill="transparent"/>`;
    if(points.length<28||p.n%Math.ceil(points.length/22)===0||p.n===selected)out+=text(X(p.x),p.n%2?43:29,label(p.n),'#345257','text-anchor="middle"');out+='</g>';}
  const from=Number($('from').value)||0,to=$('to').options.length<2?Math.min(2,points.length-1):Number($('to').value);
  if(points[from]&&points[to])out+=arrow(X(points[from].x),92,X(points[to].x),'#bd7530',`${label(from)} → ${label(to)}`);
  $('tape').innerHTML=out;$('tape').style.width=zoom?'200%':'100%';
  const options=points.map(p=>`<option value="${p.n}">${label(p.n)} · ${fmt(p.t)} s</option>`).join('');
  $('from').innerHTML=options;$('to').innerHTML=options;
  $('from').value=clamp(from,0,Math.max(0,points.length-1));$('to').value=clamp(to,0,Math.max(0,points.length-1));
  $('point-index').max=Math.max(0,points.length-1);$('point-index').value=Math.min(selected,points.length-1);
  $('data-body').innerHTML=points.map(p=>{const v=p.n>0&&p.n<points.length-1?centeredVelocity(config,p.n,group):null;return `<tr data-point="${p.n}" tabindex="0" class="${p.n===selected?'selected':''}" aria-label="选择计数点${label(p.n)}"><td>${label(p.n)}</td><td>${fmt(p.t)}</td><td>${fmt(p.x*100*axis,2)}</td><td>${p.delta===null?'—':fmt(p.delta*100*axis,2)}</td><td>${v===null?'—':fmt(v*axis,3)}</td></tr>`;}).join('');
  renderMeasurement();
}
function renderMeasurement(){
  const from=Number($('from').value),to=Number($('to').value);
  try{
    const m=measurement(config,from,to,group);$('measure-summary').textContent=`${label(from)} → ${label(to)}：跨过 ${m.intervals} 个原始时间间隔。先读出两端坐标，再相减；当前${axis===1?'向右':'向左'}为正。`;
    $('measure-answer').textContent=`Δt = ${m.intervals} × 0.02 = ${fmt(m.dt)} s；Δx = ${fmt(m.dx*axis*100,2)} cm = ${fmt(m.dx*axis,4)} m；平均速度 = Δx/Δt = ${fmt(m.average*axis,3)} m/s。`;
  }catch{$('measure-summary').textContent='先播放或查看完整记录，至少取得两个计数点，再选择先后两个不同点。';$('measure-answer').textContent='请先选择有效的测量区间。';}
}
function selectPoint(index){
  const pts=visiblePoints();if(!pts[index])return;stop();selected=index;
  // Keep the recorded strip on screen when its earlier points are inspected.
  if(config.kind!=='hand')$('future').checked=true;
  t=pts[index].t;render();
  const all=countPoints(config,group);if(index>0&&index<all.length-1){$('from').value=index-1;$('to').value=index+1;renderMeasurement();}
}

function graphMarkup(c,key,time,options={}){
  const {compares=[],showArea=false,showSlope=false,full=true,sign=axis,point=null,areaFrom=0}=options;
  const series=[{c,key:'current'},...compares],all=series.flatMap(s=>graphSamples(s.c));
  const xmax=Math.max(.1,recordEnd(c),...compares.map(s=>recordEnd(s.c)));
  const values=all.map(p=>p[key]*sign);let low=Math.min(0,...values),high=Math.max(0,...values);if(high-low<.2){low-=.1;high+=.1;}const pad=(high-low)*.14;low-=pad;high+=pad;
  const X=x=>57+x/xmax*520,Y=y=>251-(y-low)/(high-low)*210;
  let out='';for(let i=0;i<=4;i++){const y=low+(high-low)*i/4;out+=line(57,Y(y),577,Y(y),'#243646',1)+text(48,Y(y)+4,fmt(y,2),null,'text-anchor="end"');const x=xmax*i/4;out+=line(X(x),41,X(x),251,'#243646',1)+text(X(x),275,fmt(x,2),null,'text-anchor="middle"');}
  out+=line(57,Y(0),577,Y(0),'#617789',1.2)+text(12,20,`${key} / ${key==='x'?'m':key==='v'?'m/s':'m/s²'}`)+text(570,295,'t / s');
  const clipId=`plot-${++graphCounter}`;out+=`<defs><clipPath id="${clipId}"><rect x="56" y="40" width="522" height="212"/></clipPath></defs><g clip-path="url(#${clipId})">`;
  if(showArea&&key==='v'){
    const count=100;
    for(let i=0;i<count;i++){const ta=areaFrom+(time-areaFrom)*i/count,tb=areaFrom+(time-areaFrom)*(i+1)/count,va=stateAt(c,ta).v*sign,vb=stateAt(c,tb).v*sign;
      if(va*vb<0){const z=ta+(tb-ta)*Math.abs(va)/(Math.abs(va)+Math.abs(vb));out+=`<path d="M${X(ta)} ${Y(0)} V${Y(va)} L${X(z)} ${Y(0)} Z" fill="${va<0?color.negative:color.current}" opacity=".18"/><path d="M${X(z)} ${Y(0)} L${X(tb)} ${Y(vb)} V${Y(0)} Z" fill="${vb<0?color.negative:color.current}" opacity=".18"/>`;}
      else out+=`<path d="M${X(ta)} ${Y(0)} V${Y(va)} L${X(tb)} ${Y(vb)} V${Y(0)} Z" fill="${(va+vb)<0?color.negative:color.current}" opacity=".18"/>`;
    }
  }
  for(const item of series){let samples=graphSamples(item.c,180);if(item.key==='current'&&!full)samples=samples.filter(p=>p.t<=time+1e-7);if(item.key==='current'&&!full)samples.push(stateAt(item.c,time));
    // A braking acceleration jumps at stop; explicitly draw the two constant pieces.
    if(key==='a'&&item.c.kind==='brake'){
      const stopTime=-item.c.v0/item.c.a,end=item.key==='current'&&!full?time:item.c.duration;
      out+=line(X(0),Y(item.c.a*sign),X(Math.min(end,stopTime)),Y(item.c.a*sign),color[item.key],2.5,item.key!=='current'?'stroke-dasharray="7 5"':'');
      if(end>=stopTime)out+=line(X(stopTime),Y(0),X(end),Y(0),color[item.key],2.5,item.key!=='current'?'stroke-dasharray="7 5"':'');
    }else{const path=samples.map((p,i)=>`${i?'L':'M'}${X(p.t)} ${Y(p[key]*sign)}`).join(' ');out+=`<path d="${path}" fill="none" stroke="${color[item.key]}" stroke-width="2.7" ${item.key!=='current'?`stroke-dasharray="${item.key==='a'?'9 5':'3 5'}"`:''}/>`;}
  }
  if(key==='v'){const measured=countPoints(c,group,full?c.duration:time);for(const p of measured){const v=p.n<measured.length-1?centeredVelocity(c,p.n,group):null;if(v!==null)out+=`<circle cx="${X(p.t)}" cy="${Y(v*sign)}" r="${p.n===point?5:2.5}" fill="#08111c" stroke="${color.current}" stroke-width="1.5"/>`;}}
  const s=stateAt(c,time);out+=line(X(time),40,X(time),251,'#a8bbc8',1,'stroke-dasharray="4 4"')+`<circle cx="${X(time)}" cy="${Y(s[key]*sign)}" r="5" fill="${color.current}"/>`;
  if(showSlope&&(key==='v'||key==='x')&&c.kind!=='hand'){
    const slope=(key==='v'?s.a:s.v)*sign;let left=Math.max(0,time-xmax*.11),right=Math.min(xmax,time+xmax*.11);
    if(c.kind==='brake'){const z=-c.v0/c.a;if(time>=z)left=Math.max(left,z);else right=Math.min(right,z);}
    const y0=s[key]*sign;out+=line(X(left),Y(y0+slope*(left-time)),X(right),Y(y0+slope*(right-time)),color.a,2,'stroke-dasharray="5 3"');
  }
  out+='</g>';
  if(showSlope&&(key==='v'||key==='x')&&c.kind!=='hand')out+=text(576,23,`当前斜率 ${fmt((key==='v'?s.a:s.v)*sign)} ${key==='v'?'m/s²':'m/s'}`,color.a,'text-anchor="end"');
  return out;
}
function renderGraphs(){
  const compares=['a','b'].filter(k=>saved[k]).map(key=>({key,c:saved[key]}));
  for(const key of ['x','v','a'])$(`graph-${key}`).innerHTML=graphMarkup(config,key,t,{compares,showArea:$('area').checked,showSlope:$('slope').checked,full:$('future').checked,point:selected});
  const s=stateAt(config,t);$('x-explain').textContent=`当前位移 ${fmt(s.x*axis,3)} m。位置图的斜率是速度；曲线向下不代表轨道向下。`;
  $('v-explain').textContent=`到 ${fmt(t)} s 的有向面积 = ${fmt(s.x*axis,3)} m。轴上方记正、下方记负；空心点由纸带邻段估算，实线为模型速度。`;
  $('a-explain').textContent=config.kind==='hand'?'手拉速度改变时加速度可能剧烈变化。离散采样只用于观察，不用于恒加速度拟合。':`当前 a = ${fmt(s.a*axis)} m/s²。${config.kind==='brake'?'停车前后是两段不同运动。':'判断是否匀变速，要看加速度是否保持不变。'}`;
  $('comparison').innerHTML=['a','b'].map(k=>saved[k]?`<div class="compare-card ${k}"><strong>实验 ${k.toUpperCase()}</strong> · ${escape(saved[k].name)}<br>v₀=${fmt(saved[k].v0*axis)} m/s；${saved[k].kind==='hand'?'手拉记录':`a${saved[k].kind==='variable'?'₀':''}=${fmt(saved[k].a*axis)} m/s²`}；记录 ${fmt(recordEnd(saved[k]))} s <button data-restore="${k}">载入</button></div>`:'').join('')||'<p class="small">点击“保存为 A”，改变参数后保存 B，三条图像会用统一坐标叠加对比。保存的是整次模拟实验；手拉仅保存实际采集部分。</p>';
}

function formulaFigure(v0,a,time){
  const end=v0+a*time,scale=110/Math.max(.5,v0,v0+a*config.duration),base=150,xx=35+265*time/config.duration;
  return `<svg viewBox="0 0 370 190" role="img" aria-label="速度图面积分解成初速度矩形与速度变化三角形">${line(35,base,340,base,'#617789')}${line(35,base,35,20,'#617789')}<path d="M35 ${base} H${xx} V${base-v0*scale} H35Z" fill="#6be3da" opacity=".2"/><path d="M35 ${base-v0*scale} H${xx} V${base-end*scale}Z" fill="#ffc585" opacity=".3"/>${line(35,base-v0*scale,xx,base-end*scale,color.current,3)}${time>config.duration*.3&&v0>0?text((35+xx)/2,base-v0*scale/2+5,'v₀t',color.current):''}${time>config.duration*.3&&a>0?text(xx-55,base-(v0+a*time*.4)*scale,'½at²',color.a):''}${text(xx,175,`${fmt(time)} s`)}${text(15,22,'v')}</svg>`;
}
function renderEquations(){
  if(config.kind==='hand'||config.kind==='variable'){$('formula-content').innerHTML=`<div class="formula"><h4>先检查：加速度是否恒定？</h4><p>当前是${config.kind==='hand'?'手拉记录':'变加速度对照'}，不能直接使用 v=v₀+at 与 Δx=v₀t+½at² 概括整段运动。仍可用 Δx/Δt 求平均速度、用 Δv/Δt 求平均加速度，v–t 图的有向面积仍表示位移。</p><p class="substitution">对照任务：切换“向右匀加速”，保持相近的初速度，比较速度图是直线还是曲线。</p></div>`;return;}
  const stopTime=config.kind==='brake'?-config.v0/config.a:Infinity,u=Math.min(t,stopTime),v0=config.v0*axis,a=config.a*axis,s=stateAt(config,t);
  const warning=config.kind==='brake'?`停车时刻 t停 = ${fmt(stopTime)} s。以下恒加速度公式只计算到 ${fmt(u)} s；停车后保持静止，不再延续原来的加速度。`:'适用条件：同一段直线运动，加速度恒定。先定正方向，再代入带符号的量。';
  const fig=config.v0>=0&&config.a>=0?formulaFigure(config.v0,config.a,u):`<svg viewBox="0 0 600 300" role="img" aria-label="当前运动的速度图有向面积">${graphMarkup(config,'v',t,{showArea:true,full:true})}</svg>`;
  $('formula-content').innerHTML=`<p class="small">${warning}</p><div class="formula-grid"><div class="formula"><h4>速度：开始的速度 ＋ 速度变化量</h4><div class="math">v = v₀ + at</div><p>初速度决定速度图的起点，加速度决定图线的斜率。</p><p class="substitution">v = (${fmt(v0)}) + (${fmt(a)}) × ${fmt(u)} = ${fmt(s.v*axis)} m/s</p><div class="math">v² − v₀² = 2aΔx</div><p>同一段恒加速度运动中消去时间得到。不涉及时间时可优先考虑；由 v² 求 v 时，还需根据运动方向选择符号。</p></div><div class="formula"><h4>位移：速度图中的有向面积</h4>${fig}<div class="math">Δx = v₀t + ½at²</div><p class="substitution">Δx = (${fmt(v0)}) × ${fmt(u)} + ½ × (${fmt(a)}) × ${fmt(u)}² = ${fmt(s.x*axis,3)} m</p><p>向右匀加速时可直观看成矩形＋三角形；减速或反向时要计算带正负号的面积。平均速度 (v₀+v)/2 同样要求该时段加速度恒定。</p></div></div>`;
}
function render(){renderApparatus();renderTape();if(!$('analysis').hidden)renderGraphs();if(!$('equations').hidden)renderEquations();}

const challenges=[
  {title:'① 末速度',question:'小车以2 m/s向右运动，加速度大小为1 m/s²、方向向右。求开始计时后3 s末的速度。',intervals:['从0到3 s','从2到3 s','只研究3 s这一时刻，不考虑此前过程'],interval:0,sign:'positive',formula:0,answer:5,unit:'m/s',config:configFor('accelerate',{v0:2,a:1,duration:3}),text:'选定0—3 s：向右为正，v₀=2 m/s，a=1 m/s²，v=2+1×3=5 m/s。向左为正时，各有向量符号翻转，v=−5 m/s。',hint:'“3 s末”要找这个时刻的速度，可以从已知初始状态研究到3 s。'},
  {title:'② 第几秒内',question:'小车由静止开始向右匀加速，a=1 m/s²。求第3秒内的位移（不是前3秒）。',intervals:['从0到3 s','从2到3 s','从3到4 s'],interval:1,sign:'positive',formula:2,answer:2.5,unit:'m',config:configFor('accelerate',{v0:0,a:1,duration:3}),text:'第3秒内对应2—3 s。Δx=x(3)−x(2)=½×1×(3²−2²)=2.5 m。也可用第2秒末速度2 m/s作为这一段初速度，持续时间1 s。',hint:'在时间轴上，第1秒是0—1 s，第2秒是1—2 s，第3秒在哪里？'},
  {title:'③ 刹车边界',question:'小车以2 m/s向右运动，以1 m/s²的加速度大小刹车，停下后保持静止。求开始刹车后3 s内的位移。符号一栏填写刹车阶段的加速度符号。',intervals:['0—3 s始终以原加速度运动','0—2 s刹车，2—3 s静止','0—1 s刹车，1—3 s静止'],interval:1,sign:'negative',formula:3,answer:2,unit:'m',config:configFor('brake',{v0:2,a:-1,duration:3}),text:'向右为正，a=−1 m/s²。先求停车时间：0=2−t，得2 s。位移只累积到停车：Δx=2×2−½×1×2²=2 m。最后1 s静止。',hint:'先令末速度为零，求出停车时间，再与题目的3 s比较。'},
  {title:'④ 无时间条件',question:'小车向右匀加速，速度从1 m/s增加到2 m/s，位移大小为1.5 m。求加速度。',intervals:['从速度1 m/s到2 m/s的过程','假设经过1 s','假设由静止开始'],interval:0,sign:'positive',formula:1,answer:1,unit:'m/s²',config:configFor('accelerate',{v0:1,a:1,duration:1}),text:'研究速度从1到2 m/s的同一段过程：a=(v²−v₀²)/(2Δx)=(4−1)/(2×1.5)=1 m/s²。向左为正时位移为−1.5 m，加速度为−1 m/s²。',hint:'题目没有提供时间，也不要求时间。哪一个关系式可以不出现t？'},
  {title:'⑤ 负号与减速',question:'小车以1 m/s向左运动，加速度大小为0.5 m/s²、方向也向左。求2 s末的速度，注意速度不是速率。',intervals:['从0到2 s','从1到2 s','从2到3 s'],interval:0,sign:'negative',formula:0,answer:-2,unit:'m/s',config:configFor('accelerate',{v0:-1,a:-.5,duration:2}),text:'向右为正时，v₀=−1 m/s，a=−0.5 m/s²，v=−1−0.5×2=−2 m/s。速度与加速度同向，速率增大；负加速度不一定表示减速。',hint:'分别画出速度和加速度的方向；再和你选择的正方向比较。'}
];
let challengeIndex=0;
function renderChallenge(){
  const c=challenges[challengeIndex];$('challenge-tabs').innerHTML=challenges.map((v,i)=>`<button data-challenge="${i}" aria-pressed="${i===challengeIndex}">${v.title}</button>`).join('');$('challenge-question').textContent=c.question;$('challenge-unit').textContent=`（${c.unit}）`;
  $('challenge-interval').innerHTML='<option value="">请选择</option>'+c.intervals.map((v,i)=>`<option value="${i}">${v}</option>`).join('');
  $('challenge-formula').innerHTML='<option value="">请选择</option>'+['v=v₀+at','v²−v₀²=2aΔx','前后两时刻的位置相减 / 分段重设起点','先求停车时间，再求停车前位移'].map((v,i)=>`<option value="${i}">${v}</option>`).join('');
  $('challenge-result').value='';$('challenge-sign').value='';$('challenge-feedback').textContent='先把题意变成明确的过程，最后才代入计算。';$('challenge-solution').hidden=true;
}
function submitChallenge(){
  const c=challenges[challengeIndex],sign=Number($('challenge-axis').value),expectedSign=sign===1?c.sign:({positive:'negative',negative:'positive',zero:'zero'})[c.sign];
  if($('challenge-interval').value!==String(c.interval)){$('challenge-feedback').textContent=`先检查研究时段。${c.hint}`;return;}
  if($('challenge-sign').value!==expectedSign){$('challenge-feedback').textContent='请检查加速度方向与所选正方向的关系。正负表示方向，不能直接用“加速/减速”判断正负。';return;}
  if($('challenge-formula').value!==String(c.formula)){$('challenge-feedback').textContent='请重新考虑这一题的优先解法：同一时段、已知量、待求量和运动边界都要对应。其他正确解法也可以先写在纸上核对。';return;}
  const value=$('challenge-result').value;if(value===''||!Number.isFinite(Number(value))){$('challenge-feedback').textContent='请填写有限数值，并注意题目要求的单位。';return;}
  if(Math.abs(Number(value)-c.answer*sign)>.005){$('challenge-feedback').textContent='过程、方向与关系选择正确。再检查代入数值、正负号和单位；必要时先在纸上完成计算。';return;}
  $('challenge-feedback').textContent='分析与计算都正确。现在可以用图像验证，再换一个正方向重新做一次。';
}

document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
$('steps').onclick=e=>{const b=e.target.closest('[data-step]');if(b){step=Number(b.dataset.step);renderLesson();render();}};
$('next-step').onclick=()=>{if(step===4)setMode('challenge');else{step++;renderLesson();render();}};
$('hint').onclick=()=>{$('hint-text').hidden=false;$('hint-text').textContent=lessons[step].hints[Math.min(hintLevel++,2)];};
$('prediction').oninput=()=>{predictions[step]=$('prediction').value;persist();};
$('scenario').onchange=()=>applyConfig(configFor($('scenario').value));
for(const id of ['v0','acceleration','duration'])$(id).oninput=updateDraft;
for(const [graphId,mainId] of [['graph-v0','v0'],['graph-acceleration','acceleration']])$(graphId).oninput=()=>{$(mainId).value=$(graphId).value;updateDraft();};
document.querySelectorAll('[data-adjust]').forEach(b=>b.onclick=()=>{const [id,amount]=b.dataset.adjust.split(':');const input=$(id);input.value=clamp(Number(input.value)+Number(amount),Number(input.min),Number(input.max));updateDraft();});
$('apply').onclick=()=>{try{applyConfig(configFor(config.preset,{v0:Number($('v0').value),a:Number($('acceleration').value),duration:Number($('duration').value)}));}catch(e){notify(e.message);}};
$('graph-apply').onclick=()=>{$('apply').click();t=activeEnd();render();notify('新参数已应用，图像显示完整模拟记录。A/B 对比保持不变。');};
$('power').onclick=()=>{powered=!powered;if(!powered)stop();$('power').textContent=powered?'打点电源已启动':'① 启动打点电源';$('power').setAttribute('aria-pressed',String(powered));$('power-status').textContent=powered?'现在按播放，释放小车 / 拉动纸带。':'先启动打点，再释放小车 / 拉动纸带。';};
$('axis').onchange=()=>{axis=Number($('axis').value);render();notify('正方向已改变。实际运动和纸带记录保持不变，位移、速度、加速度的表示随之改变。');};
$('play').onclick=()=>{if(playing){stop();return;}if((config.kind==='apparatus'||config.kind==='hand')&&!powered){notify('请先点击“启动打点电源”，再释放小车或拉动纸带。');return;}if(t>=activeEnd()-.0001){if(config.kind==='hand'&&config.samples.at(-1).t<config.duration){handRecording=true;}else t=0;}if(config.kind==='hand'&&config.samples.length===1)handRecording=true;setPlaying(true);};
$('reverse').onclick=()=>{handRecording=false;if(playing&&direction<0){stop();return;}if(t===0)t=activeEnd();setPlaying(true,-1);render();};
$('reset').onclick=()=>{stop();t=0;selected=0;handRecording=false;render();notify('已回到起点，实验数据保留。手拉纸带要重新采集时，请点击“应用参数”。');};
$('step-back').onclick=()=>moveTime(t-DT);$('step-forward').onclick=()=>moveTime(t+DT);$('timeline').oninput=()=>{handRecording=false;moveTime($('timeline').value);};
$('finish').onclick=()=>{stop();t=activeEnd();render();notify('已显示这次理想模型的完整模拟记录，可开始测量。');};
$('pull-speed').oninput=()=>{$('pull-value').textContent=`${fmt(Number($('pull-speed').value))} m/s`;};
for(const id of ['vectors','future','area','slope'])$(id).onchange=render;
$('group').onchange=()=>{group=Number($('group').value);selected=0;$('from').innerHTML='';$('to').innerHTML='';$('measure-answer').hidden=true;render();};
$('zoom-tape').onclick=()=>{zoom=!zoom;$('zoom-tape').textContent=zoom?'还原纸带比例':'放大纸带 2×';renderTape();};
for(const id of ['from','to'])$(id).onchange=()=>{$('measure-answer').hidden=true;renderTape();};
$('reveal-measure').onclick=()=>{$('measure-answer').hidden=!$('measure-answer').hidden;};
$('check-distance').onclick=()=>{try{const m=measurement(config,Number($('from').value),Number($('to').value),group),input=$('manual-distance').value;if(input===''||!Number.isFinite(Number(input))){notify('请先输入带单位含义的有限数值：这里填写 cm。');return;}notify(Math.abs(Number(input)-m.dx*axis*100)<=.1?'读数正确（允许0.1 cm的读数偏差）。接下来将cm换成m，再除以时间。':'请再检查两端刻度、正方向以及cm单位。位移等于末坐标减初坐标。');}catch(e){notify(e.message);}};
for(const id of ['tape','data-body']){const handler=e=>{const el=e.target.closest('[data-point]');if(el)selectPoint(Number(el.dataset.point));};$(id).onclick=handler;$(id).onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();handler(e);}};}
$('point-index').oninput=()=>selectPoint(Number($('point-index').value));
$('all-graphs').onclick=()=>{const open=$('x-card').hidden;$('x-card').hidden=!open;$('a-card').hidden=!open;$('all-graphs').setAttribute('aria-pressed',String(open));$('all-graphs').textContent=open?'收起 x–t 与 a–t':'展开 x–t 与 a–t';renderGraphs();};
for(const key of ['x','v','a'])$(`graph-${key}`).onclick=e=>{const svg=e.currentTarget,pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const x=pt.matrixTransform(svg.getScreenCTM().inverse()).x;const xmax=Math.max(.1,recordEnd(config),...Object.values(saved).filter(Boolean).map(recordEnd));moveTime(clamp((x-57)/520,0,1)*xmax);};
for(const key of ['a','b'])$(`save-${key}`).onclick=()=>{saved[key]=structuredClone(config);persist();renderGraphs();notify(`实验 ${key.toUpperCase()} 已保存。修改参数并应用，即可在相同坐标中比较。`);};
$('clear-compare').onclick=()=>{saved={a:null,b:null};persist();renderGraphs();};
$('comparison').onclick=e=>{const b=e.target.closest('[data-restore]');if(b&&saved[b.dataset.restore])applyConfig(structuredClone(saved[b.dataset.restore]));};
$('formula-toggle').onclick=()=>{const hide=!$('formula-content').hidden;$('formula-content').hidden=hide;$('formula-toggle').setAttribute('aria-expanded',String(!hide));$('formula-toggle').textContent=hide?'显示公式，核对理解':'隐藏公式，试着回忆';};
['change','evidence','conclusion'].forEach(k=>$(`note-${k}`).oninput=persist);
$('export').onclick=()=>{const rows=countPoints(config,group).map(p=>`${label(p.n)}\t${fmt(p.t)}\t${fmt(p.x*axis,5)}\t${p.delta===null?'':fmt(p.delta*axis,5)}`).join('\n');const notes=['change','evidence','conclusion'].map((k,i)=>`${['改变的条件','观察和证据','结论与问题'][i]}：${$(`note-${k}`).value}`).join('\n');const content=`直线运动探究实验室 · 模拟实验记录\n${new Date().toLocaleString('zh-CN')}\n场景：${config.name}\n正方向：${axis===1?'右':'左'}\n打点频率：50 Hz；计数间隔：${group*DT} s\n初速度：${config.v0*axis} m/s；初始加速度：${config.a*axis} m/s²\n${notes}\n\n计数点\t时刻/s\t位置/m\t段位移/m\n${rows}\n\n对比实验（模型参数）：\n${JSON.stringify(saved,null,2)}`;const url=URL.createObjectURL(new Blob(['\ufeff',content],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='直线运动实验记录.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('实验记录已导出。');};
const investigations=[
  ['初速度与加速度','accelerate','先保存 A，保持 a 不变，只增大 v₀。比较 v–t 图起点和斜率。'],
  ['越来越快就是匀加速？','variable','先记录变加速度运动并保存 A，再用“向右匀加速”作 B。点都越来越疏，速度图一样吗？'],
  ['换取点间隔','accelerate','完成一条纸带，分别每2、5、10个原始间隔取点。邻段速度估算和时间间隔怎样变化？'],
  ['负加速度一定减速？','turn','完整观察速度过零的前后，比较 v 与 a 的方向，再翻转坐标正方向。'],
  ['亲手拉一条纸带','hand','播放后改变拉动速度。先慢后快，再保持匀速。哪些记录可以支持你的判断？']
];
$('research-buttons').innerHTML=investigations.map((v,i)=>`<button data-investigation="${i}">${v[0]}</button>`).join('');
$('research-buttons').onclick=e=>{const b=e.target.closest('[data-investigation]');if(!b)return;const [,preset,tip]=investigations[Number(b.dataset.investigation)];applyConfig(configFor(preset));$('research-tip').textContent=tip;};
$('challenge-tabs').onclick=e=>{const b=e.target.closest('[data-challenge]');if(b){challengeIndex=Number(b.dataset.challenge);renderChallenge();}};
$('submit-challenge').onclick=submitChallenge;$('challenge-hint').onclick=()=>{$('challenge-feedback').textContent=challenges[challengeIndex].hint;};
$('challenge-reveal').onclick=()=>{const c=challenges[challengeIndex];$('challenge-solution').hidden=false;$('challenge-solution').innerHTML=`<p class="solution-copy">${c.text}</p><svg viewBox="0 0 600 300" role="img" aria-label="挑战题速度时间图">${graphMarkup(c.config,'v',c.config.duration,{full:true,showArea:c.unit==='m',areaFrom:challengeIndex===1?2:0,sign:Number($('challenge-axis').value)})}</svg><p class="small">图像按所选正方向显示；解析中的数值先以向右为正说明。${challengeIndex===1?'阴影只对应第3秒内，即2—3 s。':''}</p>`;};
$('challenge-axis').onchange=()=>{$('challenge-solution').hidden=true;$('challenge-feedback').textContent='正方向已改变，请重新检查各物理量的符号。';};
function frame(now){
  if(playing){const dt=Math.min((now-lastFrame)/1000,.1)*Number($('speed').value);
    if(config.kind==='hand'&&handRecording&&direction>0){handAccumulator+=dt;while(handAccumulator>=DT&&config.samples.at(-1).t<config.duration-1e-8){recordHand(config,Number($('pull-speed').value));handAccumulator-=DT;}t=config.samples.at(-1).t;if(t>=config.duration-1e-8){handRecording=false;stop();}}
    else{t=clamp(t+dt*direction,0,activeEnd());if((direction>0&&t>=activeEnd())||(direction<0&&t<=0))stop();}
    render();
  }lastFrame=now;requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
syncControls();renderLesson();renderChallenge();render();requestAnimationFrame(frame);
// Compact inspection hook shared by the browser smoke check; UI is the source of actions.
window.motionLab={snapshot:()=>({config:structuredClone(config),t,mode,step,playing,group,axis,saved:structuredClone(saved),selected,previous}),ready:true};
