import { colors, cos, sin, format } from './vector-math.js';
import { point as P, add, line, poly, disc, rect, gradient, textAt, drawCenteredForces, placeLabels,
  handle, anchor, cord, floor, ball, softGrid } from './drawing.js';

export const extraLessons = [
  {
    id:'wedgeRange',chapter:3,title:'推力多大，斜面才站得住？',source:'讲义变式 4-5',method:'整体与隔离 · 静摩擦范围',
    question:'把球和斜面圈在一起。手向右推得更用力时，地面的摩擦力会怎样变？',
    control:'向右的推力',range:[58,102,70,'N'],modes:['球和斜面整体','只看小球'],
    action:'拖左侧推柄或调节滑块。看推力 F 接近、达到、超过 80 N 时，地面摩擦力 f 怎样变化。再选“只看小球”比较。',
    steps:['球重 60 N。斜面向右上推球，竖直分量是球重。按题给 cos 53° = 0.6，斜面推球 100 N，墙向左推球 80 N。',
      '一起圈住 5 kg 的斜面和 6 kg 的球。取 g = 10 m/s²，地面托住 110 N。题设最大静摩擦力等于 0.2 × 110 N = 22 N。',
      '约定向右为正。水平方向 F + f − 80 N = 0。把 f = 80 N − F 放进 −22 N ≤ f ≤ 22 N，得 58 N ≤ F ≤ 102 N。'],
    quiz:['手向右推 90 N，整体还静止。地面怎样作用？','摩擦力向左 10 N','摩擦力向右 22 N',0,'墙向左推 80 N，地面还要向左补 10 N。']
  },
  {
    id:'clothesline',chapter:4,title:'一根晾衣绳，两边一样紧',source:'讲义变式 5-2 · 教学取值',method:'解析法 · 同绳等张力',
    question:'衣架挂在能自由滑动的光滑挂钩处。把两根杆分开，或让风从左边吹来，会发生什么？',
    control:'两杆间距',range:[1,2.6,1.8,'m'],modes:['把右杆移远','向右吹风'],ranges:{1:[0,8,3,'N']},controls:{1:'水平风力'},
    action:'无风时抓住右杆的绳扣向右拖。换到“向右吹风”，用滑块调风力，观察挂钩移位和左右两段绳的读数。',
    steps:['教学取绳长 3 m，衣服、衣架和挂钩共重 20 N。两端等高，同一条轻绳绕过光滑挂钩，两侧张力总是相等。',
      '无风时两侧对称，绳与竖直方向的夹角都是 θ。两根绳的竖直分量相加托住衣服，2T cos θ = G。两杆拉开后 θ 增大，T 增大。',
      '有风时，挂钩移到新的平衡位置。两段绳依然等张力，但方向不再对称。绳力的合力要同时抵消重力和风力，大小是 √(G² + F风²)。'],
    quiz:['水平风吹来，衣服在新位置静止。两段绳的合力怎样变？','变大','仍等于重力',0,'两段绳还要一起抵消向右的风力。']
  },
  {
    id:'turnStop',chapter:4,title:'慢慢放平挡板，谁最后托住球？',source:'讲义变式 6-4 · 教学取值',method:'图解法 · 单个接触力减至零',
    question:'从竖直开始，把挡板慢慢向左放平。板和斜面都光滑，哪一处最后刚好不用推球？',
    control:'挡板从竖直转过',range:[0,90,0,'°'],
    action:'抓住左侧挡板上端向左下方转。停在 30° 和 90°，比较两根支持力箭头。',
    steps:['教学取球重 20 N、固定坡角 30°。从球心向上画出两块板给球的支持力，各自垂直于对应板面；重力从球心竖直向下。',
      '坡面固定，坡力方向固定。挡板转动时，板力方向跟着变。在力三角形中，板力垂直于坡力时边长最短。此时挡板和斜面垂直，转角是 30°。',
      '挡板水平时能独自托住全部球重，坡力降到零。球与斜面几何上刚好接触，接触力也可以恰好为零。'],
    quiz:['挡板放到水平，刚好降为零的是哪个力？','斜面对球的支持力','挡板对球的支持力',0,'挡板的力已经竖直向上，大小恰好等于球重。']
  }
];

