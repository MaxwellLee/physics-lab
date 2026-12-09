import assert from 'node:assert/strict';
import { chapters, lessons, inputFor, criticalAngle } from '../lessons.js';
import { solve, resultant, length, sin, cos, rad } from '../model.js';
import { apparatus, rodPoints } from '../apparatus.js';
import { construction, prepare } from '../chart.js';

const near=(actual,expected,tol=1e-8)=>assert.ok(Math.abs(actual-expected)<tol,`${actual} differs from ${expected}`);
const mag=(s,i)=>length(s.forces[i]);
const sumZero=forces=>near(length(resultant(forces)),0);
let tested=0, states=0;
assert.equal(new Set(lessons.map(l=>l.id)).size,lessons.length);
for(let i=0;i<chapters.length;i++)assert.ok(lessons.filter(l=>l.chapter===i).length>=3);
for(const l of lessons){
  assert.ok(l.quiz.slice(1,-2)[l.quiz.at(-2)]);
  for(let m=0;m<(l.modes?.length||1);m++){
    const [lo,hi,initial]=inputFor(l,m),cache=prepare(l,m);
    assert.ok(initial>=lo&&initial<=hi);
    for(const v of [lo,initial,hi,...Array.from({length:101},(_,i)=>lo+(hi-lo)*i/100)]){
      const s=solve(l.id,v,m),g=apparatus(s);
      for(const f of [...s.forces,...s.parts])assert.ok(Number.isFinite(f.x)&&Number.isFinite(f.y),l.id);
      for(const r of s.readings)assert.ok(Number.isFinite(r.value)&&r.value>=0,l.id);
      if(s.equilibrium)sumZero(s.forces);
      if(s.graph==='split'){
        const sum=resultant(s.parts);
        const original=s.id==='wallBall'?s.forces[2]:s.forces[0];
        near(sum.x,original.x);near(sum.y,original.y);
      }
      if(g.h)assert.ok(g.h.x>=-1&&g.h.x<=441&&g.h.y>=-1&&g.h.y<=285,l.id+' drag handle in canvas');
      for(const stroke of construction(s).strokes){
        for(const p of [stroke.a,stroke.b]){
          const q=cache.project(p);
          assert.ok(q.x>0&&q.x<440&&q.y>0&&q.y<284,l.id+' force diagram in frame');
        }
      }
      if(l.id==='movingRamp'){
        const signedDistance=((g.body.x-g.tip.x)*.75-(g.body.y-g.tip.y))/1.25;
        near(signedDistance,14);near(Math.hypot(g.body.x-g.a.x,g.body.y-g.a.y),151);
      }
      if(l.id==='vBoards'){
        for(const angle of [s.leftAngle,s.rightAngle]){
          const dx=g.body.x-g.base.x,dy=g.base.y-g.body.y;
          near(Math.abs(dx*sin(angle)-dy*cos(angle)),g.radius);
        }
      }
      if(l.id==='pulleyRod'){
        near(Math.hypot(g.a.x-g.body.x,g.a.y-g.body.y)+Math.hypot(g.a.x-g.hand.x,g.a.y-g.hand.y),305);
        near(g.hand.y,163);
      }
      if(l.id==='spaceLamp'){
        for(const coord of ['x','y','z'])near(s.vectors3d.reduce((sum,f)=>sum+f[coord],0),coord==='z'?30:0);
      }
      if(l.id==='concurrent'){
        const pts=rodPoints(m),torque=s.forces.reduce((sum,f,i)=>sum+pts[i].x*f.y+pts[i].y*f.x,0);
        near(torque,0);
      }
      states++;
    }
    tested++;
  }
}
near(mag(solve('breakKnot',30),0),50);
near(mag(solve('breakKnot',30),1),30);
near(length(resultant(solve('resultant',180).parts)),8);
near(length(resultant(solve('resultant',0).parts)),12);
near(length(solve('knownPart',240).parts[1]),300);
near(length(solve('tow',45).parts[0]),100*Math.cos(rad(30)));
near(length(solve('tow',45).parts[1]),50);
near(mag(solve('wallBall',45),0),40*Math.sqrt(2));
near(mag(solve('wallBall',45),1),40);
near(mag(solve('uniform',4),0),2500+1500*cos(30));
near(mag(solve('connected',30,0),0),20/cos(30));
near(mag(solve('connected',30,1),0),Math.hypot(10,20*Math.tan(rad(30))));
near(mag(solve('minPull',criticalAngle),1),3);
near(mag(solve('minPull',0),1),3.75);
near(mag(solve('minPull',criticalAngle),0),4);
near(solve('tiltLimit',criticalAngle).f,0.75*solve('tiltLimit',criticalAngle).n);
near(mag(solve('movingRamp',45),0),0);
near(mag(solve('movingRamp',45),1),100);
for(const m of [0,1]){
  const last=solve('vBoards',m?90:60,m);
  near(mag(last,m?0:1),30);near(mag(last,m?1:0),0);
}
let previous=solve('movingRamp',0),previousRod=solve('pulleyRod',8);
for(let i=1;i<=100;i++){
  const s=solve('movingRamp',45*i/100),r=solve('pulleyRod',8+70*i/100);
  assert.ok(mag(s,1)>mag(previous,1)&&mag(s,0)<mag(previous,0));
  near(mag(r,0),16);
  assert.ok(mag(r,1)<mag(previousRod,1));
  previous=s;previousRod=r;
}
console.log(`${lessons.length} lessons, ${tested} configurations, ${states} states; equilibrium, components, contacts, and critical values verified.`);
