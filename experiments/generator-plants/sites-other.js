const p = (id, name, role, detail) => ({ id, name, role, detail });
const s = (label, url) => ({ label, url });
const color = {
  concrete: 0xc4c5bb, white: 0xe4e4d9, steel: 0x677e86, dark: 0x354b52,
  blue: 0x4a7e9a, glass: 0x456d7e, bronze: 0xc39155, pipe: 0xa4b4b1,
  hot: 0xc7814f, cool: 0x559db0, grass: 0x91a376, sea: 0x69a8b5
};
const exportPart = p('export','主变与并网出口','将电能送入电网','发电机输出交流电，经主变压器升压后并网。打开电网视图，可以继续追踪输电、变电和用户侧的用电过程。');

function group(k, parent, position, moving = false) {
  const g = new k.THREE.Group();
  g.position.set(...position);
  g.userData.moving = moving;
  parent.add(g);
  return g;
}

function foundation(k, top, wells=false) {
  const strips=wells?[[ -1.16,5.68,false ],[2.84,2.32,true]]:[[0,8,false]];
  for(const [z,depth,open] of strips){
    const block=group(k,k.root,[0,0,0]);
    if(open)k.shell(block);
    k.box(block,[0,-.23,z],[14,.29,depth],0x899b98);
    k.box(block,[0,-.065,z],[14,.13,depth],top);
  }
}

function pipe(k, g, points, shade=color.pipe, radius=.085) {
  for(let i=1;i<points.length;i++) k.rod(g,points[i-1],points[i],radius,shade);
}

// Face +Z with a band of windows and raised seams; leave one bay open when cutaway is requested.
function hall(k, g, x, z, w, h, d, roof=color.blue, open=false) {
  const panel=color.white, side=.09;
  k.box(g,[x,.08,z],[w+.15,.16,d+.12],color.concrete);
  g=k.shell(group(k,g,[0,0,0]));
  k.box(g,[x,h/2,z-d/2],[w,h,side],panel);
  for(const dir of [-1,1]) k.box(g,[x+dir*w/2,h/2,z],[side,h,d],panel);
  {
    k.box(g,[x,h/2,z+d/2],[w,h,side],panel);
    k.box(g,[x,h*.63,z+d/2+.055],[w*.87,h*.19,.035],color.glass);
  }
  const bays=Math.max(3,Math.ceil(w/.55));
  for(let i=0;i<=bays;i++){
    const bx=x-w/2+i*w/bays;
    k.box(g,[bx,h/2,z+d/2+.082],[open?.055:.034,h,.055],color.steel);
  }
  for(const dir of [-1,1]) {
    // The entire roof is present in both viewing modes.
    const slope=0.18;
    const sheet=k.box(g,[x,h+.13,z+dir*d*.25],[w+.2,.08,d/2+.13],roof);
    sheet.rotation.x=dir*slope;
  }
  k.box(g,[x,h+.02,z+d*.5],[w+.12,.075,.095],roof);
  k.box(g,[x+w/2+.06,h*.59,z],[.035,h*.21,d*.81],color.glass);
}

function machine(k,g,x,y,z,len,r,shade) {
  const drum=k.cyl(g,[x,y,z],r,r,len,shade,20);
  drum.rotation.z=Math.PI/2;
  for(let i=0;i<7;i++){
    const fin=k.cyl(g,[x+(i-3)*len*.125,y,z],r*1.07,r*1.07,.035,color.pipe,20);
    fin.rotation.z=Math.PI/2;
  }
  k.box(g,[x,y-r-.055,z],[len,.11,r*2.18],color.steel);
}

// All rotor and stator assemblies share the shaft centre used by the exterior casing.
function rotor(k,g,x,y,z,len,r,kind) {
  const wheel=group(k,g,[x,y,z],true);
  const drum=k.cyl(wheel,[0,0,0],r*.30,r*.30,len,0x7b8581,16);
  drum.rotation.z=Math.PI/2;
  if(kind==='generator'){
    for(const sign of [-1,1])k.box(wheel,[0,sign*r*.31,0],[len*.91,r*.25,r*.28],sign>0?0xaf6346:0x397fa1);
    for(let n=0;n<9;n++){
      const a=n*Math.PI/7+2.19;
      k.rod(g,[x-len*.45,y+r*.84*Math.cos(a),z+r*.84*Math.sin(a)],
        [x+len*.45,y+r*.84*Math.cos(a),z+r*.84*Math.sin(a)],.047,0xae7c45);
    }
  }else{
    for(let j=0;j<3;j++){
      const dx=len*(j-1)*.33,rr=r*(.67+.15*j);
      for(let n=0;n<8;n++){
        const a=n*Math.PI/4+j*.21;
        const vane=k.box(wheel,[dx,rr*.61*Math.cos(a),rr*.61*Math.sin(a)],[len*.18,rr*.69,rr*.18],kind==='compressor'?0x7099a8:0xce9750);
        vane.rotation.set(a,.23,.09);
      }
    }
  }
  k.animate(a=>wheel.rotation.x=a);
}
function windowMachine(k,g,x,y,z,len,r,tint,kind) {
  const skin=k.shell(group(k,g,[0,0,0]));
  machine(k,skin,x,y,z,len,r,tint);
  rotor(k,k.inside(group(k,g,[0,0,0])),x,y,z,len,r,kind);
}
function shaft(k,g,x,y,z,len,r=.075) {
  k.rod(g,[x-len/2,y,z],[x+len/2,y,z],r,color.bronze);
}