const force=(name,symbol,x,y,color)=>({name,symbol,x,y,color});
const weight=w=>force('重力','G',0,-w,colors.weight);
const reading=(name,value,unit='N')=>({name,value,unit});
const magnitude=f=>Math.hypot(f.x,f.y);
const onCircle=(p,r,degrees)=>add(p,r*cos(degrees),-r*sin(degrees));
const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);

function lineGeometry(s) {
  const span=(s.mode?1.8:s.v)*85, a=127.5, halfSpan=span/2;
  const b2=a*a-halfSpan*halfSpan, wind=s.mode?s.v:0, G=20;
  // The two fixed ends are foci of the constant-length ellipse. Its normal
  // at the hook is parallel to the resultant of gravity and the applied wind.
  const q=Math.sqrt(a*a*wind*wind+b2*G*G);
  const left=P(77,46),right=add(left,span,0);
  const hook=add(left,halfSpan+a*a*wind/q,b2*G/q);
  const lean=Math.atan2(wind,G);
  const body=add(hook,38*Math.sin(lean),38*Math.cos(lean));
  return {body,left,right,h:s.mode?null:right,hook,lean};
}

export function solveExtra(s) {
  const {id,v,mode}=s;
  if(id==='wedgeRange'){
    const friction=80-v;
    const wholeSystem=mode===0;
    s.forces=wholeSystem?[
      force('手的推力','F',v,0,colors.other),force('地面支持力','N地',0,110,colors.support),
      force('墙推球','N墙',-80,0,colors.pull),weight(110),force('地面静摩擦力','f',friction,0,colors.opposing)
    ]:[
      force('斜面推球','N坡',80,60,colors.support),force('墙推球','N墙',-80,0,colors.pull),weight(60)
    ];
    s.note=wholeSystem?(Math.abs(friction)<1e-8?'推力和墙的水平作用力都是 80 N，方向相反。地面静摩擦力为零，图中 f 箭头消失。':
      '地面静摩擦力向'+(friction>0?'右':'左')+'，大小 '+format(Math.abs(friction),1)+' N。'+(Math.abs(friction)>=22-1e-8?'已经达到静摩擦上限。':'还没达到 22 N 的静摩擦上限。')):
      '手对斜面的推力是 '+format(v,2)+' N。小球静止，坡角和球重固定，所以坡推球的力保持 100 N，墙推球的力保持 80 N。选“球和斜面整体”看地面摩擦力换向。';
    s.readings=s.forces.map(f=>reading(f.name,magnitude(f)));
  }else if(id==='clothesline'){
    const g=lineGeometry(s), wind=mode?v:0;
    const unit=p=>({x:(p.x-g.hook.x)/distance(p,g.hook),y:(g.hook.y-p.y)/distance(p,g.hook)});
    const u=unit(g.left),w=unit(g.right),T=20/(u.y+w.y);
    s.forces=[force('左绳拉力','T左',T*u.x,T*u.y,colors.pull),force('右绳拉力','T右',T*w.x,T*w.y,colors.support),weight(20)];
    if(mode)s.forces.push(force('风力','F风',wind,0,colors.other));
    s.readings=[reading('左绳拉力',T),reading('右绳拉力',T),reading('两绳合力',Math.hypot(20,wind))];
    s.note=mode?'挂钩可以在绳上滑，两段绳一起托住衣架并抵住风。':
      '衣架和衣服重量固定。两边绳子越平，每边张力越大，两绳合力保持 20 N。';
  }else if(id==='turnStop'){
    const beta=90+v,alpha=30,den=sin(beta-alpha);
    const board=20*sin(alpha)/den, ramp=v===90?0:20*sin(beta)/den;
    s.forces=[force('挡板推球','N板',board*sin(beta),-board*cos(beta),colors.pull),
      force('斜面推球','N坡',-ramp*sin(alpha),ramp*cos(alpha),colors.support),weight(20)];
    s.note=v>=90-1e-7?'水平挡板独自托住 20 N 的球，斜面的支持力刚好为零。':Math.abs(v-30)<.3?'两板垂直，挡板推球的力达到最小值 10 N。':
      '绿色坡力方向不变。挡板每转一点，蓝色板力都沿新的板面法线。';
    s.readings=s.forces.map(f=>reading(f.name,magnitude(f)));
  }else return false;
  return true;
}

