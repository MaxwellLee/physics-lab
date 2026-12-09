import assert from 'node:assert/strict';
import {solve} from '../model.js';
import {slopeGeometry,slopeScene} from '../space-slope.js';
import {panels,projection,frame,projectForces} from '../spatial-view.js';
import {lampGeometry} from '../lamp.js';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} differs from ${b}`);
const c=Math.sqrt(3)/2,s=.5;
const cams=[...panels('three'),...panels('free',slopeScene.camera),...panels('free',{yaw:-2.6,pitch:-.7})];
for(const v of [0,.35,1]){
  const g=slopeGeometry(v),j=slopeGeometry(v+.01),state=solve('spaceSlope',v,0);
  const [F,G,N,f]=state.vectors3d;
  // Local across/upslope components in the plane and components along the normal.
  for(const [i,force] of [F,G,f].entries()){
    near(force.x,state.forces[i].x);near(force.y*c+force.z*s,state.forces[i].y);
  }
  const mode2=solve('spaceSlope',v,1);
  near(-N.y*s+N.z*c,mode2.forces[0].y);near(-G.y*s+G.z*c,mode2.forces[1].y);
  near(f.x*f.x+f.y*f.y+f.z*f.z,50);
  for(const coord of ['x','y','z']){
    near(state.vectors3d.reduce((sum,vec)=>sum+vec[coord],0),0);
    // Friction is exactly opposite the three-dimensional velocity.
    near((j.centre[coord]-g.centre[coord])/.96,-f[coord]/5);
  }
  near(g.grip.y,g.eye.y);near(g.grip.z,g.eye.z);near(g.grip.x-g.eye.x,52.5);
  near(g.centre.z*c-g.centre.y*s,13);
  for(const panel of cams){
    const cam=frame(panel,slopeScene.focus),projected=projectForces(cam,g.centre,state.vectors3d,6.4);
    for(const item of projected)assert.deepEqual(item.start,cam.project(g.centre));
    for(const key of ['x','y','depth'])near(projected.reduce((sum,b)=>sum+b.end[key]-b.start[key],0),0);
    const handle=cam.project(g.grip),next=cam.project(slopeGeometry(.8).grip);
    const pull=slopeScene.pickGrip(handle,13,cam,state);
    if(pull)near(pull(next.x-handle.x,next.y-handle.y),.8);
    else assert.ok(panel.name==='side'||Math.hypot(handle.x-cam.project(g.eye).x,handle.y-cam.project(g.eye).y)<=16);
  }
}
const top=projection(cams[2].camera),left=projection(cams[1].camera),world=solve('spaceSlope',0).vectors3d;
near(top.point(world[1]).x,0);near(top.point(world[1]).y,0);assert.ok(top.point(world[1]).depth<0);
near(left.point(world[0]).x,0);near(left.point(world[0]).y,0);assert.ok(left.point(world[0]).depth<0);
const lamp=lampGeometry(35),tensions=solve('spaceLamp',35).vectors3d;
for(const panel of cams){
  const cam=frame(panel,{x:0,y:0,z:-92});
  for(const arrow of projectForces(cam,lamp.centre,[...tensions,{x:0,y:0,z:-30}],2.25))assert.deepEqual(arrow.start,cam.project(lamp.centre));
}
console.log('Spatial slope: true forces, centre, projection, diagonal friction and rope-grip displacement verified.');
