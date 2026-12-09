import {colors} from './model.js';
import {arrow, disc, line, textAt, handle} from './drawing.js';

const TAU=2*Math.PI, radians=Math.PI/180;
const W=440,H=284, tripleHeight=390, ropeLength=118;
const front={yaw:0,pitch:0},side={yaw:-Math.PI/2,pitch:0},top={yaw:0,pitch:Math.PI/2};
const initialCamera=()=>({yaw:-.40,pitch:-.26});
const views={free:'自由旋转',three:'三视图',front:'主视图',top:'俯视图',side:'左视图'};
const cameras={front,side,top};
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

// Parallel projection keeps true three-view alignments and projects forces with the same basis as ropes.
export function lampProjection(camera){
  const cy=Math.cos(camera.yaw),sy=Math.sin(camera.yaw),cp=Math.cos(camera.pitch),sp=Math.sin(camera.pitch);
  const right={x:cy,y:sy,z:0}, down={x:sy*sp,y:-cy*sp,z:-cp}, towards={x:sy*cp,y:-cy*cp,z:sp};
  return {towards,point:p=>({x:dot(right,p),y:dot(down,p),depth:dot(towards,p)})};
}

export function lampPanels(view,free=initialCamera()){
  if(view!=='three')return [{name:view,x:0,y:0,w:W,h:H,camera:cameras[view]||free,scale:1.04}];
  return [
    {name:'front',x:0,y:0,w:W/2,h:194,camera:front,scale:.73},
    {name:'side',x:W/2,y:0,w:W/2,h:194,camera:side,scale:.73},
    {name:'top',x:0,y:194,w:W/2,h:196,camera:top,scale:.73}
  ];
}
function frame(panel){
  const {camera,scale}=panel, basis=lampProjection(camera);
  const centre=basis.point({x:0,y:0,z:-92});
  const project=p=>{
    const v=basis.point(p);
    return {x:panel.x+panel.w/2+(v.x-centre.x)*scale,
      y:panel.y+panel.h/2+(panel.h<H?6:0)+(v.y-centre.y)*scale,depth:v.depth};
  };
  return {project,towards:basis.towards,scale};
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
function paintForces(ctx,cam,g,state,panel){
  const labels=[],factor=2.25;
  const vectors=[...state.vectors3d,{x:0,y:0,z:-30}];
  const dotSize=panel.h===H?3.7:2.8;
  vectors.forEach((f,i)=>{
    const start=i===3?g.centre:g.joint,color=i===3?colors.weight:ropeColors[i];
    const p=cam.project(start),end=cam.project({x:start.x+f.x*factor,y:start.y+f.y*factor,z:start.z+f.z*factor});
    const dx=end.x-p.x,dy=end.y-p.y,distance=Math.hypot(dx,dy);
    if(distance<.6){
      const toward=dot(f,cam.towards)>0;
      disc(ctx,end,dotSize,'#f8fbf8',color,1.25);
      if(toward)disc(ctx,end,1.25,color);
      else{
        const r=dotSize*.63;
        line(ctx,{x:end.x-r,y:end.y-r},{x:end.x+r,y:end.y+r},color,1);
        line(ctx,{x:end.x-r,y:end.y+r},{x:end.x+r,y:end.y-r},color,1);
      }
    }else arrow(ctx,p,end,color,panel.h===H?2.2:1.65);
    const overlap=i<3&&labels.find(l=>Math.hypot(l.end.x-end.x,l.end.y-end.y)<.36);
    if(overlap)overlap.text+='、'+names[i];
    else if(panel.name==='top'&&i===3){
      // In a top view gravity points straight into the page. Its in-plane length is zero.
      if(panel.h===H)textAt(ctx,'⊗ G  竖直向下',panel.x+12,panel.y+panel.h-13,colors.weight,11,'left',true);
    }else labels.push({end,dx,dy,color,text:i===3?'G':names[i]});
  });
  const taken=[];
  for(const {end,dx,dy,color,text} of labels){
    const side=dx<0?-1:1;
    const options=[[side*11,dy>0?10:-9],[side*19,4],[-side*13,-10],[0,-22],[side*8,19],[side*28,-10],[0,23]];
    const [ox,oy]=options.find(([x,y])=>taken.every(p=>Math.abs(end.x+x-p.x)>16||Math.abs(end.y+y-p.y)>12))||options.at(-1);
    const x=Math.min(panel.x+panel.w-11,Math.max(panel.x+11,end.x+ox));
    const y=Math.min(panel.y+panel.h-10,Math.max(panel.y+11,end.y+oy));
    textAt(ctx,text,x,y,color,panel.h===H?12:11,'center',true);taken.push({x,y});
  }
}
function renderPanel(ctx,panel,state,forces,pinned,triple){
  ctx.save();ctx.beginPath();ctx.rect(panel.x,panel.y,panel.w,panel.h);ctx.clip();
  const cam=frame(panel),g=lampGeometry(state.v),list=[];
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
  if(forces)paintForces(ctx,cam,g,state,panel);
  if(!triple){
    const all=grips(g,cam);
    handle(ctx,all[0].p);
    if(pinned){
      const old=cam.project(lampGeometry(pinned.v).mounts[all[0].i]);
      disc(ctx,old,10,null,'#587386',1);
      textAt(ctx,'定格',old.x+12,old.y+14,'#496779',10,'left',true);
    }
  }else textAt(ctx,views[panel.name],panel.x+12,panel.y+14,'#2d586b',12,'left',true);
  ctx.restore();
}
export function createLampView({canvas,controls,getState,setAngle,stop,redraw}){
  let active=false,view='free',camera=initialCamera(),drag=null;
  const buttons=new Map();
  const sync=()=>{
    controls.hidden=!active;
    if(active){
      canvas.tabIndex=0;canvas.style.touchAction='none';
      canvas.style.aspectRatio=view==='three'?'440 / '+tripleHeight:'440 / 284';
    }else{canvas.removeAttribute('tabindex');canvas.style.removeProperty('aspect-ratio');}
    buttons.forEach((b,id)=>b.setAttribute('aria-pressed',String(id===view)));
  };
  const choose=id=>{
    if(id!=='free'&&cameras[id])camera={...cameras[id]};
    view=id;sync();redraw();
  };
  for(const [id,name] of Object.entries(views)){
    const button=document.createElement('button');
    button.type='button';button.textContent=name;button.dataset.lampView=id;
    button.addEventListener('click',()=>choose(id));buttons.set(id,button);controls.append(button);
  }
  function pointer(e){
    const r=canvas.getBoundingClientRect();
    return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*(view==='three'?tripleHeight:H)/r.height};
  }
  const hit=(p,radius)=>grips(lampGeometry(getState().v),frame(lampPanels(view,camera)[0]))
    .map(g=>({...g,d:Math.hypot(p.x-g.p.x,p.y-g.p.y)}))
    .filter(g=>g.size>.28&&g.d<=radius)
    .sort((a,b)=>a.d-b.d||b.size-a.size)[0];
  const rotate=(yaw,pitch)=>{
    camera={yaw:yaw%TAU,pitch:Math.max(-Math.PI/2,Math.min(Math.PI/2,pitch))};
    view='free';sync();redraw();
  };
  function listen(type,fn){
    canvas.addEventListener(type,e=>{if(active){e.stopImmediatePropagation();fn(e);}},true);
  }
  listen('pointerdown',e=>{
    if(drag||e.button!==0)return;
    const p=pointer(e);
    if(view==='three'){
      const cell=lampPanels(view,camera).find(v=>p.x>=v.x&&p.x<=v.x+v.w&&p.y>=v.y&&p.y<=v.y+v.h);
      if(cell)choose(cell.name);e.preventDefault();return;
    }
    const grip=hit(p,e.pointerType==='touch'?20:13);
    drag={id:e.pointerId,p,camera:{...camera},grip,radius:ropeLength*Math.sin(getState().v*radians)};
    stop();canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';e.preventDefault();
  });
  listen('pointermove',e=>{
    const p=pointer(e);
    if(!drag){canvas.style.cursor=view==='three'?'zoom-in':'grab';return;}
    if(e.pointerId!==drag.id)return;
    const dx=p.x-drag.p.x,dy=p.y-drag.p.y;
    if(drag.grip){
      const {unit,size}=drag.grip;
      const dr=(dx*unit.x+dy*unit.y)/(size*size);
      const radius=Math.max(0,Math.min(ropeLength,drag.radius+dr));
      setAngle(Math.asin(radius/ropeLength)/radians);
    }else rotate(drag.camera.yaw-dx*.011,drag.camera.pitch+dy*.011);
    e.preventDefault();
  });
  function release(e){
    if(!drag||e.pointerId!==drag.id)return;
    drag=null;if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
    canvas.style.cursor='grab';
  }
  listen('pointerup',release);listen('pointercancel',release);listen('lostpointercapture',release);
  canvas.addEventListener('keydown',e=>{
    if(!active||view==='three')return;
    const directions={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,.12],ArrowDown:[0,-.12]};
    const delta=directions[e.key];if(!delta)return;
    e.preventDefault();rotate(camera.yaw+delta[0],camera.pitch+delta[1]);
  });
  return {
    setActive(on){
      if(on===active)return;
      if(drag&&canvas.hasPointerCapture(drag.id))canvas.releasePointerCapture(drag.id);
      drag=null;active=on;view='free';camera=initialCamera();canvas.style.cursor='';sync();
    },
    reset(){if(active){view='free';camera=initialCamera();sync();}},
    draw(ctx,state,forces,pinned){
      const triple=view==='three',height=triple?tripleHeight:H;
      ctx.save();ctx.setTransform(canvas.width/W,0,0,canvas.height/height,0,0);
      ctx.clearRect(0,0,W,height);
      // Full-size orthographic views can be selected with a button or by touching a small view.
      lampPanels(view,camera).forEach(panel=>renderPanel(ctx,panel,state,forces,pinned,triple));
      if(triple){
        line(ctx,{x:W/2,y:0},{x:W/2,y:tripleHeight},'#c0d5e1',.8);
        line(ctx,{x:0,y:194},{x:W,y:194},'#c0d5e1',.8);
        if(forces){
          textAt(ctx,'⊗ G',W/2+18,284,colors.weight,15,'left',true);
          textAt(ctx,'俯视时，重力垂直指向纸内。',W/2+18,306,'#3a5969',11);
        }
      }
      ctx.restore();
    }
  };
}