function marker(k,g,points,tint,phase=0) {
  const motion=group(k,g,[0,0,0],true), vec=points.map(a=>new k.THREE.Vector3(...a));
  const segments=vec.slice(1).map((v,i)=>v.distanceTo(vec[i]));
  const length=segments.reduce((a,b)=>a+b,0);
  const arrow=k.cyl(motion,[0,0,0],0,.13,.27,tint,6);
  const axis=new k.THREE.Vector3(0,1,0), dir=new k.THREE.Vector3();
  k.animate(angle=>{
    let distance=(((angle/(Math.PI*2)+phase)%1+1)%1)*length, i=0;
    while(i<segments.length-1 && distance>segments[i])distance-=segments[i++];
    motion.position.lerpVectors(vec[i],vec[i+1],distance/segments[i]);
    arrow.quaternion.setFromUnitVectors(axis,dir.subVectors(vec[i+1],vec[i]).normalize());
  });
}

function transformer(k,x,z) {
  const g=k.part('export',[x,1.03,z]);
  k.box(g,[x,.09,z],[2.0,.18,1.35],color.concrete);
  k.box(g,[x,.52,z],[1.12,.68,.68],0x74928a);
  for(let i=0;i<8;i++)k.box(g,[x-.46+i*.13,.49,z+.41],[.05,.55,.15],0x4c6865);
  for(let i=-1;i<=1;i++){
    const cx=x+i*.34;
    k.cyl(g,[cx,1.05,z],.055,.08,.42,color.steel);
    for(let j=0;j<4;j++)k.cyl(g,[cx,.88+j*.085,z],.095,.075,.045,0x947453);
  }
  k.cyl(g,[x-.9,.79,z],.18,.18,.85,0x81998e);
}

function ridge(k,x,z,w,h,d,snow) {
  // A faceted Himalayan landform; keep the front face low so the pipework remains readable.
  const tints=[0x7d8277,0x8b8d80,0x777c71,0x989787,0x969689];
  const valleys=[.15,-.10,.16,-.08,.12,-.13,.08];
  const rim=[], shoulder=[];
  for(let i=0;i<7;i++){
    const a=-2*Math.PI*i/7, r=1+valleys[i];
    rim.push([Math.cos(a)*w*r,0,Math.sin(a)*d*r]);
    shoulder.push([Math.cos(a)*w*.34+.22,h*(.64+valleys[i]),Math.sin(a)*d*.35]);
  }
  const tip=[w*.08,h,-d*.05];
  for(let i=0;i<7;i++){
    const n=(i+1)%7;
    const face=(arr,tint)=>{
      const geom=new k.THREE.BufferGeometry();
      geom.setAttribute('position',new k.THREE.Float32BufferAttribute(arr.flat(),3));
      geom.computeVertexNormals();k.mesh(k.root,geom,tint,[x,0,z]);
    };
    face([rim[i],rim[n],shoulder[i],rim[n],shoulder[n],shoulder[i]],tints[i%5]);
    face([shoulder[i],shoulder[n],tip],snow?(i%2?0xcbd8d8:0xe5e9e5):tints[n%5]);
  }
}

