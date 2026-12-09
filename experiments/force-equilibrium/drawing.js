import { colors, length } from './vector-math.js';

export const W = 440, H = 284;
export const point = (x, y) => ({ x, y });
export const add = (p, x, y) => point(p.x + x, p.y + y);
const ink = '#29485b';
export function begin(canvas) {
  const box = canvas.getBoundingClientRect();
  if (!box.width || !box.height) return null;
  const ratio = Math.min(window.devicePixelRatio || 1, 2.5);
  const w = Math.round(box.width * ratio), h = Math.round(box.height * ratio);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(w / W, 0, 0, h / H, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  return ctx;
}
export function line(ctx, a, b, color, width = 1.5, dash = []) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash);
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.restore();
}
export function poly(ctx, pts, fill, stroke, width = 1.2) {
  ctx.save(); ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
  ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); } ctx.restore();
}
export function disc(ctx, p, r, fill, stroke, width = 1.2) {
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 2 * Math.PI);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}
export function rect(ctx,x,y,w,h,r,fill,stroke) {
  ctx.beginPath(); ctx.roundRect(x,y,w,h,r);
  if (fill) {ctx.fillStyle=fill;ctx.fill();}
  if (stroke) {ctx.lineWidth=1.15;ctx.strokeStyle=stroke;ctx.stroke();}
}
export function gradient(ctx, a, b, stops) {
  const g = ctx.createLinearGradient(a.x,a.y,b.x,b.y);
  stops.forEach(([offset,c])=>g.addColorStop(offset,c)); return g;
}
export function textAt(ctx, str, x, y, color = ink, size = 12, align = 'left', halo = false) {
  ctx.save(); ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.font = '500 ' + size + 'px "Segoe UI","Microsoft YaHei",sans-serif';
  if (halo) { ctx.strokeStyle = '#f4faff'; ctx.lineWidth = 3.6; ctx.strokeText(str,x,y); }
  ctx.fillStyle = color; ctx.fillText(str,x,y); ctx.restore();
}
export function arrow(ctx, start, end, color, width = 2.3, dash = []) {
  const dx=end.x-start.x, dy=end.y-start.y, l=Math.hypot(dx,dy);
  if (l<0.35) return;
  const u=dx/l, v=dy/l, head=Math.min(9, l*0.42), half=head*.41;
  const neck=point(end.x-head*u,end.y-head*v);
  if(!dash.length&&width>=2)line(ctx,start,neck,'rgba(255,255,255,.83)',width+1.5);
  line(ctx,start,add(neck,u*1.8,v*1.8),color,width,dash);
  poly(ctx,[end,add(neck,-v*half,u*half),add(neck,v*half,-u*half)],color);
}
export function vector(ctx, origin, f, scale, labels, dx = 0, dy = 0, width = 2.3) {
  const end=add(origin, f.x*scale, -f.y*scale);
  arrow(ctx,origin,end,f.color,width);
  if(labels && length(f) > .025) labels.push({pos:end, str:f.symbol, color:f.color,
    dx:dx || (f.x < -0.05 ? -12 : 12), dy:dy || (f.y > 0.05 ? -8 : 8)});
  return end;
}
export function drawCenteredForces(ctx,center,forces,scale,labels) {
  // Keep shorter arrows visible when two forces on the same body point the same way.
  const ordered=[...forces].sort((a,b)=>length(b)-length(a));
  ordered.forEach((f,i)=>{
    const twin=ordered.findIndex((other,j)=>j!==i&&Math.hypot(f.x-other.x,f.y-other.y)<1e-7);
    const first=twin>i;
    vector(ctx,center,f,scale,labels,twin<0?0:first?-17:17,0,first?6:2.3);
  });
  disc(ctx,center,2.2,'#29485b','#fff',1);
}
export function placeLabels(ctx, labels) {
  const taken=[];
  for(const l of labels) {
    const width=Math.max(19,l.str.length*10+6);
    const offsets=[[l.dx,l.dy],[l.dx,-l.dy],[0,-15],[0,16],[l.dx*2,l.dy],[l.dx,-26],[-l.dx,l.dy]];
    for (const [dx,dy] of offsets) {
      const x=Math.max(width/2+3,Math.min(W-width/2-3,l.pos.x+dx));
      const y=Math.max(13,Math.min(H-13,l.pos.y+dy));
      if(taken.some(b=>Math.abs(x-b.x)<(width+b.w)/2 && Math.abs(y-b.y)<15))continue;
      textAt(ctx,l.str,x,y,l.color,14,'center',true);
      taken.push({x,y,w:width});break;
    }
  }
}
export function handle(ctx, p) {
  disc(ctx,p,9,'rgba(249,253,255,.9)','#0a689e',1.7);
  disc(ctx,p,4.1,'#0a78ae');
}
export function anchor(ctx,p,ceiling=true) {
  if(ceiling) {
    line(ctx,add(p,-33,-6),add(p,33,-6),'#5a7486',2.4);
    for(let i=-28;i<33;i+=8)line(ctx,add(p,i,-7),add(p,i+4,-12),'#718998',1);
  }
  disc(ctx,p,4.4,'#c7d6de','#456173');
}
export function cord(ctx,a,b) {
  line(ctx,a,b,'#435e70',4.2);line(ctx,a,b,'#d7e3e6',1.65);
}
export function floor(ctx, x1, x2, y) {
  const g=gradient(ctx,point(0,y),point(0,y+20),[[0,'#afc7d7'],[1,'rgba(166,194,212,0)']]);
  ctx.fillStyle=g;ctx.fillRect(x1,y,x2-x1,16);
  line(ctx,point(x1,y),point(x2,y),'#617e91',1.6);
  for(let x=x1+5;x<x2-7;x+=13)line(ctx,point(x,y+2),point(x-4,y+8),'#7995a5',1);
}
export function ball(ctx, p, r, color = '#79bccc') {
  const g=ctx.createRadialGradient(p.x-r*.34,p.y-r*.44,0,p.x,p.y,r*1.15);
  g.addColorStop(0,'#e9f3ec');g.addColorStop(.26,color);g.addColorStop(.78,'#3a6578');g.addColorStop(1,'#182b3b');
  disc(ctx,p,r,g,'#516e82');
}
export function linkRing(ctx,p,r=4.6) {
  disc(ctx,p,r,'#f0f7f9','#546e7a',2);
}
export function ropeWeight(ctx,p) {
  const g=gradient(ctx,add(p,-15,0),add(p,16,0),[[0,'#455969'],[.3,'#91a4ac'],[.68,'#566d7a'],[1,'#354856']]);
  rect(ctx,p.x-13,p.y-2,26,24,4,g,'#b2c0c4');
  rect(ctx,p.x-5,p.y-8,10,7,2,'#667e88','#a3b4ba');
}
export function softGrid(ctx) {
  ctx.fillStyle='rgba(69,112,142,.24)';
  for(let x=10;x<W;x+=19)for(let y=11;y<H;y+=19)ctx.fillRect(x,y,1,1);
}
export function dashGuide(ctx,a,b){line(ctx,a,b,'#667d8d',1,[4,5]);}
export function sceneDimension(ctx,p,r,angle,start=0) {
  ctx.save(); ctx.strokeStyle='#977b3f';ctx.lineWidth=1;
  ctx.beginPath();ctx.arc(p.x,p.y,r,-angle*Math.PI/180,-start*Math.PI/180,angle<start);ctx.stroke();ctx.restore();
}
export const palette=colors;
