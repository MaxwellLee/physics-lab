import {arrow,disc,line,textAt} from './drawing.js';
import {colors} from './vector-math.js';

const TAU=2*Math.PI;
const W=440,H=284,tripleHeight=390;
const front={yaw:0,pitch:0},side={yaw:-Math.PI/2,pitch:0},top={yaw:0,pitch:Math.PI/2};
export const views={free:'自由旋转',three:'三视图',front:'主视图',top:'俯视图',side:'左视图'};
const cameras={front,side,top};
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
// Parallel projection keeps true three-view alignments and projects forces with the same basis as ropes.
export function projection(camera){
  const cy=Math.cos(camera.yaw),sy=Math.sin(camera.yaw),cp=Math.cos(camera.pitch),sp=Math.sin(camera.pitch);
  const right={x:cy,y:sy,z:0}, down={x:sy*sp,y:-cy*sp,z:-cp}, towards={x:sy*cp,y:-cy*cp,z:sp};
  return {towards,point:p=>({x:dot(right,p),y:dot(down,p),depth:dot(towards,p)})};
}

export function panels(view,free=front){
  if(view!=='three')return [{name:view,x:0,y:0,w:W,h:H,camera:cameras[view]||free,scale:1.04}];
  return [
    {name:'front',x:0,y:0,w:W/2,h:194,camera:front,scale:.73},
    {name:'side',x:W/2,y:0,w:W/2,h:194,camera:side,scale:.73},
    {name:'top',x:0,y:194,w:W/2,h:196,camera:top,scale:.73}
  ];
}
export function frame(panel,focus,zoom=1){
  const {camera}=panel,scale=panel.scale*zoom,basis=projection(camera);
  const centre=basis.point(focus);
  const project=p=>{
    const v=basis.point(p);
    return {x:panel.x+panel.w/2+(v.x-centre.x)*scale,
      y:panel.y+panel.h/2+(panel.h<H?6:0)+(v.y-centre.y)*scale,depth:v.depth};
  };
  return {project,towards:basis.towards,scale};
}


// Scene vectors are expressed in newtons. Their three-dimensional tails share the selected centre.
export function projectForces(cam,centre,vectors,factor){
  const start=cam.project(centre);
  return vectors.map(f=>({start,end:cam.project({x:centre.x+f.x*factor,y:centre.y+f.y*factor,z:centre.z+f.z*factor}),f}));
}