function makeGeothermal(k) {
  foundation(k,0xb6b296,true);
  ridge(k,-4.20,-2.60,2.65,2.31,1.3,true);
  ridge(k,-.78,-2.74,2.52,2.95,1.20,true);
  ridge(k,2.12,-2.81,2.35,2.02,1.15,false);
  ridge(k,4.85,-2.62,2.06,1.65,1.24,false);
  // Cross-section placed directly beneath both teaching wells.
  const slab=k.shell(group(k,k.root,[0,0,0]));
  for(const [i,tint] of [0xb6aa89,0x9b8b78,0xb38b70,0xaa725c].entries())
    k.box(slab,[0,-.31-i*.25,2.85],[13.98,.25,2.27],tint);
  const well=k.part('well',[-5.6,.64,2.85]), back=k.part('reinjection',[4.6,.63,2.85]);
  const wells=[{g:well,x:-5.6,shade:color.hot,sign:1},{g:back,x:4.6,shade:color.cool,sign:-1}];
  for(const {g,x,shade,sign} of wells){
    k.box(g,[x,.11,2.85],[1.03,.22,.76],color.concrete);
    k.cyl(g,[x,.6,2.85],.16,.19,.85,color.steel,16);
    for(const y of [.27,.52,.83])k.cyl(g,[x,y,2.85],.23,.23,.07,shade);
    const bore=k.inside(group(k,g,[0,0,0]));
    pipe(k,bore,[[x,-1.12,2.85],[x,.47,2.85]],shade);
    marker(k,bore,sign>0?[[x,-1.08,2.85],[x,.37,2.85]]:[[x,.37,2.85],[x,-1.08,2.85]],shade);
  }
  const sep=k.part('separator',[-3.80,1.25,1.04]);
  k.shell(k.cyl(sep,[-3.8,1,1.04],.47,.47,1.52,color.pipe));
  const split=k.inside(group(k,sep,[0,0,0]));
  k.cyl(split,[-3.8,.67,1.04],.36,.33,.66,0x658f91);
  marker(k,split,[[-3.8,.92,1.04],[-3.8,1.94,1.04]],0xf4cd83);
  k.cyl(sep,[-3.8,1.92,1.04],.21,.47,.33,color.pipe);
  k.cyl(sep,[-3.8,.22,1.04],.47,.23,.32,color.steel);
  pipe(k,sep,[[-5.6,.85,2.85],[-5.6,.85,1.04],[-4.18,.85,1.04]],color.hot,.13);
  const drums=k.part('flash',[-1.55,1.7,.6]);
  for(const [x,h] of [[-2.08,1.62],[-.85,1.32]]){
    k.shell(k.cyl(drums,[x,h*.5,.60],.35,.38,h,color.pipe));
    const flash=k.inside(group(k,drums,[0,0,0]));
    k.cyl(flash,[x,.35,.60],.27,.29,.38,0x5c9297);
    marker(k,flash,[[x,.54,.60],[x,h-.10,.60]],0xfcd98c);
    for(const y of [h*.33,h*.75])k.cyl(drums,[x,y,.60],.39,.39,.065,color.steel);
    k.cyl(drums,[x,h+.09,.60],.16,.35,.2,color.pipe);
  }
  pipe(k,drums,[[-3.8,2.03,1.04],[-3.8,2.21,.25],[-2.08,2.21,.25],[-2.08,1.72,.6]],color.bronze);
  pipe(k,drums,[[-3.8,.41,1.04],[-3.8,.41,.23],[-2.08,.41,.23],[-2.08,.51,.6]],color.hot);
  pipe(k,drums,[[-2.08,.32,.60],[-1.43,.32,.60],[-1.43,.78,.60],[-.85,.78,.60]],color.hot);
  const hallPart=k.part('turbine',[1.75,1.12,.33]);
  hall(k,hallPart,1.94,.30,3.50,1.58,1.7,0x6c8191,true);
  const generator=k.part('generator',[2.74,.62,.52]);
  windowMachine(k,hallPart,1.37,.62,.52,1.05,.36,color.bronze,'turbine');
  windowMachine(k,generator,2.74,.62,.52,1.12,.37,0x5a817d,'generator');
  shaft(k,hallPart,2.04,.62,.52,.58);
  for(const [x,h,offset] of [[-2.08,1.94,.09],[-.85,1.63,.28]])
    pipe(k,hallPart,[[x,h,.60],[x,h,1.29+offset],[.73,h,1.29+offset],[.73,.64,1.29+offset],[.93,.64,.68]],color.pipe);
  pipe(k,back,[[-.85,.32,.60],[-.85,.32,2.26],[4.6,.32,2.26],[4.6,.58,2.85]],color.cool,.09);
  marker(k,back,[[-.6,.44,2.26],[4.5,.44,2.26]],color.cool);
  transformer(k,5.16,.35);
}

function fuelPile(k,g,x,z,scale) {
  const l=k.mesh(g,new k.THREE.IcosahedronGeometry(1,0),0xb89753,[x,.35*scale,z]);
  l.scale.set(scale*1.02,.64*scale,.68*scale);
  for(let i=0;i<8;i++){
    const dx=(i%4-1.5)*.22*scale, zz=(i<4?1:-1)*.27*scale;
    k.rod(g,[x+dx-.18,.49*scale,z+zz],[x+dx+.12,.56*scale,z+zz+.04],.025,0xc6a573);
  }
}

