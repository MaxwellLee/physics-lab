import { slopeDefaultLayout } from './space-slope.js';
import { cos, sin, format, length, colors } from './model.js';
import { point as P,add,line,poly,disc,rect,gradient,textAt,drawCenteredForces,placeLabels,handle,anchor,cord,floor,linkRing,ropeWeight,softGrid } from './drawing.js';

const along=(p,d,a)=>add(p,d*cos(a),-d*sin(a));

export function methodGeometry(s){
  switch(s.id){
    case 'springPair': {
      const span=270*s.springLength, body=P(218,43+span*cos(s.v));
      return {body,h:along(body,span,90-s.v),otherGrip:along(body,span,90+s.v),forceCenter:add(body,0,30)};
    }
    case 'lamiRing': {
      const body=P(214,150);
      return {body,left:along(body,107,180-s.v),h:along(body,107,60-s.v)};
    }
    case 'rampPush': {
      const base=P(63,228),tip=along(base,253,30);
      const body=along(along(base,126,30),16,120);
      const pad=along(body,-34,30);
      // The wedge weighs twice as much as the crate; its centroid is at the triangle's mean vertex.
      const wedgeCentre=P((base.x+2*tip.x)/3,(2*base.y+tip.y)/3);
      const forceCenter=s.mode?P((body.x+2*wedgeCentre.x)/3,(body.y+2*wedgeCentre.y)/3):body;
      return {base,tip,body,pad,h:add(pad,-68+2*s.v,0),forceCenter};
    }
    case 'spaceSlope': return slopeDefaultLayout(s);
    default:return null;
  }
}

function coil(ctx,a,b){
  const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),ux=dx/len,uy=dy/len;
  const pt=(t,r)=>P(a.x+t*dx-uy*r,a.y+t*dy+ux*r);
  const points=[a,pt(.10,0)];
  for(let k=0;k<=84;k++){
    const angle=k*2*Math.PI/12;
    points.push(pt(.13+.74*k/84+.018*Math.sin(angle),4.5*Math.sin(angle)));
  }
  points.push(pt(.91,0),b);
  ctx.save();ctx.beginPath();ctx.moveTo(a.x,a.y);
  points.slice(1).forEach(p=>ctx.lineTo(p.x,p.y));
  ctx.strokeStyle='#536f80';ctx.lineWidth=2.7;ctx.stroke();
  ctx.strokeStyle='#b6cbd7';ctx.lineWidth=.85;ctx.stroke();ctx.restore();
}

function drawSprings(ctx,s,g,visible){
  const {body,h,otherGrip}=g;
  rect(ctx,46,33,344,9,4,gradient(ctx,P(46,33),P(46,42),[[0,'#ecf5f9'],[1,'#94acbb']]),'#627f90');
  for(let x=59;x<390;x+=12)line(ctx,P(x,33),P(x,36),'#839dab',1);
  for(const p of [otherGrip,h]){
    rect(ctx,p.x-6,30,12,13,2,'#93b8c8','#526f81');coil(ctx,p,body);
  }
  cord(ctx,body,add(body,0,20));ropeWeight(ctx,add(body,0,19));linkRing(ctx,body);
  if(visible){
    const labels=[];
    drawCenteredForces(ctx,g.forceCenter,s.forces,3,labels);placeLabels(ctx,labels);
  }
  handle(ctx,otherGrip);handle(ctx,h);
}

function drawRing(ctx,s,g,visible){
  const {body,left,h}=g;
  rect(ctx,body.x-10,17,20,27,4,'#a0b4bf','#557284');
  disc(ctx,body,107,null,'#809aa8',4.6);disc(ctx,body,107,null,'#dbebf2',2);
  ctx.save();ctx.strokeStyle='#648c9e';ctx.lineWidth=5;ctx.beginPath();
  ctx.arc(body.x,body.y,107,-(180-s.v)*Math.PI/180,-(60-s.v)*Math.PI/180);ctx.stroke();ctx.restore();
  // Sockets on a circular rail enforce the fixed 120-degree angle between cords.
  for(let deg=0;deg<360;deg+=15){
    line(ctx,along(body,105,deg),along(body,deg%45===0?97:102,deg),'#8ba5b4',1);
  }
  cord(ctx,left,body);cord(ctx,h,body);cord(ctx,body,add(body,0,44));
  ropeWeight(ctx,add(body,0,49));anchor(ctx,left,false);linkRing(ctx,body);
  textAt(ctx,'左',left.x+(left.x<body.x?-13:12),left.y-9,colors.pull,12,'center',true);
  textAt(ctx,'右',h.x+15,h.y-6,colors.other,12,'center',true);
  if(visible){
    const labels=[];
    drawCenteredForces(ctx,body,s.forces,5,labels);placeLabels(ctx,labels);
    ctx.save();ctx.strokeStyle='#6f8291';ctx.lineWidth=1;ctx.beginPath();
    ctx.arc(body.x,body.y,21,-(180-s.v)*Math.PI/180,-(60-s.v)*Math.PI/180);ctx.stroke();ctx.restore();
    const mid=along(body,32,120-s.v);textAt(ctx,'120°',mid.x,mid.y,'#41596b',10,'center',true);
  }
  handle(ctx,h);
}

