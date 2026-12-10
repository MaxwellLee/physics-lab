import assert from 'node:assert/strict';
import {configFor,stateAt,dots,countPoints,measurement,centeredVelocity,recordHand,extent,PRESETS} from '../model.js';
const close=(a,b,msg)=>assert.ok(Math.abs(a-b)<1e-8,`${msg||''}: ${a} ≠ ${b}`);
const c=configFor('accelerate',{duration:.4});
assert.deepEqual(countPoints(c).map(p=>Number((p.x*100).toFixed(2))),[0,2.5,6,10.5,16]);
close(centeredVelocity(c,1),.3,'B点速度');close(centeredVelocity(c,2),.4);close(centeredVelocity(c,3),.5);
assert.equal(dots(c).length,21);close(measurement(c,0,1).dt,.1);assert.equal(measurement(c,0,1).intervals,5);
close(measurement(c,0,2).dx,.06);close(measurement(c,0,2).average,.3);
assert.throws(()=>measurement(c,2,1));assert.throws(()=>configFor('accelerate',{a:NaN}));assert.throws(()=>configFor('brake',{a:1}));
const brake=configFor('brake',{v0:2,a:-1,duration:3});
close(stateAt(brake,1).v,1);close(stateAt(brake,2).v,0);close(stateAt(brake,3).x,2);close(stateAt(brake,3).a,0);
const turn=configFor('turn',{duration:3});close(stateAt(turn,1).v,0);close(stateAt(turn,1).a,-1);close(stateAt(turn,3).v,-2);close(stateAt(turn,3).x,-1.5);close(extent(turn).max,.5);
for(const key of Object.keys(PRESETS)){
 const p=configFor(key);for(const time of [0,p.duration/2,p.duration])assert.ok(Object.values(stateAt(p,time)).every(Number.isFinite),key);
 if(p.kind!=='hand'){
   // Independent numerical integration checks the x/v model across stop and reversal.
   const n=10000,dt=p.duration/n;let area=0;
   for(let i=0;i<n;i++)area+=stateAt(p,(i+.5)*dt).v*dt;
   assert.ok(Math.abs(area-stateAt(p,p.duration).x)<1e-6,`velocity area ${key}`);
 }
}
const hand=configFor('hand');for(let i=0;i<10;i++)recordHand(hand,.5);close(hand.samples.at(-1).t,.2);close(hand.samples.at(-1).x,.095);close(stateAt(hand,4).x,.095);assert.equal(dots(hand).length,11);assert.throws(()=>recordHand(hand,NaN));
const copy=structuredClone(hand);recordHand(hand,1);assert.equal(copy.samples.length,11);
close(stateAt(configFor('hand',{samples:[{t:0,x:0,v:0,a:0},{t:.02,x:.005,v:.5,a:25}]}),.01).x,.00125,'hand partial-step integral');
assert.throws(()=>configFor('hand',{samples:[]}));assert.throws(()=>configFor('hand',{samples:[{t:0,x:NaN,v:0,a:0}]}));
assert.equal(configFor('brake',{kind:'constant'}).kind,'brake');
const variable=configFor('variable');assert.notEqual(centeredVelocity(variable,2),stateAt(variable,.2).v);
console.log('PASS motion model: paper timing / positions / central velocity / signs / braking / reversal / area / hand recording / validation');
