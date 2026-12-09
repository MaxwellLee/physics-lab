import {colors} from './model.js';
import {disc, line, textAt, handle} from './drawing.js';

const TAU=2*Math.PI, radians=Math.PI/180;
import {paintForces} from './spatial-view.js';
export {projection as lampProjection,panels as lampPanels} from './spatial-view.js';
const ropeLength=118;
const ropeColors=[colors.support,colors.pull,colors.other];
const names=['T₁','T₂','T₃'];
const direction=i=>({x:Math.cos(i*TAU/3),y:Math.sin(i*TAU/3)});
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});
const origin={x:0,y:0,z:0};

export function lampGeometry(angle){
  const radius=ropeLength*Math.sin(angle*radians),z=-ropeLength*Math.cos(angle*radians);
  return {joint:{x:0,y:0,z},centre:{x:0,y:0,z:z-29},
    mounts:[0,1,2].map(i=>{const d=direction(i);return {x:d.x*radius,y:d.y*radius,z:0};})};
}

// A lathed shade, rolled brass rim and opal bulb are all solids in the same world as the cables.
const shell=[[5,-12],[10,-13],[16,-15],[22,-18],[28,-22],[32,-27],[36,-32],[40,-36],[45,-39],[47,-40]];
const shade=[55,120,118],brass=[190,145,77],steel=[110,134,147],enamel=[240,226,194],opal=[255,240,199];
const segments=40;
const circle=Array.from({length:segments+1},(_,i)=>({x:Math.cos(TAU*i/segments),y:Math.sin(TAU*i/segments)}));
const sun={x:-.43,y:-.55,z:.71};
function finish(rgb,normal,towards,gloss){
  const lighting=dot(normal,sun);
  const reflection=2*lighting*dot(normal,towards)-dot(sun,towards);
  const shine=gloss*Math.pow(Math.max(0,reflection),13);
  const f=rgb===opal?.91+.13*Math.max(0,lighting):.69+.48*Math.max(0,lighting);
  return 'rgb('+rgb.map(c=>Math.max(0,Math.min(255,Math.round(c*f+shine)))).join(',')+')';
}
function surface(list,cam,centre,profile,material,gloss=26){
  for(let j=1;j<profile.length;j++){
    const [r0,z0]=profile[j-1],[r1,z1]=profile[j];
    const dr=r1-r0,dz=z1-z0,len=Math.hypot(dr,dz);
    for(let i=0;i<segments;i++){
      const a=circle[i],b=circle[i+1],angle=TAU*(i+.5)/segments;
      const n={x:-dz/len*Math.cos(angle),y:-dz/len*Math.sin(angle),z:dr/len};
      if(dot(n,cam.towards)<-.001)continue;
      const p=(d,r,z)=>cam.project({x:centre.x+d.x*r,y:centre.y+d.y*r,z:centre.z+z});
      const pts=[p(a,r0,z0),p(b,r0,z0),p(b,r1,z1),p(a,r1,z1)];
      const depth=pts.reduce((sum,v)=>sum+v.depth,0)/4;
      list.push({pts,depth,fill:finish(material,n,cam.towards,gloss)});
    }
  }
}
function segment(list,cam,a,b,width,color){
  const p=cam.project(a),q=cam.project(b);
  list.push({p,q,depth:(p.depth+q.depth)/2,width:width*cam.scale,color});
}
function hardware(list,cam,g){
  g.mounts.forEach((mount,i)=>{
    const d=direction(i);
    const track=(r,z)=>({x:r*d.x,y:r*d.y,z});
    // Three radial ceiling tracks allow the suspension points to move at the same height.
    segment(list,cam,track(4,6),track(112,6),4.2,'#839aa6');
    segment(list,cam,track(4,7),track(112,7),1.5,'#d4e3e7');
    surface(list,cam,mount,[[0,6],[4,6],[4.5,4.5],[3.1,2],[2,0],[0,0]],steel,39);
    for(let j=0;j<4;j++)
      segment(list,cam,mix(g.joint,mount,j/4),mix(g.joint,mount,(j+1)/4),1.7,'#4a6570');
  });
  surface(list,cam,origin,[[0,9],[6,9],[7,7],[6,4],[0,4]],steel);
  const at=g.joint;
  surface(list,cam,at,[[0,2.5],[2.8,2.5],[3.3,0],[2.6,-6],[6,-7],[7,-9],[5,-10],[7,-11],[6,-14],[0,-14]],brass,47);
  surface(list,cam,at,shell,shade,35);
  surface(list,cam,at,[[47,-40],[47.4,-41.1],[46.2,-42.1],[44.5,-41.8],[43.7,-40.2]],brass,46);
  surface(list,cam,at,[[43.7,-40.2],[38,-36],[32,-30],[25,-24],[16,-20],[7,-18],[0,-18]],enamel,13);
  surface(list,cam,at,[[0,-20],[5,-20],[6,-29],[8,-30],[8,-32],[0,-32]],brass,28);
  const globe=[];
  for(let j=0;j<=14;j++){
    const t=j*Math.PI/14;
    globe.push([13.4*Math.sin(t),-39+15.7*Math.cos(t)]);
  }
  surface(list,cam,at,globe,opal,33);
}

