import assert from 'node:assert/strict';
import { length, resultant, sin, cos, solve } from '../model.js';
import { methodGeometry } from '../method-scenes.js';

const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,`${actual} != ${expected}`);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
for(let turn=0;turn<=90;turn++){
  const s=solve('lamiRing',turn),[left,right,down]=s.forces,g=methodGeometry(s);
  near(length(resultant(s.forces)),0);
  near(length(left)*sin(120),10*sin(150-turn));
  near(length(right)*sin(120),10*sin(90+turn));near(length(down),10);
  near(dist(g.left,g.body),107);near(dist(g.h,g.body),107);
  near(dist(g.h,g.left),214*sin(60));
}
near(length(solve('lamiRing',60).forces[0]),10/sin(120));
near(length(solve('lamiRing',90).forces[1]),0);
for(const angle of [15,30,55,65]){
  const s=solve('springPair',angle),g=methodGeometry(s);
  near(length(s.forces[0]),100*s.extension);near(s.springLength,0.30+s.extension);
  near(dist(g.h,g.body),270*s.springLength);
}
for(const f of [0,20/Math.sqrt(3),24]){
  const box=solve('rampPush',f),whole=solve('rampPush',f,1);
  near(box.slopeF,10-f*cos(30));near(length(resultant(box.forces)),0);
  near(length(whole.forces[0]),60);near(length(whole.forces[3]),f);
}
assert.ok(solve('rampPush',8).slopeF>0);assert.ok(solve('rampPush',18).slopeF<0);
const plane=solve('spaceSlope',0),normal=solve('spaceSlope',1,1);
near(length(plane.forces[2]),5*Math.SQRT2);near(length(normal.forces[0]),5*Math.sqrt(3));
near(length(resultant(plane.forces)),0);near(length(resultant(normal.forces)),0);
console.log('Lami force/angle pairs and limiting state, spring extensions, friction reversal and spatial projections verified.');
