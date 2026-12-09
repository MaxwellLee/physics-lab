import assert from 'node:assert/strict';
import {solve, resultant} from '../model.js';
import {construction} from '../chart.js';
import {extraLessons, extraGeometry} from '../extra-equilibrium.js';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} differs from ${b}`);
const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
const lesson=extraLessons.find(l=>l.id==='wedgeRange');
assert.deepEqual(lesson.modes,['球和斜面整体','只看小球']);

const ballForces=solve('wedgeRange',58,1).forces;
for(const push of [58,70,79.9,80,80.1,90,102]){
  const whole=solve('wedgeRange',push);
  const ball=solve('wedgeRange',push,1);
  const g=extraGeometry(whole),single=extraGeometry(ball);
  assert.deepEqual(g.body,g.centre);
  assert.deepEqual(single.body,single.ballCentre);
  assert.ok(distance(g.h,g.body)>50);
  assert.deepEqual(g.h,single.h);
  assert.deepEqual(ball.forces,ballForces);
  near(whole.forces[0].x,push);
  near(whole.forces[4].x,80-push);
  near(whole.forces[1].y,110);
  near(resultant(whole.forces).x,0);near(resultant(whole.forces).y,0);
  const strokes=construction(whole).strokes;
  near(strokes[0].b.x-strokes[0].a.x,push);
  near(strokes[4].b.x-strokes[4].a.x,80-push);
}
for(const [mode,values] of [[0,[1,1.8,2.6]],[1,[0,4,8]]]){
  for(const v of values){
    const s=solve('clothesline',v,mode),g=extraGeometry(s);
    near(distance(g.left,g.hook)+distance(g.hook,g.right),255);
    near(distance(g.body,g.hook),38);
    near(resultant(s.forces).x,0);near(resultant(s.forces).y,0);
  }
}
console.log('Push sweeps: combined-system arrows respond, ball forces stay constant, ropes retain their physical grips.');
