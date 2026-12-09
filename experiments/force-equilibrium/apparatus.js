import { colors, cos, sin, tan, rad, format } from './model.js';
import { criticalAngle } from './lessons.js';
import { point as P, add, line, poly, disc, rect, gradient, textAt, arrow, vector, placeLabels,
  handle, anchor, cord, floor, ball, linkRing, ropeWeight, softGrid, dashGuide, sceneDimension } from './drawing.js';

const polar = (p, len, angle) => add(p,len*cos(angle),-len*sin(angle));
const toward = (from, to, distance) => {
  const dx=to.x-from.x, dy=to.y-from.y, len=Math.hypot(dx,dy);
  return add(from,distance*dx/len,distance*dy/len);
};
const proj = (p,x,y,z) => add(p,0.87*x-.50*y,0.24*x+.41*y-.88*z);
const rampTypes = ['rampBody','tiltLimit','gravitySplit','tow','uniform'];

export function rodPoints(mode){
  if(mode===1)return [P(165,148),P(209,148),P(231,148)];
  if(mode===2)return [P(156,150),P(278,150),P(217,150)];
  if(mode===3)return [P(217,116),P(217,116),P(217,154)];
  return [P(177,133),P(257,133),P(217,133)];
}

export function apparatus(s) {
  const v=s.v, id=s.id;
  let body, base, tip, a, b, h, wall, radius;
  if(rampTypes.includes(id)){
    const angle=id==='uniform'?30:id==='tow'?15:v;
    base=P(62,235);tip=polar(base,227,angle);
    body=add(polar(base,id==='uniform'?42+35*v:116,angle),-15*sin(angle),-15*cos(angle));
    const eye=polar(body,30.5,angle);
    if(id==='tow')h=polar(eye,95,v);
    else if(id==='uniform')h=polar(eye,55,angle);
    else h=tip;
    return {body,base,tip,h,angle,eye,ropeStart:id==='tow'||id==='uniform'?eye:null};
  }
  switch(id){
    case 'concurrent':return {body:rodPoints(s.mode)[2]};
    case 'monkey': return {body:P(215,163),grasp:P(215,81)};
    case 'sofa': return {body:P(219,168),h:P(59+v*1.65,164)};
    case 'stack': return {body:P(200,s.mode===0?145:s.mode===1?182.5:170),h:P(277+v*5.6,182.5),ropeStart:P(252.5,182.5)};
    case 'rubber':
      body=P(213,180-v*5.5);
      return {body,h:polar(body,80,s.mode?90:60),otherGrip:s.mode?null:polar(body,80,120),base:P(213,239)};
    case 'resultant': body=P(139,168);return {body,h:polar(body,40,v)};
    case 'bucket':
      body=P(220,159);a=polar(body,112,90+v/2);
      return {body,a,otherGrip:a,h:polar(body,112,90-v/2)};
    case 'split': body=P(235,217);return {body,h:s.mode?polar(body,132,90-v):add(body,s.left.x*13,-s.left.y*13)};
    case 'knownPart': body=P(135,71);return {body,h:add(body,v*.69,0)};
    case 'knot':
    case 'breakKnot':
      a=P(114,41);body=add(a,145*sin(s.theta),145*cos(s.theta));return {a,body,h:add(body,110,0),ropeStart:body};
    case 'wallBall':
      base=P(136,232);radius=25;body=add(base,radius,-radius*(1+sin(v))/cos(v));return {base,body,radius,h:polar(base,186,v)};
    case 'wallNet': {
      a=P(254,56);radius=29;body=add(a,-radius,radius/tan(v));
      const tie=toward(body,a,radius), guide=add(a,43,0);
      const remaining=170-Math.hypot(tie.x-a.x,tie.y-a.y);
      return {a,body,radius,tie,guide,h:add(guide,0,remaining),ropeStart:guide,wall:a.x};
    }
    case 'connected': {
      a=P(104,38);b=add(a,100*sin(v),100*cos(v));
      const mid=Math.hypot(10,s.horizontal);
      body=add(b,104*s.horizontal/mid,104*10/mid);return {a,b,body,h:add(body,74,0),ropeStart:body};
    }
    case 'bracket':
      wall=272;body=P(187,62);return {wall,body,h:P(wall,body.y+(wall-body.x)*tan(v))};
    case 'spaceLamp': {
      body=P(219,62+.88*145*cos(v));
      const anchors=[0,120,240].map(az=>proj(body,145*sin(v)*cos(az),145*sin(v)*sin(az),145*cos(v)));
      return {body,anchors,h:anchors[0]};
    }
    case 'movingRamp': {
      a=P(133,37);body=add(a,151*sin(s.theta),151*cos(s.theta));
      const contact=add(body,-14*sin(criticalAngle),14*cos(criticalAngle));
      base=P(contact.x+(237-contact.y)/.75,237);
      return {a,body,base,h:add(base,-79,-15),tip:add(base,-175,-131.25)};
    }
    case 'pulleyRod': {
      base=P(254,229);a=add(base,0,-166);body=polar(base,132.8,v);
      const free=305-Math.hypot(body.x-a.x,body.y-a.y);
      const hand=add(a,-Math.sqrt(free*free-10000),100);
      return {base,a,body,hand,h:hand,ropeStart:a};
    }
    case 'vBoards': {
      base=P(218,220);radius=28;
      const middle=(s.leftAngle+s.rightAngle)/2;
      body=polar(base,radius/sin((s.leftAngle-s.rightAngle)/2),middle);
      return {base,body,radius,a:polar(base,148,s.leftAngle),h:polar(base,148,s.rightAngle)};
    }
    case 'minPull':
      body=P(209,164);a=add(body,-82.8,-110.4);return {body,a,h:polar(body,110,v),ropeStart:body};
    default:throw new Error('没有该装置 '+id);
  }
}

