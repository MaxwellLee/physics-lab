import { colors, format } from './vector-math.js';
import { point as P, add, line, disc, poly, anchor, cord, softGrid, textAt, vector, placeLabels, handle, floor, linkRing } from './drawing.js';

export const textbookLessons=[
  {id:'removeForce',chapter:3,title:'撤去一个力，剩下的力向哪边？',source:'教材第 79 页 · 第 1 题改编',method:'平衡力与合力',
   question:'小环原先正好平衡。撤掉向右的 8 N，另外四个力会把它往哪边拉？',
   control:'从第一股拉力中撤去',range:[0,8,0,'N'],
   action:'抓住最右侧的绳端向左放松，或点“撤去整股拉力”。图中比较改变拉力那一瞬，各绳方向保持原样。',
   steps:['只看水平面里的五股拉力。让它们首尾相接，末端刚好回到起点。','把向右的 F₁ 拿走，其他四根箭头保持原样。它们还差一根向右的 F₁ 才能闭合。','因此这四个力的合力向左，和原来 F₁ 等大。只撤去一部分时，五力的合力也恰好抵消被撤去的那部分。'],
   quiz:['完全撤去 F₁ 后，其余四股力的合力是？','向右 8 N','向左 8 N','零',1,'原来五力合起来是零，撤去向右的 8 N，就剩下向左的 8 N。']},
  {id:'slideHeight',chapter:3,title:'滑梯多高，孩子能匀速滑下？',source:'教材第 77 页 · 例题 1',method:'沿斜面正交分解',
   question:'滑梯的水平跨度是 6 m，动摩擦因数是 0.4。已经在下滑的孩子，在哪个高度能保持原速？',
   control:'滑梯高度',range:[0.6,4.2,1.2,'m'],
   action:'拖滑梯高端的圆柄调高度，看沿坡向下的重力分量什么时候刚好抵住摩擦。',
   steps:['圈住正在下滑的孩子。重力竖直向下，滑板垂直板面托住孩子，滑动摩擦力沿板向上。','把重力拆成沿坡和垂直坡面两份。匀速时，沿坡的 G sin θ 和摩擦力 μG cos θ 等大。','两边除以 G cos θ，得到 tan θ = μ。坡高除以水平跨度也是 tan θ，所以 h = 0.4 × 6 m = 2.4 m。'],
   quiz:['在 2.4 m 高的滑道上，已经下滑的孩子受到的合力多大？','等于重力','零',1,'沿坡的两份力相互抵消，垂直坡面的两份力也相互抵消。']}
];

const force=(name,symbol,x,y,color)=>({name,symbol,x,y,color});
const reading=(name,value,unit='N')=>({name,value,unit});
export function solveTextbook(s){
  if(s.id==='removeForce'){
    const forces=[[8-s.v,0],[-5,4],[1,5],[-6,-4],[2,-5]];
    const inks=[colors.other,colors.support,colors.weight,colors.pull,colors.opposing];
    s.forces=forces.map(([x,y],i)=>force('拉力 '+(i+1),['F₁','F₂','F₃','F₄','F₅'][i],x,y,inks[i]));
    s.total=force('当前合力','F合',-s.v,0,colors.sum);
    s.readings=[reading('右绳剩余拉力',8-s.v),reading('其余四力合力',8),reading('当前合力',s.v)];
    s.note=s.v===0?'五股拉力首尾相接，回到起点。':'其他四股拉力合起来始终向左 8 N。此刻全部拉力的合力向左 '+format(s.v,2)+' N。';
    s.equilibrium=s.v===0;
  }else if(s.id==='slideHeight'){
    const len=Math.hypot(6,s.v),c=6/len,t=s.v/len,n=100*c,f=.4*n;
    s.forces=[force('支持力','N',-n*t,n*c,colors.support),force('滑动摩擦力','f',f*c,f*t,colors.opposing),force('重力','G',0,-100,colors.weight)];
    const along=100*t-f;
    s.total=force('当前合力','F合',-along*c,-along*t,colors.sum);
    s.equilibrium=Math.abs(along)<1e-7;
    s.readings=[reading('沿坡向下的重力分量',100*t),reading('沿坡向上的摩擦力',f),reading('合力大小',Math.abs(along))];
    s.note=s.equilibrium?'高度 2.4 m，正在下滑的孩子匀速。':along>0?'合力沿坡向下，孩子下滑时加速。':'合力沿坡向上，孩子下滑时减速。';
  }else return false;
  s.graph='chain';
  return true;
}

export function textbookGeometry(s){
  if(s.id==='removeForce')return {body:P(195,140),h:P(350-5*s.v,140),ropeStart:P(195,140)};
  if(s.id==='slideHeight'){
    const base=P(60,217),h=P(337,217-277*s.v/6),contact=P(187,217-127*s.v/6);
    return {base,h,contact,body:add(contact,0,-16)};
  }
  return null;
}

export function drawTextbook(ctx,s,g,visible){
  if(s.id!=='removeForce'&&s.id!=='slideHeight')return false;
  softGrid(ctx);
  const {body,h}=g, labels=[];
  if(s.id==='removeForce'){
    s.forces.forEach((f,i)=>{
      const l=Math.hypot(f.x,f.y);
      const end=i?add(body,110*f.x/l,-110*f.y/l):h;
      if(i||l>0)cord(ctx,body,end);
      if(i)anchor(ctx,end,false);
    });
    linkRing(ctx,body,7);
    if(visible)s.forces.forEach(f=>vector(ctx,body,f,10,labels));
    handle(ctx,h);
  }else{
    const {base,contact}=g, a=Math.atan2(s.v,6);
    floor(ctx,38,368,222);
    for(const x of [321,340])line(ctx,P(x,h.y+5),P(x,221),'#54788c',3);
    for(let y=h.y+21;y<217;y+=17)line(ctx,P(321,y),P(340,y),'#678899',3);
    poly(ctx,[base,h,add(h,0,6),add(base,0,6)],'#8ab7cc','#446e84');
    line(ctx,base,h,'#327f99',3);
    ctx.save();ctx.translate(contact.x,contact.y);ctx.rotate(-a);
    line(ctx,P(2,-13),P(-9,-5),'#355775',7);line(ctx,P(-9,-5),P(-17,-2),'#344e64',4);
    line(ctx,P(2,-11),P(4,-24),'#bc5a32',11);disc(ctx,P(4,-35),7,'#dba880','#936c50');
    line(ctx,P(4,-39),P(1,-40),'#63473e',5);line(ctx,P(4,-22),P(-8,-15),'#b07653',3);
    ctx.restore();
    textAt(ctx,'6 m',198,242,'#466279',14,'center');
    textAt(ctx,format(s.v,2)+' m',355,(h.y+217)/2,'#466279',14);
    if(visible)s.forces.forEach((f,i)=>vector(ctx,i===2?body:contact,f,.72,labels));
    handle(ctx,h);
  }
  placeLabels(ctx,labels);return true;
}