function makeBiomass(k) {
  foundation(k,0xa9b989);
  const yard=k.part('fuel',[-4.35,.68,1.4]);
  k.box(yard,[-4.41,.08,1.2],[4.40,.16,3.62],0xb4ae90);
  for(const [x,z,r] of [[-5.7,2,1],[-4.2,1.98,1.07],[-3.2,1.18,.85],[-4.86,.85,1.0]])fuelPile(k,yard,x,z,r);
  // Open sides allow unloading beneath the two roof sheets.
  for(const x of [-6.34,-4.85,-3.33,-2.52]){
    for(const z of [-1.85,-.34]){
      k.box(yard,[x,.84,z],[.075,1.66,.075],color.steel);
      k.rod(yard,[x,1.64,z],[x,1.96,-1.1],.042,color.steel);
    }
  }
  for(const d of [-1,1]){
    const sheet=k.box(yard,[-4.43,1.82,-1.1+d*.43],[4.22,.065,.92],0x6e8986);
    k.shell(sheet).rotation.x=d*.34;
  }
  const feed=k.part('conveyor',[-1.57,1.16,1.23]);
  const beltStart=[-3.1,.4,1.33],beltEnd=[-.37,1.72,1.33];
  const tilt=Math.atan2(1.32,2.73);
  const belt=k.box(feed,[-1.735,1.06,1.33],[3.03,.11,.56],0x4a5550);
  belt.rotation.z=tilt;
  for(const z of [1,1.66]){
    k.rod(feed,[-3.1,.58,z],[-.37,1.90,z],.045,color.steel);
    for(let i=0;i<5;i++){
      const t=i/5,xx=-3.1+2.73*t,yy=.4+1.32*t;
      k.rod(feed,[xx,yy,z],[xx+.54,yy+.47,z],.025,color.steel);
      k.rod(feed,[xx,yy,z],[xx,yy+.19,z],.03,color.steel);
    }
  }
  for(let i=0;i<4;i++){
    const bundle=group(k,feed,[0,0,0],true);
    k.box(bundle,[0,0,0],[.27,.12,.27],0xb59661);
    k.animate(a=>{const t=((a/(2*Math.PI)+i/4)%1+1)%1;bundle.position.set(-3.1+2.73*t,.55+1.32*t,1.33);});
  }
  const boiler=k.part('boiler',[.42,2.05,.32]);
  hall(k,boiler,.67,-.02,2.47,3.01,2.56,0x728b97,true);
  k.shell(k.box(boiler,[.35,1.67,.1],[1.52,2.42,1.40],0xadb9b4));
  const firebox=k.inside(group(k,boiler,[0,0,0]));
  k.box(firebox,[.34,1.47,-.15],[1.29,1.67,.10],0x4e5a55);
  for(let i=0;i<7;i++)k.rod(firebox,[-.25+i*.2,.77,.89],[-.25+i*.2,2.22,.89],.041,0xc99256);
  pipe(k,firebox,[[-.25,2.22,.89],[.67,2.22,.89],[.67,2.89,.36]],color.bronze,.063);
  for(let i=0;i<5;i++){
    const flame=group(k,firebox,[-.12+i*.22,.92,1.02],true);
    k.cyl(flame,[0,.11,0],0,.14,.42,i%2?0xe9933e:0xe4b35b,6);
    k.animate(a=>{flame.scale.y=.85+.24*Math.sin(a*3+i);});
  }
  const flue=k.part('flue',[1.9,2.35,-1.86]);
  for(const x of [.65,1.18,1.71])k.cyl(flue,[x,.89,-2.05],.25,.16,1.16,color.pipe);
  pipe(k,flue,[[.35,2.61,-1.06],[.35,2.61,-2.05],[1.71,2.61,-2.05],[1.71,1.40,-2.05]],color.steel,.22);
  pipe(k,flue,[[1.71,1.37,-2.05],[2.47,1.37,-2.05]],color.steel,.14);
  k.cyl(flue,[2.47,2.04,-2.05],.14,.26,4.08,color.concrete,20);
  for(const y of [3.24,3.70]) k.cyl(flue,[2.47,y,-2.05],.158,.167,.18,0xae6856);
  const turbo=k.part('turbine',[3.75,1.15,.42]);
  hall(k,turbo,3.38,.30,2.75,1.62,1.85,color.blue,true);
  const generator=k.part('generator',[3.94,.56,.52]);
  windowMachine(k,turbo,2.84,.56,.52,.85,.31,color.bronze,'turbine');
  shaft(k,turbo,3.30,.56,.52,.53);
  windowMachine(k,generator,3.94,.56,.52,.98,.31,0x6d9290,'generator');
  const returnWater=k.inside(k.part('condensate',[2.93,.30,.95]));
  k.box(returnWater,[2.93,.29,.97],[.66,.26,.40],color.cool);
  pipe(k,returnWater,[[2.65,.57,.60],[2.65,.37,.97]],color.pipe,.065);
  const back=[[3.20,.30,.97],[3.31,.29,1.20],[.38,.29,1.20],[.38,.71,.89]];
  pipe(k,returnWater,back,color.cool,.056);
  marker(k,returnWater,back,color.cool);
  pipe(k,turbo,[[.67,2.89,.36],[.67,3.12,.36],[2.39,3.12,.36],[2.39,.64,.36],[2.82,.64,.36]],color.hot,.095);
  marker(k,turbo,[[.67,3.12,.36],[2.39,3.12,.36],[2.39,.64,.36],[2.82,.64,.36]],0xf7cb8b);
  transformer(k,5.44,1.91);
  for(let i=0;i<5;i++) k.box(k.root,[-5.4+i*.82,.018,-2.91],[.55,.04,1.18],i%2?0x979f65:0xa4ad75);
}

