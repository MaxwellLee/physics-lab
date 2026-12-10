// All distances are metres, time seconds. Drawing never alters this model.
export const FREQUENCY = 50;
export const DT = 1 / FREQUENCY;
export const PRESETS = {
  accelerate: {name:'向右匀加速', v0:.2, a:1, duration:1.2, kind:'constant'},
  uniform: {name:'向右匀速', v0:.8, a:0, duration:1.2, kind:'constant'},
  brake: {name:'刹车后停住', v0:1.2, a:-1, duration:2, kind:'brake'},
  turn: {name:'先减速再反向', v0:1, a:-1, duration:2.4, kind:'constant'},
  variable: {name:'越来越快，但并非匀加速', v0:.2, a:.2, jerk:.8, duration:1.6, kind:'variable'},
  apparatus: {name:'槽码牵引装置', v0:0, a:.4, duration:1.6, kind:'apparatus'},
  hand: {name:'手拉纸带', v0:0, a:0, duration:4, kind:'hand', samples:[{t:0,x:0,v:0,a:0}]}
};
export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
export function configFor(preset='accelerate', values={}) {
  if (!PRESETS[preset]) throw new Error('未知实验');
  const c = {...PRESETS[preset], preset};
  for(const key of ['v0','a','duration','samples'])if(values[key]!==undefined)c[key]=values[key];
  for (const key of ['v0','a','duration']) if (!Number.isFinite(c[key])) throw new Error('参数必须是有限数值');
  c.v0 = clamp(c.v0, -2, 2); c.a = clamp(c.a, -2, 2); c.duration = clamp(c.duration, .4, 8);
  if(c.kind==='brake' && !(c.v0>0 && c.a<0)) throw new Error('刹车模型需要向右的初速度和向左的加速度');
  if(c.kind==='apparatus') {c.v0=0;c.a=.4;c.duration=1.6;}
  if(c.kind==='hand') {
    if(!Array.isArray(c.samples)||!c.samples.length||c.samples.length>402||c.samples.some((p,i)=>!['t','x','v','a'].every(k=>Number.isFinite(p[k]))||Math.abs(p.t-i*DT)>1e-6||p.v<0||p.v>1.5||p.t>c.duration+1e-6))throw new Error('手拉记录无效');
    c.samples=structuredClone(c.samples);
  }
  return c;
}
export function stateAt(c, time) {
  const t=clamp(time,0,c.duration);
  if(c.kind==='hand') {
    const data=c.samples, i=Math.min(Math.floor(t/DT+1e-8), data.length-1);
    const left=data[i],right=data[Math.min(i+1,data.length-1)];
    const h=right.t-left.t,d=clamp(t-left.t,0,h),a=h?(right.v-left.v)/h:left.a;
    return {t,x:left.x+left.v*d+.5*a*d*d,v:left.v+a*d,a};
  }
  const stopped=c.kind==='brake' && t>=-c.v0/c.a;
  const u=stopped ? -c.v0/c.a : t;
  const j=c.kind==='variable'?c.jerk:0;
  return {t,x:c.v0*u+.5*c.a*u*u+j*u*u*u/6,v:stopped?0:c.v0+c.a*u+.5*j*u*u,a:stopped?0:c.a+j*u};
}
export function recordHand(c, speed) {
  if(!Number.isFinite(speed)) throw new Error('拉动速度无效');
  const prev=c.samples.at(-1),t=Number((prev.t+DT).toFixed(8));
  if(t>c.duration+1e-8) return;
  const v=clamp(speed,0,1.5);
  c.samples.push({t,x:prev.x+(prev.v+v)*DT/2,v,a:(v-prev.v)/DT});
}
export function dots(c,until=c.duration) {
  const end=c.kind==='hand'?Math.min(until,c.samples.at(-1).t):until;
  return Array.from({length:Math.floor(clamp(end,0,c.duration)/DT+1e-7)+1},(_,i)=>({...stateAt(c,i*DT),index:i}));
}
export function countPoints(c,group=5,until=c.duration) {
  if(!Number.isInteger(group)||group<1) throw new Error('取点间隔无效');
  return dots(c,until).filter(p=>p.index%group===0).map((p,i,all)=>({...p,n:i,delta:i?p.x-all[i-1].x:null}));
}
export function measurement(c,from,to,group=5) {
  if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<=from) throw new Error('请选择先后两个不同计数点');
  const p=countPoints(c,group); if(!p[to])throw new Error('点超出记录范围');
  const dt=p[to].t-p[from].t,dx=p[to].x-p[from].x;
  return {dt,dx,average:dx/dt,midTime:(p[to].t+p[from].t)/2,intervals:p[to].index-p[from].index};
}
export function centeredVelocity(c,index,group=5) {
  const p=countPoints(c,group); if(index<=0||index>=p.length-1)return null;
  return measurement(c,index-1,index+1,group).average;
}
export function extent(c) {
  const p=dots(c);return {min:Math.min(0,...p.map(s=>s.x)),max:Math.max(.1,...p.map(s=>s.x))};
}
export function graphSamples(c,n=160) {
  const end=c.kind==='hand'?c.samples.at(-1).t:c.duration;
  return Array.from({length:n+1},(_,i)=>stateAt(c,end*i/n));
}