export function paintForces(ctx,cam,centre,vectors,factor,panel){
  const labels=[],dotSize=panel.h===H?3.7:2.8,depthLabels=[];
  for(const {start,end,f} of projectForces(cam,centre,vectors,factor)){
    const dx=end.x-start.x,dy=end.y-start.y,color=f.color;
    if(Math.hypot(dx,dy)<.6){
      const toward=dot(f,cam.towards)>0;
      depthLabels.push({end,toward,color,text:f.symbol});
      continue;
    }
    arrow(ctx,start,end,color,panel.h===H?2.2:1.65);
    const coincide=labels.find(l=>Math.hypot(l.end.x-end.x,l.end.y-end.y)<.36);
    if(coincide)coincide.text+='、'+f.symbol;
    else labels.push({end,dx,dy,color,text:f.symbol});
  }
  for(const {end,toward,color,text} of depthLabels){
    disc(ctx,end,dotSize,'#f8fbf8',color,1.25);
    if(toward)disc(ctx,end,1.25,color);
    else{
      const r=dotSize*.63;
      line(ctx,{x:end.x-r,y:end.y-r},{x:end.x+r,y:end.y+r},color,1);
      line(ctx,{x:end.x-r,y:end.y+r},{x:end.x+r,y:end.y-r},color,1);
    }
    labels.push({end,dx:-1,dy:1,text:(toward?'⊙ ':'⊗ ')+text,color});
  }
  const taken=[];
  for(const {end,dx,dy,color,text} of labels){
    const side=dx<0?-1:1;
    const options=[[side*12,dy>0?11:-9],[side*20,4],[-side*14,-10],[0,-23],[side*8,20],[side*28,-10],[0,25]];
    const [ox,oy]=options.find(([x,y])=>taken.every(p=>Math.abs(end.x+x-p.x)>22||Math.abs(end.y+y-p.y)>13))||options.at(-1);
    const x=Math.min(panel.x+panel.w-13,Math.max(panel.x+13,end.x+ox));
    const y=Math.min(panel.y+panel.h-10,Math.max(panel.y+11,end.y+oy));
    textAt(ctx,text,x,y,color,panel.h===H?12:11,'center',true);taken.push({x,y});
  }
}
export function createSpatialView({canvas,controls,getState,setValue,stop,redraw,scenes}){
  let scene=null,view='free',camera=front,drag=null;
  const originalLabel=canvas.getAttribute('aria-label');
  const currentFrame=()=>frame(panels(view,camera)[0],scene.focus,scene.zoom);
  const buttons=new Map();
  const sync=()=>{
    controls.hidden=!scene;
    if(scene){
      controls.setAttribute('aria-label',scene.label+'观察视角');
      canvas.setAttribute('aria-label',scene.label+'三维装置，用方向键或拖动空白处旋转');
      canvas.tabIndex=0;canvas.style.touchAction='none';
      canvas.style.aspectRatio=view==='three'?'440 / '+tripleHeight:'440 / 284';
    }else{canvas.setAttribute('aria-label',originalLabel);canvas.removeAttribute('tabindex');canvas.style.removeProperty('aspect-ratio');}
    buttons.forEach((b,id)=>b.setAttribute('aria-pressed',String(id===view)));
  };
  const choose=id=>{
    if(cameras[id])camera={...cameras[id]};
    else if(id==='free')camera={...scene.camera};
    view=id;sync();redraw();
  };
  for(const [id,name] of Object.entries(views)){
    const button=document.createElement('button');
    button.type='button';button.textContent=name;button.dataset.lampView=id;button.dataset.spatialView=id;
    let touch=null,lastTouch=-Infinity;
    button.addEventListener('pointerdown',e=>{
      if(e.isPrimary&&e.pointerType==='touch')touch={id:e.pointerId,x:e.clientX,y:e.clientY};
    });
    button.addEventListener('pointercancel',()=>{touch=null;});
    button.addEventListener('pointerup',e=>{
      if(!touch||touch.id!==e.pointerId)return;
      const start=touch;touch=null;
      if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>9)return;
      // A preceding canvas drag can suppress the browser's next synthetic click.
      lastTouch=e.timeStamp;choose(id);
    });
    button.addEventListener('click',e=>{if(e.detail===0||e.timeStamp-lastTouch>500)choose(id);});
    buttons.set(id,button);controls.append(button);
  }
  function pointer(e){
    const r=canvas.getBoundingClientRect();
    return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*(view==='three'?tripleHeight:H)/r.height};
  }
  const rotate=(yaw,pitch)=>{
    camera={yaw:yaw%TAU,pitch:Math.max(-Math.PI/2,Math.min(Math.PI/2,pitch))};
    view='free';sync();redraw();
  };
  function listen(type,fn){
    canvas.addEventListener(type,e=>{if(scene){e.stopImmediatePropagation();fn(e);}},true);
  }
  listen('pointerdown',e=>{
    if(drag||e.button!==0)return;
    const p=pointer(e);
    if(view==='three'){
      const cell=panels(view,camera).find(v=>p.x>=v.x&&p.x<=v.x+v.w&&p.y>=v.y&&p.y<=v.y+v.h);
      if(cell){drag={id:e.pointerId,p,cell:cell.name};canvas.setPointerCapture(e.pointerId);}
      e.preventDefault();return;
    }
    const grip=scene.pickGrip(p,e.pointerType==='touch'?20:13,currentFrame(),getState());
    drag={id:e.pointerId,p,camera:{...camera},grip};
    stop();canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';e.preventDefault();
  });
  listen('pointermove',e=>{
    const p=pointer(e);
    if(!drag){canvas.style.cursor=view==='three'?'zoom-in':'grab';return;}
    if(e.pointerId!==drag.id||drag.cell)return;
    const dx=p.x-drag.p.x,dy=p.y-drag.p.y;
    if(drag.grip)setValue(drag.grip(dx,dy));
    else rotate(drag.camera.yaw-dx*.011,drag.camera.pitch+dy*.011);
    e.preventDefault();
  });
  function release(e){
    if(!drag||e.pointerId!==drag.id)return;
    const gesture=drag;drag=null;
    if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
    if(e.type==='pointerup'&&gesture.cell){
      const p=pointer(e);
      if(Math.hypot(p.x-gesture.p.x,p.y-gesture.p.y)<12)choose(gesture.cell);
    }
    canvas.style.cursor='grab';
  }
  listen('pointerup',release);listen('pointercancel',release);listen('lostpointercapture',release);
  canvas.addEventListener('keydown',e=>{
    if(!scene||view==='three')return;
    const directions={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,.12],ArrowDown:[0,-.12]};
    const delta=directions[e.key];if(!delta)return;
    e.preventDefault();rotate(camera.yaw+delta[0],camera.pitch+delta[1]);
  });
  return {
    setScene(id){
      const next=scenes[id]||null;
      if(next===scene)return Boolean(scene);
      if(drag&&canvas.hasPointerCapture(drag.id))canvas.releasePointerCapture(drag.id);
      drag=null;scene=next;view='free';camera=scene?{...scene.camera}:front;canvas.style.cursor='';sync();return Boolean(scene);
    },
    reset(){if(scene){view='free';camera={...scene.camera};sync();}},
    draw(ctx,state,forces,pinned){
      const triple=view==='three',height=triple?tripleHeight:H;
      ctx.save();ctx.setTransform(canvas.width/W,0,0,canvas.height/height,0,0);
      ctx.clearRect(0,0,W,height);
      // Full-size orthographic views can be selected with a button or by touching a small view.
      for(const panel of panels(view,camera)){
        ctx.save();ctx.beginPath();ctx.rect(panel.x,panel.y,panel.w,panel.h);ctx.clip();
        scene.drawPanel(ctx,panel,frame(panel,scene.focus,scene.zoom),state,forces,pinned,triple);
        if(triple)textAt(ctx,views[panel.name],panel.x+12,panel.y+14,'#2d586b',12,'left',true);
        ctx.restore();
      }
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