function makeGas(k) {
  foundation(k,0xabb9ae);
  const sea=k.part('cooling',[.45,.18,3.15]);
  k.box(sea,[0,.018,3.16],[13.94,.068,1.63],color.sea);
  k.box(sea,[0,.19,2.26],[13.96,.34,.18],color.concrete);
  for(let i=0;i<12;i++){
    const x=-6.12+i*1.06,z=2.86+(i%3)*.32;
    k.line(sea,[[x,.06,z],[x+.22,.061,z+.043],[x+.47,.06,z-.018]],0xb6d7d3);
  }
  k.box(sea,[.7,.24,2.38],[1.37,.48,.58],color.concrete);
  for(let i=0;i<8;i++)k.box(sea,[.16+i*.15,.24,2.69],[.075,.26,.04],color.steel);
  const gas=k.part('gasTurbine',[-1.84,1.44,.55]);
  const hrsg=k.part('hrsg',[2.64,2.63,.51]);
  const steam=k.part('turbine',[.09,1.05,.71]);
  const duct=k.part('intake',[-3.76,2.42,.64]);
  const compressor=k.part('compressor',[-2.94,.76,.38]),combustor=k.inside(k.part('combustor',[-2.02,.81,.38]));
  const gen=k.part('generator',[.26,.76,.38]),returnWater=k.inside(k.part('condensate',[-.63,.40,.70]));
  for(const [row,z] of [-2.10,.38].entries()) {
    const open=row===1;
    hall(k,gas,-1.79,z,5.70,1.74,1.70,0x6791a5,open);
    k.box(duct,[-3.83,2.14,z],[1.18,.73,1.02],0xaebfbc);
    for(let i=0;i<7;i++)k.box(duct,[-3.83,1.89+i*.078,z+.524],[1.02,.028,.03],0x435b65);
    k.box(duct,[-3.82,2.57,z],[1.32,.11,1.14],color.steel);
    windowMachine(k,compressor,-3.08,.76,z,1.36,.42,color.steel,'compressor');
    k.box(combustor,[-2.10,.64,z],[.65,.11,.54],color.steel);
    for(let j=0;j<3;j++){
      const flame=group(k,combustor,[-2.29+j*.14,.81,z],true);
      const cone=k.cyl(flame,[0,0,0],0,.15,.30,0xd78b3c,8);
      cone.rotation.z=-Math.PI/2;
      k.animate(a=>flame.scale.y=.88+.20*Math.sin(3*a+j));
    }
    windowMachine(k,gas,-1.58,.76,z,.76,.46,0x93967c,'turbine');
    shaft(k,gas,-1.69,.76,z,2.65,.069);
    windowMachine(k,steam,-.62,.76,z,.56,.37,0x8d9690,'turbine');
    windowMachine(k,gen,.26,.76,z,.85,.40,0x638783,'generator');
    shaft(k,steam,-.19,.76,z,.51,.075);
    k.box(gas,[-1.78,1.45,z-.58],[5.52,.11,.11],0xd3ab61);
    const shaftAir=k.inside(group(k,compressor,[0,0,0]));
    pipe(k,shaftAir,[[-3.83,1.79,z],[-3.83,.76,z],[-3.75,.76,z]],color.cool,.095);
    marker(k,shaftAir,[[-3.83,1.79,z],[-3.83,.76,z],[-3.59,.76,z]],color.cool);
    const exhaust=k.inside(group(k,hrsg,[0,0,0]));
    const hotGas=[[-1.31,.93,z],[-1.31,1.29,z-.58],[1.13,1.29,z-.58],[1.65,1.45,z],[2.82,1.48,z],[3.57,.76,z]];
    pipe(k,exhaust,hotGas,0x9e8069,.11);marker(k,exhaust,hotGas,0xffcc83);
    // A large rectangular flue visually differs from the lighter dual steam pipes.
    k.box(hrsg,[1.04,1.40,z-.24],[1.62,.62,.61],0x83959a);
    k.shell(k.box(hrsg,[2.52,1.55,z],[2.12,2.71,1.34],0xbcc7c6));
    const coils=k.inside(group(k,hrsg,[0,0,0])),bank=[];
    for(let i=0;i<8;i++){
      const cx=1.78+i*.20;
      bank.push([cx,i%2?2.52:.55,z+.10],[cx,i%2?.55:2.52,z+.10]);
    }
    pipe(k,coils,bank,0xc79960,.053);
    marker(k,coils,bank,0xffdf9d);
    for(let i=0;i<7;i++)k.box(hrsg,[1.63+i*.30,1.51,z+.695],[.045,2.64,.07],color.steel);
    for(const yy of [.60,1.55,2.55]){
      k.box(hrsg,[2.50,yy,z+.77],[2.24,.052,.23],color.steel);
      k.rod(hrsg,[1.40,yy+.20,z+.86],[3.61,yy+.20,z+.86],.018,0xc9a460);
    }
    machine(k,hrsg,2.42,2.96,z,1.63,.18,color.pipe);
    k.cyl(hrsg,[3.89,1.93,z],.19,.29,3.86,color.pipe,24);
    k.cyl(hrsg,[3.89,3.88,z],.202,.202,.06,color.dark,24);
    k.box(hrsg,[3.57,.73,z],[.67,.57,.60],color.steel);
    const mainSteam=[[2.06,2.95,z+.05],[2.06,3.19,z+.05],[-.62,3.19,z+.05],[-.62,1.05,z+.05]];
    pipe(k,steam,mainSteam,color.hot,.081);
    marker(k,steam,mainSteam,color.bronze,.2);
    const feedWater=[[-.64,.40,z+.30],[-.64,.29,z+.62],[1.78,.29,z+.62],[1.78,.55,z+.1]];
    pipe(k,returnWater,feedWater,color.cool,.058);
    marker(k,returnWater,feedWater,0xabe0e6);
    k.box(returnWater,[-.64,.39,z+.31],[.62,.33,.54],0x81a59b);
    pipe(k,returnWater,[[-.62,.61,z],[-.64,.46,z+.31]],color.pipe,.065);
    const inlet=[[.45,.21,2.53],[.45,.23,1.61],[-.87,.23,1.61],[-.87,.38,z+.32]];
    const outlet=[[-.40,.39,z+.32],[-.40,.35,1.45],[.97,.35,1.45],[.97,.25,2.53]];
    const seawater=k.inside(group(k,sea,[0,0,0]));
    pipe(k,seawater,inlet,0x4a9295,.052);pipe(k,seawater,outlet,0x84a696,.052);
    marker(k,seawater,inlet,0x96e1d4);marker(k,seawater,outlet,0xe0e5bd);
  }
  transformer(k,5.45,-.13);
}

