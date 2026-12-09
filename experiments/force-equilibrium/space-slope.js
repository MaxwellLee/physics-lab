import {sin,cos} from './vector-math.js';
import {line,poly,disc,textAt,handle,cord} from './drawing.js';
import {paintForces,frame,panels} from './spatial-view.js';

const c=cos(30),s=sin(30),edge=82;
const normal={x:0,y:-s,z:c};
const camera={yaw:-.45,pitch:.54};
const focus={x:9,y:0,z:0};
const onSlope=(u,w,n=0)=>({x:u,y:w*c-n*s,z:w*s+n*c});
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

export function slopeGeometry(v){
  const u=-48+96*v,w=-u;
  const q=(x,y,z)=>onSlope(u+x,w+y,z);
  return {centre:q(0,0,13),eye:q(17.5,0,13),grip:q(70,0,13),q};
}

export function slopeDefaultLayout(state){
  const g=slopeGeometry(state.v),cam=frame(panels('free',camera)[0],focus);
  const eye=cam.project(g.eye);
  return {body:cam.project(g.centre),h:cam.project(g.grip),eye,ropeStart:eye};
}

function drawBoard(ctx,cam){
  const q=(u,w)=>onSlope(u,w);
  const world=[q(-edge,-edge),q(edge,-edge),q(edge,edge),q(-edge,edge)];
  const base=world.map(v=>({...v,z:-edge*s-7}));
  const floor=base.map(cam.project),top=world.map(cam.project);
  const faces=[
    [0,1,{x:0,y:-1,z:0},'#9db7c4'],[1,2,{x:1,y:0,z:0},'#8fa9b8'],
    [2,3,{x:0,y:1,z:0},'#94b0bf'],[3,0,{x:-1,y:0,z:0},'#b6cbd5']
  ];
  if(cam.towards.z<0)poly(ctx,floor,'#b3c7cf','#7390a1',1);
  for(const [i,j,n,color] of faces){
    if(dot(n,cam.towards)>1e-6)poly(ctx,[floor[i],floor[j],top[j],top[i]],color,'#6f8998',1.2);
  }
  if(dot(normal,cam.towards)<1e-6)return;
  poly(ctx,top,'#d7e7ec','#6b8a9b',1.4);
  for(let k=-60;k<=60;k+=20){
    line(ctx,cam.project(q(k,-edge)),cam.project(q(k,edge)),'rgba(62,103,129,.18)',.8);
    line(ctx,cam.project(q(-edge,k)),cam.project(q(edge,k)),'rgba(62,103,129,.18)',.8);
  }
  line(ctx,top[3],top[1],'#5c8095',1.35,[4,3]);
}

function drawBox(ctx,cam,g){
  const {q}=g;
  const vertices=[[-17,-12],[17,-12],[17,12],[-17,12]];
  const bottom=vertices.map(([u,w])=>cam.project(q(u,w,0)));
  const top=vertices.map(([u,w])=>cam.project(q(u,w,26)));
  const faces=[[0,1,{x:0,y:-c,z:-s},'#cfa579'],[1,2,{x:1,y:0,z:0},'#b78862'],
    [2,3,{x:0,y:c,z:s},'#be916b'],[3,0,{x:-1,y:0,z:0},'#d4ae83']];
  if(dot(normal,cam.towards)<0)poly(ctx,bottom,'#99744f','#866449',1.1);
  for(const [i,j,n,color] of faces){
    if(dot(n,cam.towards)<=1e-6)continue;
    poly(ctx,[bottom[i],bottom[j],top[j],top[i]],color,'#856549',1.25);
    if(i===0||i===2){
      const w=i===0?-12:12;
      for(const u of [-12,12])line(ctx,cam.project(q(u,w,1)),cam.project(q(u,w,25)),'#ad865f',1.2);
    }
  }
  if(dot(normal,cam.towards)>1e-6){
    poly(ctx,top,'#e4c499','#896a50',1.1);
    for(const u of [-12,12])line(ctx,cam.project(q(u,-12,26)),cam.project(q(u,12,26)),'#b99067',1.2);
  }
}

function screenGrip(cam,g){
  const eye=cam.project(g.eye),end=cam.project(g.grip);
  const a=cam.project(slopeGeometry(0).grip),b=cam.project(slopeGeometry(1).grip);
  const dx=b.x-a.x,dy=b.y-a.y;
  const t=cam.towards,side=t.x,up=t.y*c+t.z*s,lift=t.z*c-t.y*s;
  // Looking through the box from the left can hide the far-side grip.
  const entry=side<0?(70-17)/-side:Infinity;
  const behindBox=side<0&&Math.abs(entry*up)<12&&Math.abs(entry*lift)<13;
  return {eye,end,dx,dy,canMove:!behindBox&&distance(eye,end)>16&&Math.hypot(dx,dy)>18};
}

function drawPanel(ctx,panel,cam,state,forces,pinned,triple){
  const g=slopeGeometry(state.v),grip=screenGrip(cam,g);
  const pullCord=()=>{
    cord(ctx,grip.eye,grip.end);
    if(cam.towards.x>.04)disc(ctx,grip.eye,2.2,'#eff7f8','#536b7a',1);
  };
  const boxAndCord=()=>{
    if(cam.towards.x<=0)pullCord();
    drawBox(ctx,cam,g);
    if(cam.towards.x>0)pullCord();
  };
  if(dot(normal,cam.towards)<0){boxAndCord();drawBoard(ctx,cam);}
  else{drawBoard(ctx,cam);boxAndCord();}
  if(panel.name==='free'&&dot(normal,cam.towards)>.12){
    const mid=cam.project(onSlope(0,0));
    for(const [u,w,label] of [[42,edge,'坡顶'],[-42,-edge,'坡底']]){
      const p=cam.project(onSlope(u,w)),len=distance(p,mid);
      textAt(ctx,label,p.x+15*(p.x-mid.x)/len,p.y+15*(p.y-mid.y)/len,'#3e5e71',11,'center',true);
    }
  }
  if(forces)paintForces(ctx,cam,g.centre,state.vectors3d,6.4,panel);
  if(!triple){
    if(grip.canMove)handle(ctx,grip.end);
    if(pinned){
      const old=cam.project(slopeGeometry(pinned.v).centre);
      disc(ctx,old,8,null,'#5c7687',1);
      textAt(ctx,'定格',old.x+11,old.y+10,'#416071',10,'left',true);
    }
  }
}

export const slopeScene={
  label:'横拉斜面上的箱子',camera,focus,drawPanel,
  pickGrip(p,tolerance,cam,state){
    const world=slopeGeometry(state.v),g=screenGrip(cam,world);
    if(!g.canMove||distance(p,cam.project(world.centre))<12)return null;
    const tx=g.end.x-g.eye.x,ty=g.end.y-g.eye.y,len=Math.hypot(tx,ty);
    const along=((p.x-g.eye.x)*tx+(p.y-g.eye.y)*ty)/len;
    const offset=Math.abs((p.x-g.eye.x)*ty-(p.y-g.eye.y)*tx)/len;
    const onRope=along>14&&along<len&&offset<Math.min(8,tolerance/2);
    if(distance(p,g.end)>tolerance&&!onRope)return null;
    return (dx,dy)=>Math.max(0,Math.min(1,state.v+(dx*g.dx+dy*g.dy)/(g.dx*g.dx+g.dy*g.dy)));
  }
};
