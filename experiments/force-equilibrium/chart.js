import { methodChart } from './method-scenes.js';
import { solve, colors, length, format } from './model.js';
import { inputFor, criticalAngle } from './lessons.js';
import { rodPoints } from './apparatus.js';
import { W, H, point as P, add, line, poly, disc, textAt, arrow, placeLabels } from './drawing.js';

const origin = P(0,0);
const plus = (a,b)=>add(a,b.x,b.y);
export function construction(s) {
  const strokes=[];
  const stroke=(a,b,f,style='force')=>strokes.push({a,b,f,style});
  let vertex;
  if(s.graph==='free'){
    for(const f of s.forces)stroke(origin,f,f);
    vertex=s.id==='sofa'?s.forces[2]:s.forces[0];
  } else if(s.graph==='pair'){
    s.parts.forEach(f=>stroke(origin,f,f));
  } else if(s.graph==='split' || s.graph==='sum'){
    const [a,b]=s.parts,total=plus(a,b);
    stroke(a,total,b,'guide');stroke(b,total,a,'guide');
    stroke(origin,a,a);stroke(origin,b,b);
    const original=s.id==='knot'?s.forces[0]:s.forces[s.id==='wallBall'?2:0];
    const f=s.graph==='split'?original:{name:'合力',symbol:'F合',color:colors.sum};
    stroke(origin,total,f,'result');
    vertex=s.graph==='sum'&&s.id!=='bucket'?total:a;
  } else {
    let tail=origin;
    for(const f of s.forces) {
      const tip=plus(tail,f);stroke(tail,tip,f);tail=tip;
    }
    vertex=strokes[0].b;
  }
  if(s.graph==='chain'){
    stroke(origin,s.total,s.total,'result');
    vertex=s.total;
  }
  return {strokes,vertex};
}