export function gripAt(id,layout,p,radius=20) {
  if(!layout.h)return null;
  const distanceTo=pt=>Math.hypot(p.x-pt.x,p.y-pt.y);
  if(layout.otherGrip&&distanceTo(layout.otherGrip)<distanceTo(layout.h)&&distanceTo(layout.otherGrip)<=radius)return 'otherGrip';
  if(distanceTo(layout.h)<=radius)return 'h';
  if(layout.ropeStart){
    const a=layout.ropeStart, dx=layout.h.x-a.x, dy=layout.h.y-a.y, len=Math.hypot(dx,dy);
    const along=((p.x-a.x)*dx+(p.y-a.y)*dy)/len;
    const across=Math.abs((p.x-a.x)*dy-(p.y-a.y)*dx)/len;
    if(along>20&&along<=len&&across<=radius/2)return 'h';
  }
  if(id==='movingRamp'){
    const {base,tip}=layout;
    if(p.x>=tip.x&&p.x<=base.x&&p.y>=tip.y+(p.x-tip.x)*.75&&p.y<=base.y+5)return 'h';
  }
  return null;
}
// Positions in the apparatus drawing. The separate vector diagram can translate arrows.
export function forceOrigins(s,g) {
  const {id,mode,v}=s, {body,angle,radius}=g;
  switch(id){
    case 'concurrent': return rodPoints(mode);
    case 'monkey': return [g.grasp,body];
    case 'sofa': {
      // The floor's resultant shifts toward the front feet when the horizontal push grows.
      const contact=P(body.x + v*(204-164)/100,204);
      return [contact,body,P(126,164),contact];
    }
    case 'stack': {
      const floorContact=P(200+v*(203-182.5)/30,203), interfacePoint=P(200,162), eye=g.ropeStart;
      if(mode===0)return [interfacePoint,body];
      return mode===1?[floorContact,interfacePoint,body,eye,floorContact]:[floorContact,body,eye,floorContact];
    }
    case 'rampBody':
    case 'tiltLimit': {
      const contact=add(body,0,15/cos(angle));
      return [contact,contact,body];
    }
    case 'uniform': {
      // Friction acts down the slope. Place the floor resultant through the centre of mass.
      const contact=add(polar(body,4.5,angle),15*sin(angle),15*cos(angle));
      return [g.eye,contact,contact,body];
    }
    case 'bucket': return [body,body,add(body,0,39)];
    case 'wallNet': return [g.tie,P(g.wall,body.y),body];
    case 'wallBall': return [add(body,radius*sin(v),radius*cos(v)),add(body,-radius,0),body];
    case 'connected': return [
      mode?toward(body,g.b,13.5):toward(g.b,g.a,13.5),add(body,13.5,0),
      mode?body:P((g.b.x+body.x)/2,(g.b.y+body.y)/2)
    ];
    case 'movingRamp': return [add(body,-14*sin(criticalAngle),14*cos(criticalAngle)),toward(body,g.a,14),body];
    case 'vBoards': return [polar(body,-radius,s.leftAngle-90),polar(body,-radius,s.rightAngle+90),body];
    case 'minPull': return [toward(body,g.a,14),toward(body,g.h,14),body];
    default: return s.forces.map(()=>body);
  }
}

