import {spawn} from 'node:child_process';
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const out=resolve('outputs/motion-lab');mkdirSync(out,{recursive:true});
const port=9800+Math.floor(Math.random()*150),url=process.env.MOTION_URL||'http://127.0.0.1:8766/experiments/motion-lab/';
const browser=spawn(process.env.EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless=new','--disable-gpu','--no-first-run',`--remote-debugging-port=${port}`,`--user-data-dir=${out}/profile-${port}`,'about:blank'],{stdio:'ignore',windowsHide:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let ws,id=0;const pending=new Map(),errors=[],checks=[];
try{
 for(let i=0;i<80;i++){try{await fetch(`http://127.0.0.1:${port}/json/version`);break;}catch{await sleep(150);}}
 const target=await(await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json();
 ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id);}if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);};
 const send=(method,params={})=>new Promise((r,j)=>{const n=++id;const timer=setTimeout(()=>{pending.delete(n);j(Error(`CDP timeout ${method}`));},20000);pending.set(n,m=>{clearTimeout(timer);m.error?j(Error(JSON.stringify(m.error))):r(m.result);});ws.send(JSON.stringify({id:n,method,params}));});
 const ev=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result?.value;};
 const click=selector=>ev(`(()=>{const element=document.querySelector(${JSON.stringify(selector)});if(element.click)element.click();else element.dispatchEvent(new MouseEvent('click',{bubbles:true}));})()`);
 const set=(selector,value,event='change')=>ev(`document.querySelector(${JSON.stringify(selector)}).value=${JSON.stringify(String(value))};document.querySelector(${JSON.stringify(selector)}).dispatchEvent(new Event('${event}',{bubbles:true}))`);
 const check=async(name,expression)=>{assert.ok(await ev(expression),name);checks.push(name);console.log('PASS:',name);};
 const ready=async()=>{for(let i=0;i<100;i++){if(await ev('!!window.motionLab?.ready'))return;await sleep(100);}throw Error('Lab not ready');};
 const shot=async(name)=>{const r=await send('Page.captureScreenshot',{format:'png'});writeFileSync(`${out}/${name}.png`,Buffer.from(r.data,'base64'));};
 await send('Runtime.enable');await send('Page.enable');await send('Network.enable');await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1080,deviceScaleFactor:1,mobile:false});
 await send('Page.navigate',{url});await ready();await check('no initial horizontal overflow','document.documentElement.scrollWidth<=innerWidth');await check('initial guided state','motionLab.snapshot().step===0 && document.getElementById("analysis").hidden');await shot('desktop-intro');
 await click('#play');await sleep(250);await click('#play');await ev('window.pausedT=motionLab.snapshot().t');await sleep(150);await check('pause holds time','motionLab.snapshot().t===pausedT && pausedT>0');await click('#finish');await check('complete record','Math.abs(motionLab.snapshot().t-1.2)<1e-8');
 await click('[data-step="2"]');await check('progressive graphs revealed','!document.getElementById("analysis").hidden && document.getElementById("data-details").open');
 await click('#tape [data-point="2"]');await check('paper point maps to time and row','Math.abs(motionLab.snapshot().t-.2)<1e-8 && document.querySelector("#data-body tr.selected").textContent.startsWith("C")');
 await set('#from',0);await set('#to',2);await set('#manual-distance',6,'input');await click('#check-distance');await check('paper measurement accepts 6cm','document.getElementById("notice").textContent.includes("读数正确")');await click('#reveal-measure');await check('average velocity explanation','document.getElementById("measure-answer").textContent.includes("0.300 m/s")');
 await set('#group',10);await check('count spacing updates','motionLab.snapshot().group===10 && document.getElementById("tape-note").textContent.includes("0.20 s")');await set('#group',5);
 await click('#zoom-tape');await check('paper zoom only inside scroll container','document.getElementById("tape").style.width==="200%" && document.documentElement.scrollWidth<=innerWidth');await click('#zoom-tape');
 await click('[data-mode="explore"]');await click('#save-a');await set('#v0',.6,'input');await check('draft preserves previous experiment','motionLab.snapshot().config.v0===.2');await click('#apply');await check('apply preserves snapshot A','motionLab.snapshot().config.v0===.6 && motionLab.snapshot().saved.a.v0===.2');await click('#save-b');await click('#finish');await click('#all-graphs');
 await set('#graph-v0',.8,'input');await check('graph sliders sync with model controls','document.getElementById("v0").value==="0.8" && motionLab.snapshot().config.v0===.6');await click('#graph-apply');await check('graph apply creates new complete simulation','motionLab.snapshot().config.v0===.8 && motionLab.snapshot().t===1.2 && motionLab.snapshot().saved.a.v0===.2');
 await check('three SVG graphs and two saved comparisons','!document.getElementById("x-card").hidden && !document.getElementById("a-card").hidden && document.querySelectorAll(".compare-card").length===2');
 await check('unique IDs and all graph surfaces populated','(()=>{const ids=[...document.querySelectorAll("[id]")].map(e=>e.id);return new Set(ids).size===ids.length && ["x","v","a"].every(k=>document.getElementById("graph-"+k).tagName==="svg" && document.getElementById("graph-"+k).querySelectorAll("path,line").length>10);})()');
 await click('#graph-acceleration');await set('#graph-acceleration',.5,'input');await check('acceleration slider remains an independent control','document.getElementById("acceleration").value==="0.5"');await set('#graph-acceleration',1,'input');
 await set('#axis',-1);await check('axis changes representation not motion','motionLab.snapshot().config.v0===.8 && document.getElementById("metric-v").textContent.startsWith("-")');await set('#axis',1);
 for(const preset of ['uniform','accelerate','brake','turn','variable','apparatus']){
   await set('#scenario',preset);const duration=await ev('motionLab.snapshot().config.duration');
   for(const time of [0,duration/2,duration]){await set('#timeline',time,'input');await check(`${preset} at ${time}: finite display`,'![...document.querySelectorAll(".metrics b")].some(e=>/NaN|Infinity/.test(e.textContent)) && !/NaN|Infinity/.test(document.getElementById("graph-v").innerHTML)');}
   if(preset==='brake')await check('brake remains stopped','document.getElementById("metric-v").textContent==="0.00 m/s"');
   if(preset==='turn')await check('turn is labeled position record','document.getElementById("tape-note").textContent.includes("等时位置记录")');
 }
 await set('#scenario','accelerate');await click('#finish');await click('#reverse');await sleep(160);await click('#play');await check('reverse playback moves backward','motionLab.snapshot().t<1.2 && motionLab.snapshot().t>0');
 await click('#reset');await set('#speed',2);await click('#play');await sleep(180);await click('#play');await check('play speed works','motionLab.snapshot().t>.18');await set('#speed',1);
 await click('#step-forward');await ev('window.afterStep=motionLab.snapshot().t');await click('#step-back');await check('time step is one dot interval','Math.abs(afterStep-motionLab.snapshot().t-.02)<1e-7');
 for(const toggle of ['#vectors','#future','#area','#slope']){await click(toggle);await click(toggle);}
 await click('#formula-toggle');await check('formula recall mode','document.getElementById("formula-content").hidden');await click('#formula-toggle');
 await set('#scenario','hand');await click('#play');await check('instrument starts recording before movement','!motionLab.snapshot().playing && document.getElementById("notice").textContent.includes("启动打点")');await click('#power');await click('#play');await sleep(250);await set('#pull-speed',1.2,'input');await sleep(250);await click('#play');await check('hand records changing speeds','motionLab.snapshot().config.samples.length>10 && motionLab.snapshot().config.samples.some(s=>s.v===1.2)');await click('#save-b');await check('hand snapshot is independent','motionLab.snapshot().saved.b.kind==="hand"');
 await set('#note-evidence','我用同一条纸带改变取点间隔，检查时间单位。','input');await send('Page.reload');await ready();await check('notes and A/B survive reload','document.getElementById("note-evidence").value.includes("取点间隔") && motionLab.snapshot().saved.b.kind==="hand"');
 await click('[data-mode="challenge"]');await set('#challenge-interval',0);await set('#challenge-sign','positive');await set('#challenge-formula',0);await set('#challenge-result',5,'input');await click('#submit-challenge');await check('challenge correct analysis','document.getElementById("challenge-feedback").textContent.includes("都正确")');
 await click('[data-challenge="2"]');await set('#challenge-interval',0);await click('#submit-challenge');await check('braking error points to process','document.getElementById("challenge-feedback").textContent.includes("研究时段")');await set('#challenge-interval',1);await set('#challenge-sign','negative');await set('#challenge-formula',3);await set('#challenge-result',2,'input');await click('#submit-challenge');await check('braking challenge accepted','document.getElementById("challenge-feedback").textContent.includes("都正确")');await click('#challenge-reveal');await shot('challenge');
 await click('[data-challenge="4"]');await set('#challenge-axis',-1);await set('#challenge-interval',0);await set('#challenge-sign','positive');await set('#challenge-formula',0);await set('#challenge-result',2,'input');await click('#submit-challenge');await check('challenge accepts flipped convention','document.getElementById("challenge-feedback").textContent.includes("都正确")');
 for(const [index,interval,formula,result] of [[1,1,2,2.5],[3,0,1,1]]){await click(`[data-challenge="${index}"]`);await set('#challenge-axis',1);await set('#challenge-interval',interval);await set('#challenge-sign','positive');await set('#challenge-formula',formula);await set('#challenge-result',result,'input');await click('#submit-challenge');await check(`challenge ${index+1} correct`,'document.getElementById("challenge-feedback").textContent.includes("都正确")');await click('#challenge-reveal');if(index===1)await check('third-second area uses correct time interval','document.getElementById("challenge-solution").textContent.includes("2—3 s")');}
 await click('[data-mode="explore"]');await set('#scenario','accelerate');await click('#finish');await click('#all-graphs');await ev('document.getElementById("analysis").scrollIntoView()');await shot('desktop-analysis');
 await ev('document.getElementById("equations").scrollIntoView()');await shot('desktop-equations');
 // Use a real pointer on a graph, not just programmatic value changes.
 await ev('document.getElementById("analysis").scrollIntoView()');const pt=await ev('(()=>{const r=document.getElementById("graph-v").getBoundingClientRect();return{x:r.left+r.width*.5,y:r.top+r.height*.5};})()');
 await send('Input.dispatchMouseEvent',{type:'mousePressed',x:pt.x,y:pt.y,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:pt.x,y:pt.y,button:'left',clickCount:1});await check('graph pointer selects time','motionLab.snapshot().t>0 && motionLab.snapshot().t<1.2');
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await ev('scrollTo(0,0)');await shot('mobile-intro');await check('phone has no document overflow','document.documentElement.scrollWidth<=innerWidth');await ev('document.getElementById("analysis").scrollIntoView()');await shot('mobile-analysis');
 await send('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:1,mobile:true});await ev('scrollTo(0,0)');await check('landscape has no document overflow','document.documentElement.scrollWidth<=innerWidth');await shot('mobile-landscape');
 await send('Network.setCacheDisabled',{cacheDisabled:true});await send('Network.emulateNetworkConditions',{offline:false,latency:180,downloadThroughput:60000,uploadThroughput:30000});await send('Page.navigate',{url:`${url}?cold=1`});await ready();await check('cold throttled direct-link ready','motionLab.ready');await send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
 await send('Page.navigate',{url:pathToFileURL(resolve('experiments/motion-lab/index.html')).href});await ready();await click('#finish');await check('file URL works without module server','document.getElementById("metric-t").textContent==="1.20 s"');
 assert.equal(errors.length,0,JSON.stringify(errors));
 for(const path of ['experiments/motion-lab/index.html','index.html']){
   const source=readFileSync(path,'utf8');for(const m of source.matchAll(/(?:src|href)="([^"#?]+)(?:[?#][^"]*)?"/g)){
     if(/^(https?:|data:)/.test(m[1]))continue;const link=resolve(path,'..',m[1]);assert.ok(existsSync(link),`local link ${path} -> ${m[1]}`);
   }
 }
 writeFileSync(`${out}/verification.json`,JSON.stringify({checks,errors,checkedAt:new Date().toISOString()},null,2));console.log(`All ${checks.length} browser checks and local links passed.`);
}finally{ws?.close();browser.kill();}