export const otherSites = {
  geothermal:{
    station:'羊八井地热电厂',location:'西藏 · 拉萨市当雄县',
    description:'沿高原井场的两根集输管线观察汽、水分流，再看地热水降压产生的蒸汽怎样驱动汽轮机。这里重建电厂历史运行时期的工艺。',
    scale:'将高原地形、井场与厂房并置。地下井深压缩，汽、水管路和各级扩容设备以代表性数量展示。',
    interiorNote:'打开厂房和地层，跟随生产井上升的热流体，在分离器和扩容罐中看汽、水分流，再找到厂房内同轴的汽轮机与发电机。',
    interiorParts:[
      p('well','生产井与井筒','从地层取出地热流体','井筒在井口正下方。剖开地层，可以观察汽水混合物由井下向上进入集输管。'),
      p('separator','汽水分离器内部','将汽水混合物分流','气相从上部引出。分离出的热水进入扩容装置，进一步利用其热量。'),
      p('flash','扩容罐','热水降压后产生蒸汽','观察上下分区，热水在较低压力下部分汽化。不同压力级提供的蒸汽送入汽轮机。'),
      p('turbine','汽轮机转子','利用蒸汽膨胀做功','地热蒸汽经管路进入厂房内的汽轮机，推动各级动叶与主轴转动。'),
      p('generator','同轴发电机','向外电路输出电能','发电机转子与汽轮机同轴，转动磁场在定子绕组中产生感应电压。'),
      p('reinjection','回灌井筒','把回灌的尾水送回地下','跟随蓝色管路到达回灌井，再沿井筒向下观察尾水回灌。规模与比例为历史工艺示意。')
    ],
    facts:['1977 年开始发电，后续多台机组采用两级扩容。','拉萨市自然资源局 2024 年记载，该厂自 2020 年起停产。画面展示历史发电过程。','回灌是历史上持续改进的环节，图中蓝管表示回灌路径。'],
    sources:[s('西藏自治区自然资源厅 · 羊八井机组工艺','https://zrzyt.xizang.gov.cn/dt/xzzrzygk/201907/t20190731_90649.html'),s('拉萨市自然资源局 · 地热开发记录（2024）','https://zrzyj.lasa.gov.cn/zrzyj/bmdt/202401/59eb28e6042d46958af7a7c69377904b.shtml')],
    parts:[p('well','地热生产井','从热储层引出汽水混合物','红褐色井管从地层剖面升至井口。地热流体带来地下的热量，井深在模型中大幅缩短。'),
      p('separator','井口汽水分离器','把井口来流分成汽、水两路','羊八井部分机组先在井口分离汽水，再沿两根母管送往厂内。追踪上部汽管和下部热水管。'),
      p('flash','两级扩容装置','利用降压继续产生蒸汽','热水从较高压力降至较低压力时，一部分变为蒸汽。两级扩容在不同压力下提取蒸汽，供汽轮机使用。'),
      p('turbine','汽轮发电厂房','让地热蒸汽膨胀做功','打开的厂房展示汽轮机与发电机的共轴传动。蒸汽使叶轮旋转，发电机利用电磁感应输出电能。'),
      p('reinjection','尾水回灌井','将部分地热尾水送回地下','回灌有助于维护热储和减少地表排放。羊八井开展过回灌试验和工程改造，历史上未实现全部回灌。'),exportPart],build:makeGeothermal
  },
  biomass:{
    station:'国能单县生物质发电厂',location:'山东 · 菏泽市单县',
    description:'把鲁西南棉花秸秆与林业加工剩余物收集到料场，在专用锅炉中直接燃烧，再通过蒸汽做功发电。',
    scale:'以 2006 年投产的示范工程为参照。料棚、锅炉房和汽机房按工艺布置，燃料颗粒与剖面管壁放大。',
    interiorNote:'沿斜输送带进入锅炉房。可见炉火、受热管、主蒸汽管，再从主汽管找到汽机房内的叶片和发电机线圈。',
    interiorParts:[
      p('conveyor','进料输送带','把燃料送往炉膛','农林剩余物经过预处理，由斜输送带送到给料口。'),
      p('boiler','炉膛与受热管','把燃烧热传给水','炉膛位于锅炉房内。火焰加热周围的受热面，水沿受热管吸热，蒸汽从上部管路送出。'),
      p('turbine','汽轮机叶片','蒸汽驱动转轴','沿暖色主汽管找到汽机房内的第一段叶轮。蒸汽膨胀推动叶片，把内能转化为机械能。'),
      p('generator','发电机转子与定子','同轴转动并发电','右侧的发电机与汽轮机共用传动轴。转动的磁极使外圈定子绕组中产生感应电压。'),
      p('condensate','凝汽与给水','液化乏汽并将水送回受热管','汽轮机排出的乏汽在凝汽器中放热液化。蓝色给水管将凝结水经泵送回锅炉。')
    ],
    facts:['单县工程于 2006 年 12 月投产。','2006 年试运行报道记载装机 25 兆瓦，采用以棉花秸秆、林业剩余物为主的燃料。'],
    sources:[s('湖南省林业局 · 单县试运行工程资料','https://lyj.hunan.gov.cn/tslm_71206/lykp/syjs/201512/t20151227_2612945.html'),s('中国科学院广州能源研究所 · 单县直燃工程投产报道','https://newenergy.giec.cas.cn/swzn/swzfd/200612/t20061208_693865.html')],
    parts:[p('fuel','燃料收储场','接收、堆放农林剩余物','来自农户和加工点的棉秆、碎树枝等进入收储场。料堆和开敞式棚架展示储料与进料空间。'),
      p('conveyor','燃料输送廊道','把处理过的燃料送入料口','颗粒沿斜带送往锅炉。实际燃料要经过收集、破碎和适当的储运处理，才能连续给料。'),
      p('boiler','生物质锅炉房','直接燃烧并加热受热管','观察剖开的炉膛和管壁。固体燃料在炉内释放热量，受热管内的水被加热，蒸汽通过主汽管进入汽轮机。'),
      p('flue','烟气处理与烟囱','净化并排出燃烧烟气','锅炉中的烟气经过处理后由烟囱排出。燃烧产生的灰渣需单独收集。'),
      p('turbine','汽轮发电厂房','将蒸汽做功转换为电能','蒸汽推动汽轮机，转轴带动发电机。虽然热源换成了农林剩余物，这一段的机制与燃煤蒸汽电厂相似。'),exportPart],build:makeBiomass
  },
  gas:{
    station:'深圳东部电厂二期',location:'广东 · 深圳市大鹏新区',
    description:'沿海的 H 级燃气—蒸汽联合循环机组让同一份天然气的能量先后参与两段做功。先看主机的进气，再沿烟道追踪余热锅炉和返回汽轮机的蒸汽。',
    scale:'按二期两套机组的共同工程特征绘制。厂房、海岸与管线采用教学间距，各级叶片、燃烧室和余热锅炉受热面简化放大。',
    interiorNote:'从两套主机的顶部进气口往下看，在同一厂房内追踪压气、燃烧和膨胀。再沿余热锅炉的主汽管，回到同轴的汽轮机。',
    interiorParts:[
      p('compressor','压气机','吸入并压缩空气','顶部进气模块连到厂房内的压气机。转动叶片对空气做功，使其压强增大。'),
      p('combustor','燃烧室','提高燃气的温度','压缩空气与天然气在燃烧室内混合燃烧；热燃气流向燃气透平。'),
      p('gasTurbine','燃气透平','热燃气推动转子','燃气膨胀推动动叶。转轴带动压气机和发电机，排出的热烟气沿较粗通道去余热锅炉。'),
      p('hrsg','余热锅炉受热管','从燃机排气回收热量','热烟气流过受热面外侧，加热管内的水；蒸汽从主汽管流向汽轮机。'),
      p('turbine','汽轮机','用回收的热量再次做功','余热锅炉产生的蒸汽推动汽轮机，汽轮机与燃气轮机通过同一轴系驱动发电机。'),
      p('generator','共享发电机','在同一轴系上输出电能','转子随主轴转动，定子绕组中产生交流电压。可沿轴同时观察两段做功设备。'),
      p('condensate','凝汽与给水','将汽轮机乏汽凝结后送回锅炉','海水隔着管壁带走乏汽热量，蓝色给水管把凝结水经泵送回余热锅炉受热面。'),
      p('cooling','海水冷却回路','从凝汽器送走余热','沿滨海取水处的两条管路，追踪海水进入凝汽器再流回大海的方向。')
    ],
    facts:['二期建设两套约 67 万千瓦的 H 级燃气—蒸汽联合循环机组。','2024 年 6 月，4 号机组通过 168 小时试运行。','机组采用单轴、上进气设计，凝汽器使用海水直流冷却。'],
    sources:[s('深圳市国资委 · 东部电厂二期工程','https://gzw.sz.gov.cn/zwgk/qt/pcgz/content/post_11264677.html'),s('中国能源建设集团 · 单轴上进气机组投运','https://www.ceec.net.cn/art/2024/7/1/art_11019_2532022.html')],
    parts:[p('intake','顶部进气模块','过滤并引导压气机进气','机组从上部进气，入口百叶和过滤装置后接压气机。空气被压缩，然后与天然气一起进入燃烧室。'),
      p('gasTurbine','燃气轮机主厂房','燃气膨胀完成第一段做功','观察前排机组剖面。燃烧室产生的高温燃气推动涡轮，涡轮带动压气机和轴系。高温排气随后流向余热锅炉。'),
      p('hrsg','余热锅炉与排气筒','将燃机排气余热转给水','热烟气流过锅炉受热面，把热量传给管内的水。生成的蒸汽送往汽轮机，烟气降温后排出。'),
      p('turbine','汽轮机与发电机','用回收的热量再次做功','汽轮机利用余热锅炉产生的蒸汽做功。单轴机组中，燃气轮机与汽轮机通过同一轴系共同驱动发电机。'),
      p('cooling','滨海冷却系统','凝结汽轮机排汽','该工程采用海水直流冷却。海水流过凝汽器换热管带走热量，蒸汽在另一侧凝结，凝结水经泵返回余热锅炉。'),exportPart],build:makeGas
  }
};