export function prepare(topic,mode) {
  const [lo,hi]=inputFor(topic,mode);
  const points=[origin], path=[], motion=[];
  for(let k=0;k<=150;k++){
    const v=lo+(hi-lo)*k/150;
    const s=solve(topic.id,v,mode), figure=construction(s);
    figure.strokes.forEach(l=>points.push(l.a,l.b));
    if(figure.vertex)path.push(figure.vertex);
    motion.push(s);
  }
  if(topic.id==='split'&&!mode)points.push(P(0,0),P(-8,10),P(8,10));
  const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
  const xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys);
  const scale=Math.min((W-99)/Math.max(1,xmax-xmin),(H-98)/Math.max(1,ymax-ymin));
  const project=p=>P(W/2+(p.x-(xmin+xmax)/2)*scale,H/2-(p.y-(ymin+ymax)/2)*scale-2);
  const preferred=27/scale;
  const base=10**Math.floor(Math.log10(preferred));
  const unit=[base,2*base,5*base,10*base].reduce((a,b)=>Math.abs(Math.log(a/preferred))<Math.abs(Math.log(b/preferred))?a:b);
  return {project,scale,unit,path,motion};
}
function grid(ctx,cache){
  const o=cache.project(origin),pitch=cache.unit*cache.scale;
  for(let x=o.x%pitch;x<W;x+=pitch)line(ctx,P(x,0),P(x,H),'rgba(72,113,143,.17)',.8);
  for(let y=o.y%pitch;y<H;y+=pitch)line(ctx,P(0,y),P(W,y),'rgba(72,113,143,.17)',.8);
  line(ctx,P(13,o.y),P(W-13,o.y),'#7893a4',.9,[3,5]);
  line(ctx,P(o.x,10),P(o.x,H-20),'#7893a4',.9,[3,5]);
  textAt(ctx,'每格 '+format(cache.unit)+' N',16,H-12,'#425e72',11);
}
function drawFunction(ctx,s,cache,pinned){
  const lo=-25,hi=75,x0=49,x1=408,y0=246,y1=26;
  const maxY=7, minY=2.5;
  const coord=(v,F)=>P(x0+(x1-x0)*(v-lo)/(hi-lo),y0-(F-minY)*(y0-y1)/(maxY-minY));
  for(let f=3;f<=7;f++){
    const y=coord(0,f).y;line(ctx,P(x0,y),P(x1,y),'#b6cad9',1);
    textAt(ctx,String(f),x0-11,y,'#425e72',11,'right');
  }
  for(const v of [-25,0,25,50,75]){
    const x=coord(v,3).x;line(ctx,P(x,y1),P(x,y0),'#c8d9e6',.8);textAt(ctx,v+'°',x,y0+14,'#425e72',11,'center');
  }
  textAt(ctx,'手力 / N',x0,y1-12,'#324e63',11);
  textAt(ctx,'手力仰角 φ',x1,H-9,'#324e63',11,'right');
  let prev=null;
  for(const st of cache.motion){const p=coord(st.v,length(st.forces[1]));if(prev)line(ctx,prev,p,colors.other,2.2);prev=p;}
  const minimum=coord(criticalAngle,3);line(ctx,minimum,P(minimum.x,y0),'#37836d',1,[3,3]);
  textAt(ctx,'3 N',minimum.x,minimum.y+15,colors.support,12,'center');
  if(pinned)disc(ctx,coord(pinned.v,length(pinned.forces[1])),5,null,'#617685');
  disc(ctx,coord(s.v,length(s.forces[1])),5.2,'#d7c3ff','#533e72',1.8);
}
export function drawChart(ctx,s,cache,trace,pinned){
  if(s.graph==='function'){drawFunction(ctx,s,cache,pinned);return;}
  if(s.graph==='lines'){
    const pts=rodPoints(s.mode);
    line(ctx,s.mode===3?P(217,104):P(140,pts[0].y),s.mode===3?P(217,196):P(312,pts[0].y),'#728391',7);
    s.forces.forEach((f,i)=>{
      const p=pts[i],u=P(f.x/length(f),-f.y/length(f));
      const extent=1.55*s.v;
      line(ctx,add(p,-extent*u.x,-extent*u.y),add(p,(33+extent)*u.x,(33+extent)*u.y),f.color,1,[4,4]);
      const tip=add(p,3.6*f.x,-3.6*f.y);arrow(ctx,p,tip,f.color);
      textAt(ctx,f.symbol,tip.x+(i===0?-13:12),tip.y,f.color,13,'center',true);
    });
    if((s.mode===0&&s.v>=42)||s.mode===3){
      const cross=s.mode===0?P(217,183):P(217,116);disc(ctx,cross,4,'#996715');
      textAt(ctx,'交点',cross.x+13,cross.y+10,'#74551d',12);
    }
    return;
  }
  grid(ctx,cache);
  const {project}=cache;
  const {strokes,vertex}=construction(s);
  if(s.graph==='balance'&&strokes.length===3)poly(ctx,strokes.map(l=>project(l.a)),'rgba(87,172,161,.08)');
  if(s.graph==='split'||s.graph==='sum'){
    const [a,b]=s.parts;poly(ctx,[origin,a,plus(a,b),b].map(project),'rgba(95,160,186,.07)');
  }
  if(pinned){
    for(const l of construction(pinned).strokes)if(l.style!=='guide')
      arrow(ctx,project(l.a),project(l.b),'rgba(66,94,115,.60)',1,[4,4]);
  }
  if(trace&&cache.path.length&&!(s.id==='split'&&s.mode===0)){
    if(s.id==='vBoards'&&(!s.mode||s.v>=30)){
      // The chord joins (0,0) and (0,G). Use an interior vertex, also at both force degeneracies.
      const f=solve(s.id,s.mode?60:30,s.mode).forces[0],g=30;
      const cx=(f.x*f.x+f.y*f.y-g*f.y)/(2*f.x);
      ctx.save();ctx.setLineDash([3,5]);
      disc(ctx,project(P(cx,g/2)),cache.scale*Math.hypot(cx,g/2),null,'#5a7d6b',1);
      ctx.restore();
    }
    ctx.save();ctx.setLineDash([3,4]);ctx.strokeStyle='#98701e';ctx.lineWidth=1.7;ctx.beginPath();
    cache.path.forEach((v,i)=>{const p=project(v);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);});ctx.stroke();ctx.restore();
  }
  const labels=[];
  const ordered=[...strokes];
  const measured=ordered.filter(l=>l.style!=='guide').map(l=>P(l.b.x-l.a.x,l.b.y-l.a.y));
  const longest=measured.reduce((u,v)=>length(u)>=length(v)?u:v,origin);
  const collinear=length(longest)>0&&measured.every(v=>Math.abs(longest.x*v.y-longest.y*v.x)<1e-7);
  if(collinear)ordered.sort((l,r)=>Math.hypot(r.b.x-r.a.x,r.b.y-r.a.y)-Math.hypot(l.b.x-l.a.x,l.b.y-l.a.y));
  let first=true;
  for (const l of ordered){
    const a=project(l.a),b=project(l.b);
    if(l.style==='guide'){line(ctx,a,b,'#587286',1.1,[4,5]);continue;}
    arrow(ctx,a,b,l.f.color,collinear&&first?4.6:l.style==='result'?2.6:2.2);
    first=false;
    if(Math.hypot(a.x-b.x,a.y-b.y)>3){
      const half=P((a.x+b.x)/2,(a.y+b.y)/2);
      const norm=Math.hypot(b.x-a.x,b.y-a.y);
      const left=(b.y-a.y)/norm,up=-(b.x-a.x)/norm;
      labels.push({str:l.f.symbol,color:l.f.color,pos:half,dx:left*16+(left<0?-3:3),dy:up*14});
    }
  }
  if(s.graph==='pair'){
    const a=project(strokes[0].b),b=project(strokes[1].b);
    textAt(ctx,'作用在猴子上',a.x+25,a.y,colors.pull,12);
    textAt(ctx,'作用在树枝上',b.x+25,b.y,colors.other,12);
  } else {
    disc(ctx,project(origin),3,'#f4fbff','#34556b');
    if(trace&&vertex)disc(ctx,project(vertex),4,'#ffe1a6','#805c21');
  }
  if(s.id==='minPull'&&Math.abs(s.v-criticalAngle)<.12){
    const q=project(strokes[0].b),o=project(origin),p=project(strokes[1].b);
    const unit=(from,to)=>{const l=Math.hypot(to.x-from.x,to.y-from.y);return P(9*(to.x-from.x)/l,9*(to.y-from.y)/l);};
    const along=unit(q,o), across=unit(q,p);
    line(ctx,plus(q,along),plus(plus(q,along),across),colors.sum,1.3);
    line(ctx,plus(plus(q,along),across),plus(q,across),colors.sum,1.3);
  }
  methodChart(ctx,s,cache);
  placeLabels(ctx,labels);
}