export function extraGeometry(s){
  if(s.id==='clothesline')return lineGeometry(s);
  if(s.id==='wedgeRange'){
    const r=19, wall=278, footY=228, tip=P(145,77);
    const ballCentre=P(wall-r,tip.y+(wall-r-tip.x)*4/3-r/.6);
    const wedgeCentre=P(145+(footY-tip.y)/4,footY-(footY-tip.y)/3);
    const centre=P((5*wedgeCentre.x+6*ballCentre.x)/11,(5*wedgeCentre.y+6*ballCentre.y)/11);
    const push=P(145,179), floorX=centre.x+(s.v*(footY-push.y)-80*(footY-ballCentre.y))/110;
    return {body:s.mode===0?centre:ballCentre,h:P(60+(s.v-58)*.94,push.y),tip,
      wedgeTip:P(145+(footY-tip.y)*.75,footY),ballCentre,wall,footY,centre,push,r,
      onWall:P(wall,ballCentre.y),onSlope:add(ballCentre,-r*.8,r*.6),onFloor:P(floorX,footY)};
  }
  if(s.id==='turnStop'){
    const beta=90+s.v,alpha=30,pivot=P(205,208),r=24;
    const body=onCircle(pivot,r/sin((beta-alpha)/2),(beta+alpha)/2);
    return {body,r,pivot,h:onCircle(pivot,140,beta),tip:onCircle(pivot,161,alpha),
      onBoard:add(body,-r*sin(beta),-r*cos(beta)),onSlope:add(body,r*sin(alpha),r*cos(alpha))};
  }
  return null;
}