function wedge(ctx, base, tip, foot) {
  const g=gradient(ctx,tip,foot,[[0,'#c8dce7'],[1,'#a3bfce']]);
  poly(ctx,[base,tip,foot],g,'#7390a1',1.2);
  line(ctx,base,tip,'#547487',3.4);
  const dx=tip.x-base.x,dy=tip.y-base.y,len=Math.hypot(dx,dy);
  for(let i=7;i<len-5;i+=12){
    const x=base.x+dx*i/len,y=base.y+dy*i/len;
    line(ctx,P(x,y+2),P(x+2,y+5),'#688492',.8);
  }
}
function block(ctx,p,angle=0,w=61,h=30,bright=false) {
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(-rad(angle));
  const g=gradient(ctx,P(-w/2,-h/2),P(w/2,h/2),[[0,bright?'#78c9c0':'#d7af80'],[.55,bright?'#41817f':'#aa805b'],[1,bright?'#305967':'#785943']]);
  rect(ctx,-w/2,-h/2,w,h,3,g,bright?'#9be3d8':'#d6b693');
  for(const x of [-w*.34,w*.34])line(ctx,P(x,-h/2+1),P(x,h/2-1),'rgba(35,42,42,.32)',2);
  line(ctx,P(-w/2+5,-h/2+4),P(w/2-6,-h/2+4),'rgba(255,255,255,.26)',1);
  ctx.restore();
}
function metal(ctx,a,b,width=7){
  line(ctx,a,b,'#354955',width+3);line(ctx,a,b,'#8da0a8',width);line(ctx,add(a,0,-1),add(b,0,-1),'#bac3bd',1);
}
function wallAt(ctx,x,y1,y2){
  rect(ctx,x,y1,12,y2-y1,1,'#bfd2dd');
  line(ctx,P(x,y1),P(x,y2),'#547182',2.4);
  for(let y=y1+10;y<y2;y+=12)line(ctx,P(x+1,y),P(x+8,y-5),'#647e8b',1);
}
function monkey(ctx,grasp) {
  ctx.save();
  const branch=gradient(ctx,P(66,45),P(258,98),[[0,'#705348'],[.48,'#bd8f66'],[1,'#7c5b48']]);
  ctx.strokeStyle=branch;ctx.lineWidth=12;ctx.beginPath();ctx.moveTo(57,38);ctx.bezierCurveTo(100,62,166,89,242,78);
  ctx.bezierCurveTo(281,73,291,66,313,57);ctx.stroke();
  ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(108,62);ctx.quadraticCurveTo(125,56,146,32);ctx.moveTo(272,70);ctx.quadraticCurveTo(293,74,322,70);ctx.stroke();
  for(const [x,y,r] of [[137,41,-.9],[148,33,-.5],[299,64,-.6],[319,69,.1],[90,55,.6]]){
    ctx.save();ctx.translate(x,y);ctx.rotate(r);ctx.fillStyle='#567f6d';ctx.beginPath();ctx.ellipse(0,0,9,3.8,0,0,7);ctx.fill();ctx.restore();
  }
  const fur=gradient(ctx,P(178,120),P(251,194),[[0,'#dca777'],[.45,'#bc875d'],[1,'#86583e']]);
  const limb=(a,b,c,d,w,col)=>{ctx.beginPath();ctx.moveTo(...a);ctx.bezierCurveTo(...b,...c,...d);ctx.lineWidth=w;ctx.strokeStyle=col;ctx.stroke();};
  limb([222,184],[253,216],[292,201],[274,175],9,'#a57554');
  limb([274,175],[263,167],[265,185],[273,181],7,'#be8b65');
  limb([201,156],[187,173],[169,172],[163,156],13,fur);
  limb([224,155],[241,136],[230,106],[grasp.x,grasp.y],13,fur);
  limb([206,183],[197,203],[187,200],[177,193],13,fur);
  limb([219,183],[230,200],[236,208],[247,202],13,fur);
  for(const [x,y] of [[163,156],[grasp.x,grasp.y],[177,193],[247,202]])disc(ctx,P(x,y),5,'#e7b68a');
  ctx.fillStyle=fur;ctx.beginPath();ctx.ellipse(214,169,21,29,-.08,0,7);ctx.fill();
  ctx.fillStyle='#d7a67f';ctx.beginPath();ctx.ellipse(213,172,13,20,-.08,0,7);ctx.fill();
  for(const x of [190,234]){disc(ctx,P(x,132),9,fur);disc(ctx,P(x,132),5.4,'#e0aa86');}
  disc(ctx,P(212,132),24,fur);
  ctx.fillStyle='#efc9a2';ctx.beginPath();ctx.ellipse(205,132,10.6,11,-.2,0,7);ctx.ellipse(219,132,10.6,11,.2,0,7);ctx.fill();
  ctx.beginPath();ctx.ellipse(212,141,15,10,0,0,7);ctx.fill();
  for(const x of [205,219]){disc(ctx,P(x,132),2.3,'#2b2929');disc(ctx,P(x-.6,131.3),.65,'#fff1df');}
  disc(ctx,P(212,138),2.2,'#856048');limb([208,143],[211,146],[214,146],[217,143],1.4,'#9a694b');
  ctx.restore();
}
function meter(ctx,origin,angle){
  const p=polar(origin,57,angle),end=polar(origin,80,angle);
  cord(ctx,origin,polar(origin,42,angle));ctx.save();ctx.translate(p.x,p.y);ctx.rotate(-rad(angle));
  rect(ctx,-16,-6.5,32,13,4,'#9eadb4','#ccd9db');
  rect(ctx,-10,-3.8,18,7.6,1,'#2b404a');
  for(let i=-8;i<8;i+=4)line(ctx,P(i,-2.6),P(i,0),'#d3d09e',.8);
  ctx.restore();line(ctx,polar(origin,74,angle),end,'#6a8494',3);
}
function labelPoint(ctx,p,str,dx=9,dy=-12) {textAt(ctx,str,p.x+dx,p.y+dy,'#344f63',12,'left',true);}
function drawParts(ctx,body,parts,scale,labels,original) {
  const end=add(body,parts[0].x*scale,-parts[0].y*scale);
  const sum={x:parts[0].x+parts[1].x,y:parts[0].y+parts[1].y};
  const other=add(body,parts[1].x*scale,-parts[1].y*scale);
  const last=add(body,sum.x*scale,-sum.y*scale);
  dashGuide(ctx,end,last);dashGuide(ctx,other,last);
  for(const f of parts)vector(ctx,body,f,scale,labels);
  vector(ctx,body,{...sum,color:original?.color||colors.sum,symbol:original?.symbol||'F合'},scale,labels);
}
export function drawApparatus(ctx,s,g,visible) {
  softGrid(ctx);
  const {id,v,mode}=s, {body,base,tip,h,a,b}=g, labels=[];
  let scale=1,drawForces=true;
  if(rampTypes.includes(id)){
    floor(ctx,42,327,239);wedge(ctx,base,tip,P(tip.x,base.y));block(ctx,body,g.angle);
    if(id==='tow'||id==='uniform'){cord(ctx,g.eye,h);linkRing(ctx,g.eye,2.6);scale=id==='tow'?.70:.014;}
    else scale=2.6;
    if(id==='tow'||id==='gravitySplit'){
      drawForces=false;
      if(visible)drawParts(ctx,id==='tow'?g.eye:body,s.parts,scale,labels,s.forces[0]);
    }
    if(g.angle>5){sceneDimension(ctx,base,33,g.angle);textAt(ctx,format(g.angle)+'°',base.x+40,base.y-8,'#73561e',11);}
  } else switch(id){
    case 'concurrent': {
      const pts=rodPoints(mode), vertical=mode===3;
      block(ctx,pts[2],vertical?90:0,vertical?92:164,10);
      if(mode===1){
        poly(ctx,[pts[1],add(pts[1],-10,22),add(pts[1],10,22)],'#a7b9b9');
        cord(ctx,pts[0],add(pts[0],0,39));ropeWeight(ctx,add(pts[0],0,48));
      }else pts.slice(0,2).forEach((p,i)=>{
        const f=s.forces[i],end=add(p,76*f.x/Math.abs(f.y),-76);
        cord(ctx,p,end);anchor(ctx,end);
      });
      scale=3.6;break;
    }
    case 'monkey':
      monkey(ctx,g.grasp);scale=1.2;
      if(mode){
        drawForces=false;
        if(visible){vector(ctx,g.grasp,s.parts[0],scale,labels,11,-7);vector(ctx,g.grasp,s.parts[1],scale,labels,-14,4);}
      }
      break;
    case 'sofa': {
      floor(ctx,54,390,204);
      const upholstery=gradient(ctx,P(120,114),P(290,204),[[0,'#92aba6'],[.6,'#597c7b'],[1,'#3f666a']]);
      rect(ctx,145,116,138,53,11,upholstery,'#a4bbb5');
      rect(ctx,143,188,131,16,2,'#ae9276','#836e5e');line(ctx,P(145,200),P(272,200),'#927961',1.2);
      rect(ctx,134,163,157,28,7,'#4a6b6d','#8aa3a0'); rect(ctx,145,151,137,23,6,upholstery);
      rect(ctx,126,144,21,38,7,upholstery,'#a3b9b1');rect(ctx,276,144,21,38,7,upholstery,'#a3b9b1');
      line(ctx,h,P(126,164),'#c9af90',5);scale=.67;break;
    }
    case 'stack':
      floor(ctx,64,375,203); block(ctx,P(200,182.5),0,105,41,mode!==0);block(ctx,P(200,145),0,66,34,mode!==1);
      textAt(ctx,'A',199,144,'#172b30',15,'center');textAt(ctx,'B',198,183,'#172b30',15,'center');
      cord(ctx,g.ropeStart,h);scale=2.4;break;
    case 'rubber':
      dashGuide(ctx,P(103,125),P(321,125));textAt(ctx,'目标 O',320,117,colors.sum,12,'right',true);
      dashGuide(ctx,P(177,180),P(259,180));textAt(ctx,'原长',261,181,'#516d7f',11);
      line(ctx,g.base,body,'#d6ae82',5);anchor(ctx,g.base,false);floor(ctx,174,252,244);
      (mode?[90]:[120,60]).forEach(angle=>meter(ctx,body,angle));linkRing(ctx,body,5);
      scale=4.2;break;
    case 'resultant':
      textAt(ctx,'共点 O',body.x-7,body.y+24,'#466278',12,'right');
      drawForces=false;
      if(visible)drawParts(ctx,body,s.parts,20,labels);
      else {line(ctx,body,add(body,200,0),'#708795',2);line(ctx,body,h,'#708795',2);}
      linkRing(ctx,body);break;
    case 'bucket': {
      cord(ctx,g.a,body);cord(ctx,h,body);linkRing(ctx,body);
      ctx.beginPath();ctx.arc(body.x,body.y+20,20,Math.PI,Math.PI*2);ctx.strokeStyle='#b5babb';ctx.lineWidth=2.4;ctx.stroke();
      const bucket=gradient(ctx,add(body,-22,0),add(body,22,0),[[0,'#4e7485'],[.24,'#b4c2bd'],[.66,'#769fa9'],[1,'#395463']]);
      poly(ctx,[add(body,-21,20),add(body,21,20),add(body,15,57),add(body,-15,57)],bucket,'#b7c6c4');
      line(ctx,add(body,-22,21),add(body,22,21),'#d1d8cf',3);scale=2.4;break;
    }
    case 'split':
    case 'knownPart':
      drawForces=false;scale=id==='split'?13:.69;
      if(visible){
        const join=vector(ctx,body,s.parts[0],scale,labels);
        vector(ctx,join,s.parts[1],scale,labels);
        vector(ctx,body,s.forces[0],scale,labels);
      }
      else {vector(ctx,body,s.forces[0],scale,labels);line(ctx,body,h,'#6a8d99',1.6);}
      if(id==='split'&&mode){dashGuide(ctx,body,polar(body,165,125));dashGuide(ctx,body,h);}
      linkRing(ctx,body);break;
    case 'knot':
    case 'breakKnot':
      anchor(ctx,a);dashGuide(ctx,a,P(a.x,225));cord(ctx,a,body);cord(ctx,body,h);labelPoint(ctx,h,'手',12,-12);
      cord(ctx,body,add(body,0,37));ropeWeight(ctx,add(body,0,43));linkRing(ctx,body);scale=1.12;
      if(v>1){labelPoint(ctx,a,'A');labelPoint(ctx,body,'O',-18,8);}break;
    case 'wallBall':
      wallAt(ctx,base.x-11,57,base.y);line(ctx,P(base.x,57),base,'#597385',2);
      wedge(ctx,base,h,P(h.x,base.y));ball(ctx,body,g.radius);scale=1.15;break;
    case 'wallNet': {
      wallAt(ctx,g.wall,a.y+8,252);
      metal(ctx,add(a,0,8),add(g.guide,0,8),3);
      line(ctx,a,add(a,0,8),'#617c8b',2);line(ctx,g.guide,add(g.guide,0,8),'#617c8b',2);
      cord(ctx,g.tie,a);cord(ctx,a,g.guide);cord(ctx,g.guide,h);
      anchor(ctx,a,false);anchor(ctx,g.guide,false);labelPoint(ctx,h,'调绳端',13,0);
      ball(ctx,body,g.radius,'#d3d9c8');
      for(let i=0;i<5;i++){
        const p=polar(body,14,i*72+18);
        poly(ctx,Array.from({length:5},(_,j)=>polar(p,4.7,j*72+18)),'#385769');
      }
      ctx.save();ctx.beginPath();ctx.arc(body.x,body.y,g.radius,0,2*Math.PI);ctx.clip();
      for(let x=body.x-65;x<body.x+65;x+=12){
        line(ctx,P(x,body.y-6),P(x+35,body.y+32),'#75939c',.95);
        line(ctx,P(x,body.y-6),P(x-35,body.y+32),'#75939c',.95);
      }
      ctx.restore();
      scale=7.6;break;
    }
    case 'connected': {
      anchor(ctx,a);cord(ctx,a,b);cord(ctx,b,body);cord(ctx,body,h);labelPoint(ctx,h,'手',12,-12);
      ball(ctx,b,13.5);ball(ctx,body,13.5);labelPoint(ctx,b,'1',-24,0);labelPoint(ctx,body,'2',7,20);
      ctx.save();ctx.strokeStyle='#217e69';ctx.setLineDash([4,5]);ctx.lineWidth=1;
      if(mode) {ctx.beginPath();ctx.arc(body.x,body.y,23,0,7);ctx.stroke();}
      else ctx.strokeRect(b.x-23,b.y-24,body.x-b.x+47,body.y-b.y+48);
      ctx.restore();scale=2.15;break;
    }
    case 'bracket':
      wallAt(ctx,g.wall,30,258);metal(ctx,g.h,body);metal(ctx,body,P(g.wall,body.y));
      rect(ctx,body.x-32,body.y-36,65,34,4,'#9badb1','#c2cecb');
      disc(ctx,add(body,-13,-19),11,'#526570','#758a94');
      for(let j=0;j<8;j++){line(ctx,add(body,-13,-19),polar(add(body,-13,-19),9,j*45),'#abbdc0',1.5);}
      for(let j=0;j<4;j++)line(ctx,add(body,4,-12-j*4),add(body,25,-12-j*4),'#697c85',1);
      anchor(ctx,h,false);linkRing(ctx,body);scale=.40;break;
    case 'spaceLamp': {
      const pts=g.anchors;
      poly(ctx,pts,'rgba(117,157,180,.08)','#526c80');
      pts.forEach(p=>{cord(ctx,body,p);anchor(ctx,p,false);});
      poly(ctx,[add(body,-10,5),add(body,10,5),add(body,23,24),add(body,-23,24)],'#b09069','#dcc395');
      rect(ctx,body.x-19,body.y+24,38,3,2,'#f1d996');
      drawForces=false;
      if(visible){
        const k=2.1;
        s.vectors3d.forEach((f,i)=>arrow(ctx,body,proj(body,f.x*k,f.y*k,f.z*k),[colors.support,colors.pull,colors.other][i]));
        const centre=add(body,0,18);
        arrow(ctx,centre,proj(centre,0,0,-30*k),colors.weight);
      }break;
    }
    case 'movingRamp':
      floor(ctx,40,392,241);wedge(ctx,base,tip,P(tip.x,base.y));anchor(ctx,a);dashGuide(ctx,a,P(a.x,221));
      cord(ctx,a,body);ball(ctx,body,14);scale=.56;break;
    case 'pulleyRod':
      floor(ctx,63,345,235);line(ctx,base,a,'#506878',4);metal(ctx,base,body);anchor(ctx,base,false);
      // The small pulley is represented by its routing point, matching the textbook model.
      cord(ctx,body,a);cord(ctx,a,g.hand);labelPoint(ctx,g.hand,'手',0,20);disc(ctx,a,5.2,'#748b96','#c0cac5');
      ball(ctx,body,13);labelPoint(ctx,a,'A',-17,-13);labelPoint(ctx,base,'O',-18,-5);labelPoint(ctx,body,'B',14,12);scale=3.0;break;
    case 'vBoards':
      metal(ctx,base,a,4);metal(ctx,base,h,4);anchor(ctx,base,false);ball(ctx,body,g.radius,'#d9bb97');
      scale=1.8;break;
    case 'minPull':
      anchor(ctx,a);dashGuide(ctx,a,P(a.x,226));cord(ctx,a,body);cord(ctx,body,h);ball(ctx,body,14);scale=10;break;
  }
  if(drawForces&&visible){
    const origins=forceOrigins(s,g);
    s.forces.forEach((f,i)=>vector(ctx,origins[i],f,scale,labels));
  }
  if(g.otherGrip)handle(ctx,g.otherGrip);
  if(h)handle(ctx,h);
  placeLabels(ctx,labels);
}