function drawPush(ctx,s,g,visible){
  const {body,base,tip,pad,h}=g,foot=P(tip.x,base.y);
  floor(ctx,42,348,base.y+2);
  poly(ctx,[base,tip,foot],gradient(ctx,tip,foot,[[0,'#cbdde3'],[1,'#92b2c3']]),'#728f9f',1.5);
  line(ctx,base,tip,'#536e80',3);
  for(let i=13;i<245;i+=14){const p=along(base,i,30);line(ctx,add(p,1,2),add(p,4,5),'#7693a0',1);}
  ctx.save();ctx.translate(body.x,body.y);ctx.rotate(-Math.PI/6);
  rect(ctx,-34,-16,68,32,3,gradient(ctx,P(0,-16),P(0,16),[[0,'#ecc28f'],[1,'#b58558']]),'#8e684d');
  for(const x of [-23,22])rect(ctx,x,-15,3,30,1,'#917560');
  line(ctx,P(-31,-10),P(31,-10),'#f4d0a4',1);ctx.restore();
  line(ctx,h,pad,'#7d96a6',5);line(ctx,add(h,0,-1),add(pad,0,-1),'#d1e3ea',1.6);
  disc(ctx,pad,3,'#527080');
  if(visible){
    const labels=[];
    const scale=s.mode?1.22:2.25;
    drawCenteredForces(ctx,g.forceCenter,s.forces,scale,labels);placeLabels(ctx,labels);
  }
  handle(ctx,h);
}

export function drawMethodScene(ctx,s,g,visible){
  const draw={springPair:drawSprings,lamiRing:drawRing,rampPush:drawPush}[s.id];
  if(!draw)return false;
  softGrid(ctx);draw(ctx,s,g,visible);return true;
}

export function methodWorked(s){
  const f=(i)=>format(length(s.forces[i]),2);
  switch(s.id){
    case 'springPair':return '2T cos θ = 20 N，每根弹簧 T = '+f(0)+' N。由 T = kΔL，伸长 '+format(100*s.extension,2)+' cm。';
    case 'lamiRing':return s.v===90?'右绳力降为 0，力三角形收拢为一条线。左绳力 = 下绳力 = 10 N。':
      '拉密定理　T左 / sin '+format(150-s.v)+'° = T右 / sin '+format(90+s.v)+'° = 10 N / sin 120°。当前 T左 = '+f(0)+' N，T右 = '+f(1)+' N。';
    case 'rampPush':return s.mode?'整体的竖直外力互抵，N地 = 20 N + 40 N = 60 N。水平方向 f地 = F = '+format(s.v,2)+' N（大小）。':
      '沿坡正方向向上。f = 10 N − F cos 30° = '+format(s.slopeF,2)+' N。N = 20 N × cos 30° + F sin 30° = '+f(0)+' N。';
    case 'spaceSlope':return s.mode?'沿坡面法线：N = G cos 30° = 5√3 N。连同 f = 5√2 N，可得动摩擦因数 μ = √(2/3)。':
      '沿坡面：G∥ = 10 N × sin 30° = 5 N。对角线与坡底边成 45°，所以 F = G∥ = 5 N，f = √(F² + G∥²) = 5√2 N。';
    default:return '';
  }
}

export function methodChart(ctx,s,cache){
  if(s.id!=='lamiRing')return;
  if(s.v===90){textAt(ctx,'右绳力为零，上下两力平衡',16,16,'#41596b',11);return;}
  const pts=[{x:0,y:0},s.forces[0],{x:0,y:10}].map(cache.project);
  const opposite=[s.forces[1],s.forces[2],s.forces[0]];
  const angles=[90-s.v,60,30+s.v];
  for(let i=0;i<3;i++){
    const p=pts[i],u=pts[(i+1)%3],v=pts[(i+2)%3];
    const a=Math.atan2(u.y-p.y,u.x-p.x),b=Math.atan2(v.y-p.y,v.x-p.x);
    const delta=Math.atan2(Math.sin(b-a),Math.cos(b-a));
    const radius=Math.min(15,Math.hypot(u.x-p.x,u.y-p.y)/4,Math.hypot(v.x-p.x,v.y-p.y)/4);
    if(radius<5)continue;
    ctx.save();ctx.strokeStyle=opposite[i].color;ctx.lineWidth=1.4;ctx.beginPath();
    ctx.arc(p.x,p.y,radius,a,a+delta,delta<0);ctx.stroke();ctx.restore();
    if(angles[i]>26&&radius>=12){
      const mid=a+delta/2;
      textAt(ctx,format(angles[i],0)+'°',p.x+Math.cos(mid)*33,p.y+Math.sin(mid)*33,opposite[i].color,10,'center',true);
    }
  }
}