function stageWedge(ctx,points){
  const material=gradient(ctx,points[0],points[2],[[0,'#b4cdd8'],[.6,'#d9e6e9'],[1,'#a7c2cf']]);
  poly(ctx,points,material,'#648190',1.5);
}
function shirt(ctx,g){
  ctx.save();ctx.translate(g.hook.x,g.hook.y);ctx.rotate(-g.lean);
  line(ctx,P(0,0),P(0,10),'#526e7b',2);
  poly(ctx,[P(0,10),P(-21,23),P(21,23)],null,'#536e7b',1.75);
  poly(ctx,[P(-8,14),P(-18,18),P(-30,28),P(-22,37),P(-16,32),P(-16,59),P(16,59),P(16,32),P(22,37),P(30,28),P(18,18),P(8,14),P(5,19),P(-4,19)],'#f2b486','#ae754f',1.3);
  line(ctx,P(-13,55),P(13,55),'#ca8964',1);line(ctx,P(-18,22),P(-21,30),'#d39570',1);
  ctx.restore();
}
export function drawExtraScene(ctx,s,g,visible){
  let scale;
  if(!g||!['wedgeRange','clothesline','turnStop'].includes(s.id))return false;
  softGrid(ctx);
  if(s.id==='clothesline'){
    floor(ctx,48,354,239);
    for(const [pt,label,offset] of [[g.left,'A',-25],[g.right,'B',34]]){
      const post=add(pt,offset,-7);
      line(ctx,P(post.x,238),post,'#657d80',5);line(ctx,P(post.x-1,238),add(post,-1,0),'#a8bcb7',1.3);
      line(ctx,post,add(pt,0,-7),'#657d80',3.5);line(ctx,add(pt,0,-7),pt,'#657d80',2.2);
      line(ctx,add(post,0,20),add(pt,offset*.2,-7),'#819793',1.6);
      disc(ctx,pt,3.7,'#c0ceca','#536b73');
      textAt(ctx,label,pt.x-10,pt.y-13,'#425e70',12,'right',true);
    }
    cord(ctx,g.left,g.hook);cord(ctx,g.hook,g.right);shirt(ctx,g);
    if(!s.mode){
      line(ctx,g.left,add(g.left,0,48),'#819aa9',1,[3,4]);
      ctx.beginPath();ctx.arc(g.left.x,g.left.y,27,Math.atan2(g.hook.y-g.left.y,g.hook.x-g.left.x),Math.PI/2);
      ctx.lineWidth=1.1;ctx.strokeStyle='#9a763a';ctx.stroke();textAt(ctx,'θ',g.left.x+7,g.left.y+36,'#7b5e2e',11);
    }
    disc(ctx,g.hook,3.5,'#f1f9fc','#536e79',1.4);
    scale=1.6;
  }else if(s.id==='wedgeRange'){
    floor(ctx,58,334,g.footY);
    rect(ctx,g.wall,57,11,g.footY-57,1,'#b8cdd7','#6e899a');
    for(let y=67;y<g.footY-6;y+=12)line(ctx,P(g.wall+2,y),P(g.wall+9,y-5),'#8da4b0',1);
    stageWedge(ctx,[g.tip,g.wedgeTip,P(g.tip.x,g.footY)]);
    line(ctx,g.h,g.push,'#a98767',4);rect(ctx,g.push.x-3,g.push.y-6,3,12,1,'#8f7059');
    ball(ctx,g.ballCentre,g.r);textAt(ctx,'A',178,199,'#3a5463',13,'center',true);
    textAt(ctx,'B',g.ballCentre.x,g.ballCentre.y-28,'#3a5463',13,'center',true);
    scale=.74;
  }else{
    stageWedge(ctx,[g.pivot,g.tip,P(g.tip.x,g.pivot.y)]);
    line(ctx,g.pivot,g.h,'#536f7e',5);line(ctx,g.pivot,g.h,'#bcd0dc',2);
    ball(ctx,g.body,g.r);anchor(ctx,g.pivot,false);
    textAt(ctx,'O',g.pivot.x-6,g.pivot.y+16,'#465d70',12,'center',true);
    textAt(ctx,'30°',g.pivot.x+44,g.pivot.y-9,'#496273',11);
    scale=3.9;
  }
  if(visible){
    const labels=[];drawCenteredForces(ctx,g.body,s.forces,scale,labels);placeLabels(ctx,labels);
  }
  if(g.h)handle(ctx,g.h);
  return true;
}

export function extraWorked(s){
  if(s.id==='clothesline')return s.mode?'固定杆距 1.8 m。两绳合力 = √(20² + '+format(s.v)+'²) N = '+format(Math.hypot(20,s.v),2)+' N。':
    'sin θ = 杆距 / 总绳长 = '+format(s.v,2)+' / 3。T = 20 / (2 cos θ) = '+format(magnitude(s.forces[0]),2)+' N。';
  if(s.id==='wedgeRange')return s.mode===0?'取向右为正，f = 80 N − '+format(s.v,2)+' N = '+format(80-s.v,2)+' N。由 |f| ≤ 22 N 得 58 N ≤ F ≤ 102 N。':
    'N坡 = 60 / 0.6 = 100 N。N墙 = N坡 × 0.8 = 80 N。';
  if(s.id==='turnStop')return '设转角为 φ、坡角为 30°。N板 = 20 sin 30° / cos(φ − 30°) = '+format(magnitude(s.forces[0]),2)+' N，N坡 = 20 cos φ / cos(φ − 30°) = '+format(magnitude(s.forces[1]),2)+' N。';
  return '';
}