function paintGeometry(ctx,list){
  list.sort((a,b)=>a.depth-b.depth);
  for(const part of list){
    if(part.pts){
      ctx.beginPath();part.pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
      ctx.closePath();ctx.fillStyle=ctx.strokeStyle=part.fill;
      ctx.lineWidth=.48;ctx.fill();ctx.stroke();
    }else line(ctx,part.p,part.q,part.color,part.width);
  }
}
const sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y});
function grips(g,cam){
  return g.mounts.map((m,i)=>{
    const d=direction(i),p=cam.project(m),base=cam.project(origin),unit=sub(cam.project({...d,z:0}),base);
    return {p,i,unit,size:Math.hypot(unit.x,unit.y)};
  }).sort((a,b)=>b.size-a.size || b.p.depth-a.p.depth);
}
function drawPanel(ctx,panel,cam,state,forces,pinned,triple){
  const g=lampGeometry(state.v),list=[];
  if(panel.name==='top'){
    const c=cam.project(origin),extent=cam.scale*115;
    ctx.save();ctx.setLineDash([3,5]);ctx.strokeStyle='#8da8b6';ctx.lineWidth=.8;ctx.beginPath();
    ctx.arc(c.x,c.y,extent,0,TAU);ctx.stroke();ctx.restore();
  }
  const bulb=cam.project({x:0,y:0,z:g.joint.z-42});
  const glow=ctx.createRadialGradient(bulb.x,bulb.y,0,bulb.x,bulb.y,cam.scale*32);
  glow.addColorStop(0,'rgba(255,224,149,.48)');glow.addColorStop(.55,'rgba(255,233,174,.20)');glow.addColorStop(1,'rgba(255,240,198,0)');
  disc(ctx,bulb,cam.scale*32,glow);
  hardware(list,cam,g);paintGeometry(ctx,list);
  if(forces){
    const vectors=state.vectors3d.map((f,i)=>({...f,symbol:names[i],color:ropeColors[i]}));
    vectors.push({x:0,y:0,z:-30,color:colors.weight,symbol:'G'});
    paintForces(ctx,cam,g.centre,vectors,2.25,panel);
  }
  if(!triple){
    const all=grips(g,cam);
    handle(ctx,all[0].p);
    if(pinned){
      const old=cam.project(lampGeometry(pinned.v).mounts[all[0].i]);
      disc(ctx,old,10,null,'#587386',1);
      textAt(ctx,'定格',old.x+12,old.y+14,'#496779',10,'left',true);
    }
  }
}
export const lampScene={
  label:'三绳吊灯',camera:{yaw:-.40,pitch:-.26},focus:{x:0,y:0,z:-92},drawPanel,
  pickGrip(p,tolerance,cam,state){
    const grip=grips(lampGeometry(state.v),cam)
      .map(g=>({...g,d:Math.hypot(p.x-g.p.x,p.y-g.p.y)}))
      .filter(g=>g.size>.28&&g.d<=tolerance)
      .sort((a,b)=>a.d-b.d||b.size-a.size)[0];
    if(!grip)return null;
    const r0=ropeLength*Math.sin(state.v*radians);
    return (dx,dy)=>{
      const dr=(dx*grip.unit.x+dy*grip.unit.y)/(grip.size*grip.size);
      const radius=Math.max(0,Math.min(ropeLength,r0+dr));
      return Math.asin(radius/ropeLength)/radians;
    };
  }
};
