import assert from 'node:assert/strict';
import {lampGeometry,lampProjection,lampPanels} from '../lamp.js';
import {solve} from '../model.js';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} differs from ${b}`);
const [front,left,top]=lampPanels('three');
assert.equal(front.x,top.x);assert.equal(front.w,top.w);assert.equal(front.y,left.y);
assert.ok(left.x>=front.x+front.w&&top.y>=front.y+front.h);
assert.equal(front.scale,left.scale);assert.equal(front.scale,top.scale);
const basis=[
  front.camera,left.camera,top.camera,
  {yaw:-2.4,pitch:-.73},{yaw:1.12,pitch:.95}
];
const point={x:3,y:4,z:5};
const cardinal=basis.slice(0,3).map(camera=>lampProjection(camera).point(point));
near(cardinal[0].x,3);near(cardinal[0].y,-5);
near(cardinal[1].x,-4);near(cardinal[1].y,-5);near(cardinal[1].depth,-3);
near(cardinal[2].x,3);near(cardinal[2].y,-4);
for(let angle=10;angle<=65;angle++){
  const model=solve('spaceLamp',angle),g=lampGeometry(angle);
  for(const [i,p] of g.mounts.entries()){
    const cable={x:p.x-g.joint.x,y:p.y-g.joint.y,z:p.z-g.joint.z},f=model.vectors3d[i];
    near(p.z,0);
    near(Math.hypot(cable.x,cable.y,cable.z),118);
    near(f.x/model.tension,cable.x/118);near(f.y/model.tension,cable.y/118);near(f.z/model.tension,cable.z/118);
  }
  for(const camera of basis){
    const project=lampProjection(camera).point;
    const projected=[...model.vectors3d,{x:0,y:0,z:-30}].map(project);
    near(projected.reduce((total,v)=>total+v.x,0),0);
    near(projected.reduce((total,v)=>total+v.y,0),0);
    near(projected.reduce((total,v)=>total+v.depth,0),0);
    const p=project(point);near(Math.hypot(p.x,p.y,p.depth),Math.hypot(point.x,point.y,point.z));
  }
}
console.log('Lamp: 56 hanging configurations, five camera bases, orthographic views and projected force balance verified.');
