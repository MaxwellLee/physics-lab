// Public engineering landmarks combined into classroom dioramas. Y is up; +Z faces the observer.
const part = (id, name, role, detail) => ({ id, name, role, detail });
const source = (label, url) => ({ label, url });
const C = {
  concrete: 0xb4bec1, light: 0xe0e4e1, stone: 0x949e9a, dark: 0x3b525c,
  glass: 0x417183, steel: 0x6c818a, water: 0x438f9c, sea: 0x559cab, foam: 0xb6dddd,
  green: 0x849b77, deepGreen: 0x586f59, blue: 0x4b7990, yellow: 0xdd9b3e, rust: 0xac614c,
};
function group(k, parent) {
  const obj = new k.THREE.Group();
  parent.add(obj);
  return obj;
}
function base(k, top) {
  k.box(k.root, [0,-.35,0], [14.3,.38,8.3], 0x91a2a8);
  k.box(k.root, [0,-.12,0], [14.16,.16,8.16], top);
}
// A constant cross section along X. Pairs in profile are [z,y].
function section(k, parent, x, length, profile, color) {
  const outline = new k.THREE.Shape();
  profile.forEach(([z,y],i)=>i ? outline.lineTo(-z,y) : outline.moveTo(-z,y));
  outline.closePath();
  const geom=new k.THREE.ExtrudeGeometry(outline,{depth:length,bevelEnabled:false,curveSegments:4});
  geom.rotateY(Math.PI/2);
  return k.mesh(parent,geom,color,[x-length/2,0,0]);
}
function ribbon(k,parent,rows,color) {
  const verts=[],idx=[];
  rows.forEach(([left,right],i)=>{
    verts.push(...left,...right);
    if(i) idx.push(2*i-2,2*i,2*i-1,2*i-1,2*i,2*i+1);
  });
  const g=new k.THREE.BufferGeometry();
  g.setAttribute('position',new k.THREE.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();
  return k.mesh(parent,g,color);
}
function ridge(k,parent,x1,x2,z1,z2,heights,color) {
  const geom=new k.THREE.BufferGeometry(),vertices=[],triangles=[];
  const cols=heights[0].length, rows=heights.length;
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    vertices.push(x1+(x2-x1)*i/(cols-1),heights[j][i],z1+(z2-z1)*j/(rows-1));
    if(i && j) {const b=j*cols+i;triangles.push(b-cols-1,b-1,b,b-cols-1,b,b-cols);}
  }
  geom.setAttribute('position',new k.THREE.Float32BufferAttribute(vertices,3));geom.setIndex(triangles);geom.computeVertexNormals();
  k.mesh(parent,geom,color);
  // Expose the rock of the terrain block along the rectangular cut. Smooth
  // relief continues to the model plinth on all sides, including below water.
  const rim=[];
  for(let i=0;i<cols;i++)rim.push(i);
  for(let j=1;j<rows;j++)rim.push(j*cols+cols-1);
  for(let i=cols-2;i>=0;i--)rim.push((rows-1)*cols+i);
  for(let j=rows-2;j>0;j--)rim.push(j*cols);
  const skirt=[],faces=[];
  for(const index of rim){
    const [x,y,z]=vertices.slice(3*index,3*index+3);
    skirt.push(x,y,z,x,-.14,z);
  }
  for(let i=0;i<rim.length;i++){
    const a=2*i,b=2*((i+1)%rim.length);faces.push(a,b,b+1,a,b+1,a+1);
  }
  const side=new k.THREE.BufferGeometry();
  side.setAttribute('position',new k.THREE.Float32BufferAttribute(skirt,3));side.setIndex(faces);side.computeVertexNormals();
  k.mesh(parent,side,0x778875);
}
function windows(k,parent,x,y,z,w,panes) {
  k.box(parent,[x,y,z],[w,.22,.045],C.glass);
  for(let n=0;n<=panes;n++)k.box(parent,[x+w*(n/panes-.5),y,z+.026],[.034,.26,.026],C.light);
}
function shed(k,parent,x,z,w,d,h,wall,roof,baseY=0) {
  parent=k.shell(group(k,parent));
  k.box(parent,[x,baseY+h/2,z],[w,h,d],wall);
  section(k,parent,x,w+.12,[[z-d/2-.06,baseY+h-.02],[z+d/2+.06,baseY+h-.02],[z+d/2+.06,baseY+h+.05],[z,baseY+h+.19],[z-d/2-.06,baseY+h+.05]],roof);
  windows(k,parent,x,baseY+h*.66,z+d/2+.025,w*.88,Math.max(4,Math.round(w*2.7)));
  k.box(parent,[x-w*.29,baseY+h*.24,z+d/2+.025],[.32,h*.48,.05],C.steel);
}
function pulse(k,parent,coords,color,r=.045,count=2) {
  const points=coords.map(p=>new k.THREE.Vector3(...p));
  const path=new k.THREE.CurvePath();
  for(let i=1;i<points.length;i++)path.add(new k.THREE.LineCurve3(points[i-1],points[i]));
  const geom=new k.THREE.SphereGeometry(r,8,5);
  for(let i=0;i<count;i++){
    const move=group(k,parent);
    k.mesh(move,geom,color);
    k.animate(angle=>move.position.copy(path.getPointAt(k.THREE.MathUtils.euclideanModulo(angle/(Math.PI*2)+i/count,1))));
  }
}
function riverMarks(k,parent,x0,x1,z0,z1,y) {
  for(let i=0;i<22;i++){
    const x=x0+(x1-x0)*((i*17%29)/29), z=z0+(z1-z0)*((i*13%23)/23);
    k.line(parent,[[x-.09,y,z],[x+.07,y,z+.017],[x+.16,y,z]],0x96c7c8);
  }
}
function transformer(k,parent,x,z,y=0) {
  k.box(parent,[x,y+.07,z],[1.42,.14,1.05],C.stone);
  k.box(parent,[x,y+.39,z],[.9,.5,.56],0x89a29e);
  for(let i=0;i<8;i++)k.box(parent,[x-.38+i*.108,y+.41,z+.31],[.05,.42,.16],C.steel);
  for(const dx of [-.28,0,.28]){
    k.cyl(parent,[x+dx,y+.78,z],.036,.045,.36,C.steel,8);
    for(let i=0;i<4;i++)k.cyl(parent,[x+dx,y+.69+i*.07,z],.072,.07,.027,0xc6d1c8,10);
  }
  // Standardised terminal symbol. It joins the separate grid lesson.
  k.box(parent,[x+.57,y+.30,z],[.07,.47,.36],C.yellow);
}
function gantry(k,parent,x,y,z,span) {
  for(const dx of [-span/2,span/2]){
    k.rod(parent,[x+dx,y,z-.1],[x+dx*.91,y+.45,z],.055,C.yellow);
    k.rod(parent,[x+dx,y,z+.1],[x+dx*.91,y+.45,z],.055,C.yellow);
  }
  k.box(parent,[x,y+.48,z],[span+.22,.11,.21],C.yellow);
  k.box(parent,[x+.13,y+.57,z],[.23,.12,.18],C.dark);
}
function ship(k,parent,x,y,z,len,beam,cargo) {
  const g=group(k,parent);g.position.set(x,y,z);
  const outline=new k.THREE.Shape();
  [[-len*.5,0],[-len*.36,-beam*.5],[len*.39,-beam*.5],[len*.5,-beam*.3],[len*.5,beam*.3],[len*.39,beam*.5],[-len*.36,beam*.5]].forEach(([a,b],i)=>i?outline.lineTo(a,b):outline.moveTo(a,b));outline.closePath();
  const hull=new k.THREE.ExtrudeGeometry(outline,{depth:.12,bevelEnabled:false});hull.rotateX(-Math.PI/2);
  k.mesh(g,hull,cargo?0x684b43:C.rust);
  k.box(g,[len*.32,.23,0],[len*.2,.23,beam*.78],C.light);
  k.box(g,[len*.33,.36,0],[len*.21,.05,beam*.80],C.glass);
  for(const dx of [-.22,.02])k.box(g,[dx*len,.14,0],[len*.21,.07,beam*.75],cargo?0x363d3e:C.blue);
  return g;
}

// Pipes and animated collars follow the same centreline through the building.
function flowPipe(k,g,points,r,tint,bead,count=2) {
  for(let i=1;i<points.length;i++)k.rod(g,points[i-1],points[i],r,tint,12);
  pulse(k,g,points,bead,r*1.36,count);
}
function innerPart(k,id,anchor) { return k.inside(k.part(id,anchor)); }

function hydroCircuit(k) {
  const intake=innerPart(k,'intake',[-3.18,1.34,-.60]);
  const penstock=innerPart(k,'penstock',[-3.18,.93,-.06]);
  const runner=innerPart(k,'runner',[-3.18,.40,1.13]);
  const generator=innerPart(k,'generator',[-3.18,.97,1.13]);
  const tail=innerPart(k,'tailrace',[-3.18,.18,1.85]);
  for(const x of [-4.41,-3.18,-1.99,1.82,2.94]){
    k.box(intake,[x,1.34,-.56],[.52,.62,.10],0x426c78);
    for(const dx of [-.18,-.09,0,.09,.18])k.rod(intake,[x+dx,1.07,-.629],[x+dx,1.61,-.629],.018,0xbbcaca);
    const inlet=[[x,1.34,-.72],[x,1.34,-.40],[x,.93,-.06],[x,.49,.34],[x,.40,.72],[x,.40,.91]];
    flowPipe(k,penstock,inlet,.145,0x307c9c,0x95ecf4,3);
    for(const j of [2,3]){
      const a=new k.THREE.Vector3(...inlet[j]),b=new k.THREE.Vector3(...inlet[j+1]);
      k.rod(penstock,a.toArray(),a.clone().lerp(b,.09).toArray(),.167,0xa7bcb9);
    }
    const rot=group(k,runner); rot.position.set(x,.4,1.13);
    k.cyl(rot,[0,0,0],.108,.085,.15,0x9d7238);
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5;
      const blade=k.box(rot,[.179*Math.cos(a),0,.179*Math.sin(a)],[.203,.115,.071],0xe3a64a);
      blade.rotation.set(.48,-a+.39,.19);
    }
    k.animate(a=>rot.rotation.y=a);
    k.cyl(generator,[x,.684,1.13],.055,.055,.55,C.steel);
    const genRotor=group(k,generator);genRotor.position.set(x,.962,1.13);
    k.cyl(genRotor,[0,0,0],.185,.185,.24,0x637b7f);
    k.box(genRotor,[0,.13,0],[.323,.034,.086],0xb96c48);
    k.animate(a=>genRotor.rotation.y=a);
    for(let n=0;n<11;n++){
      const a=n*2*Math.PI/14+.38;
      const winding=k.box(generator,[x+.235*Math.cos(a),.966,1.13+.235*Math.sin(a)],[.09,.24,.091],0xb8783e);
      winding.rotation.y=-a;
    }
    k.cyl(generator,[x,.809,1.13],.296,.296,.055,0x4c7077);
    flowPipe(k,tail,[[x,.32,1.13],[x,.20,1.24],[x,.18,1.63],[x,.18,1.88],[x,.14,2.09]],.105,0x518f9c,0xb5eef1,2);
  }
}
function buildHydro(k) {
  base(k,C.stone);
  const r=k.part('reservoir',[.1,1.72,-2.4]), dam=k.part('dam',[2.1,1.94,-.12]);
  const sluice=k.part('spillway',[.1,1.46,.27]), hall=k.part('powerhouse',[-2.5,1.18,1.18]);
  const locks=k.part('locks',[5.55,1.22,.01]), lift=k.part('lift',[3.97,1.56,-.06]);
  const out=k.part('export',[-4.8,.77,2.23]);
  k.box(r,[-1.72,.84,-2.44],[10.61,1.82,3.17],C.water);
  k.shell(k.box(r,[-1.72,.84,-.675],[10.61,1.82,.36],C.water));
  k.shell(dam);
  k.box(r,[-.05,.014,1.76],[14.1,.21,4.56],C.sea);
  riverMarks(k,r,-5,3.4,-3.8,-.7,1.753);riverMarks(k,r,-5,3.5,1.75,3.9,.122);
  ridge(k,k.root,-7.07,-5.35,-4.03,4.03,[[2.65,2.54,1.89],[2.95,2.37,1.84],[2.49,1.78,1.04],[1.98,1.32,.2],[1.78,.91,.15]],C.green);
  ridge(k,k.root,6.40,7.07,-4.03,4.03,[[2.03,2.3],[1.83,2.66],[1.10,2.1],[.71,1.56],[.2,1.03]],C.deepGreen);
  // The locks are set into an excavated bank. Land fills the intervals from
  // reservoir to lift to ship locks; no channel is suspended above the tailwater.
  for(let j=0;j<5;j++){
    const z=-2.68+j*1.31, surface=1.71-j*.38;
    k.box(locks,[5.48,(surface-.16)/2,z],[2.25,surface-.16,1.312],0x8d9787);
    for(const x of [4.49,5.48,6.44]) k.box(locks,[x,surface+.01,z],[.16,.13,1.31],0xaab198);
    k.box(lift,[3.54,(surface-.07)/2,z],[.29,surface-.07,1.31],0x8e9b87);
    k.box(lift,[4.36,(surface-.07)/2,z],[.20,surface-.07,1.31],0x8e9b87);
  }
  for(const x of [5.03,5.92]){
    k.box(locks,[x,.86,-3.67],[.79,1.72,.69],C.water);
    k.box(locks,[x,.07,3.60],[.79,.14,.75],C.sea);
  }
  for(const [x,w] of [[-3.38,4.45],[2.4,2.48]]){
    section(k,dam,x,w,[[-.52,.10],[-.52,2.08],[-.10,2.08],[.87,.15],[.87,.1]],C.concrete);
    for(let i=1;i<Math.ceil(w/.57);i++){const px=x-w/2+i*.57;k.line(dam,[[px,2.09,-.5],[px,2.09,-.1],[px,.18,.858]],0x849293);}
    k.box(dam,[x,2.12,-.32],[w,.09,.51],C.light);
    for(const z of [-.56,-.085])k.box(dam,[x,2.2,z],[w,.11,.041],C.concrete);
  }
  section(k,sluice,0,2.32,[[-.53,.10],[-.53,1.75],[-.30,1.75],[.80,.17],[1.1,.14],[1.1,.10]],C.concrete);
  for(let i=0;i<6;i++){
    const x=-1.15+i*.46;
    section(k,sluice,x,.09,[[-.58,.15],[-.58,2.2],[-.02,2.19],[.88,.31],[1.05,.15]],C.light);
  }
  k.box(sluice,[0,2.13,-.32],[2.4,.12,.46],C.light);
  for(let i=0;i<5;i++){
    const x=-.92+i*.46;
    if(i%2){k.box(sluice,[x,1.86,-.29],[.35,.37,.09],C.glass);continue;}
    const path=[[-.54,1.758],[-.26,1.73],[.07,1.39],[.47,.77],[.83,.24],[1.15,.18],[1.62,.128]];
    ribbon(k,sluice,path.map(([z,y])=>[[x-.174,y,z],[x+.174,y,z]]),0x8fc5cb);
    pulse(k,sluice,path.map(([z,y])=>[x,y+.025,z]),C.foam,.035,4);
  }
  for(const [x,w] of [[-3.43,3.83],[2.37,2.04]]){
    k.shell(k.box(hall,[x,.33,1.07],[w,.51,1.22],C.concrete));shed(k,hall,x,1.07,w,1.03,.67,C.light,C.steel,.55);
    for(let i=0;i<Math.floor(w/.54);i++)k.box(hall,[x-w/2+.32+i*.54,.3,1.7],[.29,.27,.045],C.dark);
    gantry(k,hall,x-.2,1.43,1.15,Math.min(1.35,w*.6));
    pulse(k,hall,[[x,.18,1.77],[x,.15,2.02],[x,.13,2.55]],C.foam,.032,2);
  }
  hydroCircuit(k);
  // Five water surfaces per lane descend in the downstream direction.
  for(const x of [5.03,5.92]){
    for(let j=0;j<5;j++){
      const z=-2.68+j*1.31, y=1.71-j*.38;
      k.box(locks,[x,y/2,z],[.79,y,1.32],C.water);
      for(const dx of [-.418,.418])k.box(locks,[x+dx,(y+.2)/2,z],[.075,y+.2,1.31],C.light);
      for(const dx of [-.184,.184]){
        const gate=k.box(locks,[x+dx,y-.02,z+.65],[.41,.36,.06],C.dark);gate.rotation.y=Math.sign(dx)*.3;
      }
    }
  }
  ship(k,locks,5.03,1.338,-1.37,.80,.32,false).rotation.y=Math.PI/2;
  const chamber=group(k,lift);
  for(const dx of [-.35,.35])for(const z of [-.44,.44])k.box(lift,[3.99+dx,1.25,z],[.12,2.5,.27],C.concrete);
  for(const z of [-.43,.43])k.box(lift,[3.99,2.48,z],[.84,.16,.30],C.light);
  k.box(chamber,[3.99,0,0],[.53,.12,1.15],C.water);
  for(const dx of [-.29,.29])k.box(chamber,[3.99+dx,.02,0],[.046,.21,1.19],C.blue);
  ship(k,chamber,3.99,.07,0,.78,.28,false).rotation.y=Math.PI/2;
  k.animate(a=>chamber.position.y=.9+.59*Math.sin(a));
  for(const z of [-2.05,2.05])k.box(lift,[3.99,z<0?.865:.018,z],[.62,z<0?1.76:.2,2.55],C.water);
  k.box(out,[-4.9,.28,2.16],[1.65,.43,1.12],C.light);transformer(k,out,-4.9,2.16,.50);
}

function tree(k,parent,x,z,s=1,y=0) {
  k.cyl(parent,[x,y+.21*s,z],.044*s,.062*s,.4*s,0x7c6d57,7);
  for(const [dx,dy,dz,r] of [[0,.46,0,.28],[-.13,.4,.04,.19],[.12,.37,-.03,.18]]){
    const crown=k.mesh(parent,new k.THREE.IcosahedronGeometry(r*s,0),dx===0?C.green:C.deepGreen,[x+dx*s,y+dy*s,z+dz*s]);
    crown.scale.y=1.17;
  }
}
function lathe(k,p,x,z,contour,color) {
  return k.mesh(p,new k.THREE.LatheGeometry(contour.map(([r,y])=>new k.THREE.Vector2(r,y)),40),color,[x,0,z]);
}
function shaftBody(k,p,pos,r,length,color) {
  const mesh=k.cyl(p,pos,r,r,length,color,20);mesh.rotation.z=Math.PI/2;return mesh;
}
function machineTrain(k,p,x,y,z,s,alternator=p) {
  const frame=group(k,p);frame.position.set(x,y,z);frame.scale.setScalar(s);
  k.box(frame,[0,-.39,0],[3.2,.22,1.0],C.concrete);
  for(const dx of [-.96,.15,1.05])k.box(frame,[dx,-.20,0],[.23,.41,.65],C.steel);
  shaftBody(k,frame,[0,.04,0],.071,3.1,0xac8e55);
  const rot=group(k,frame);rot.position.set(-.65,.04,0);
  for(let n=0;n<4;n++){
    const dx=-.38+n*.21,r=.20+n*.045;
    shaftBody(k,rot,[dx,0,0],r*.48,.10,C.steel);
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4+n*.2;
      const vane=k.box(rot,[dx,r*.67*Math.cos(a),r*.67*Math.sin(a)],[.09,r*.59,.071],0xb98e4e);
      vane.rotation.x=a;
    }
  }
  k.animate(a=>rot.rotation.x=a);
  const gen=group(k,alternator);gen.position.set(x,y,z);gen.scale.setScalar(s);
  const poles=group(k,gen);poles.position.set(.79,.04,0);
  shaftBody(k,poles,[0,0,0],.175,1.04,C.steel);
  for(const sign of [-1,1])k.box(poles,[0,.16*sign,0],[.98,.12,.15],sign<0?0x467fa0:0xa45f4e);
  k.animate(a=>poles.rotation.x=a);
  for(const end of [.25,1.34])shaftBody(k,gen,[end,.04,0],.29,.055,C.steel);
  for(let i=0;i<7;i++){
    const a=i*Math.PI/6+Math.PI*.66;
    k.rod(gen,[.28,.04+.32*Math.cos(a),.32*Math.sin(a)],[1.31,.04+.32*Math.cos(a),.32*Math.sin(a)],.063,0xb78349);
  }
}
function road(k,p,x,z,w,d,level=0) {
  k.box(p,[x,level+.024,z],[w,.046,d],0x949da0);
  if(w>d)for(let i=-w/2+.34;i<w/2-.18;i+=.63)k.box(p,[x+i,level+.050,z],[.27,.006,.022],0xd9d1a7);
}
function buildNuclear(k) {
  base(k,0xa6b69c);
  const coast=k.part('coast',[4.8,.10,3.15]), domes=k.part('containment',[-2.35,2.35,-.83]);
  const conventional=k.part('conventional',[.7,1.15,1.1]), train=k.part('shaft',[-2.05,.80,1.14]);
  const sea=k.part('condenser-water',[2.75,.41,2.14]), out=k.part('export',[5.2,.8,.52]);
  const reactor=innerPart(k,'reactor',[-2.68,.94,-.91]), exchanger=innerPart(k,'exchanger',[-1.96,1.21,-.81]);
  const generator=innerPart(k,'generator',[-1.96,.81,.99]), condenser=innerPart(k,'condenser',[-3.11,.40,1.37]);
  const mainSteam=innerPart(k,'steam',[-2.43,1.10,.24]), seawater=innerPart(k,'seawater',[1.29,.28,1.84]);
  k.box(coast,[0,-.004,3.20],[14.12,.13,1.66],C.sea);
  k.box(coast,[0,.13,2.33],[14.1,.38,.18],C.stone);
  riverMarks(k,coast,-6.6,6.55,2.62,3.94,.066);
  ridge(k,coast,-7.05,7.05,-4.05,-2.05,[
    [1.54,2.18,1.65,2.66,1.68,1.25,.99],[1.24,1.71,1.42,2.17,1.42,1.07,.76],
    [.20,.52,.17,.42,.35,.42,.1],[.0,.018,.02,.07,.06,.02,.02]
  ],C.green);
  for(const x of [-5.8,-4.9,-3.8,3.4,4.1,5.36,6.3]) tree(k,coast,x,-2.38,.85,.1);
  k.box(k.root,[.25,.055,-.15],[13.1,.14,4.49],0xd7d8cf);
  road(k,coast,0,1.97,12.78,.32,.135);
  road(k,coast,4.09,-.1,.28,3.99,.135);
  // Repeated simplified teaching loops occupy their own containment and adjacent turbine hall.
  for(const x of [-2.35,.62]){
    const boilerX=x+.38,coreX=x-.34;
    k.cyl(reactor,[coreX,.87,-.98],.22,.21,.72,0xad7250,20);
    k.cyl(reactor,[coreX,1.26,-.98],.12,.23,.10,C.steel,20);
    for(let n=0;n<4;n++)k.cyl(reactor,[coreX-.12+n*.08,1.38,-.98],.024,.024,.20,C.dark,8);
    k.cyl(exchanger,[boilerX,1.09,-.80],.19,.19,.90,0xc59c68);
    for(const y of [.68,1.46])k.cyl(exchanger,[boilerX,y,-.80],.21,.21,.075,C.steel);
    flowPipe(k,reactor,[[coreX,1.10,-.97],[coreX,1.13,-1.25],[boilerX,1.13,-1.25],[boilerX,1.13,-.92]],.057,0xc37550,0xffcd9a);
    flowPipe(k,reactor,[[boilerX,.75,-.77],[boilerX,.70,-.54],[coreX,.70,-.54],[coreX,.70,-.81]],.052,0x527f97,0x9ddadc);
    const hallX=x<0?-2.64:1.16;
    flowPipe(k,mainSteam,[[boilerX,1.55,-.80],[boilerX,1.62,-.40],[boilerX,1.12,.16],[hallX-.63,1.12,.40],[hallX-.63,.83,1.0]],.055,0xd79550,0xffdf99);
    machineTrain(k,train,hallX,.75,1,.85,generator);
    k.box(condenser,[hallX-.45,.38,1.39],[.76,.27,.39],0x5c9d9e);
    flowPipe(k,condenser,[[hallX-.54,.65,1.03],[hallX-.54,.45,1.32]],.075,0x829898,0xcde0d3,1);
    flowPipe(k,mainSteam,[[hallX-.10,.37,1.36],[hallX+.16,.39,1.36],[hallX+.16,.39,-.43],[boilerX,.64,-.73]],.047,0x457f9d,0x94d7ec);
    flowPipe(k,seawater,[[2.70,.28,2.29],[2.70,.28,1.87],[hallX-.74,.28,1.87],[hallX-.74,.36,1.4]],.050,0x3b8d90,0xafe9da);
    flowPipe(k,seawater,[[hallX-.15,.41,1.41],[hallX-.15,.31,1.72],[3.06,.31,1.72],[3.06,.28,2.29]],.050,0x6b9892,0xd1e4be);
    k.cyl(domes,[x,.22,-.89],.99,1.03,.19,C.concrete,48);
    lathe(k,domes,x,-.89,[[.93,.30],[.93,1.80],[.91,1.94],[.85,2.09],[.73,2.24],[.54,2.38],[.28,2.47],[.012,2.50]],0xe3e2d9);
    for(const y of [.41,1.78,1.88])k.cyl(domes,[x,y,-.89],.944,.944,.033,C.stone,48);
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6;
      k.rod(domes,[x+.933*Math.cos(a),.44,-.89+.933*Math.sin(a)],[x+.933*Math.cos(a),1.74,-.89+.933*Math.sin(a)],.014,0xb9bcb5);
    }
    k.box(domes,[x-.75,.53,-.11],[.63,.8,.54],C.concrete);
  }
  k.shell(domes);
  k.shell(conventional);
  shed(k,conventional,1.17,1.0,3.51,1.22,1.06,0xc7d0cd,0x6b8d92,.15);
  // The hall floor, frame and pitched roof enclose the same machine train in both views.
  k.box(conventional,[-2.68,.24,1.0],[3.65,.18,1.36],C.concrete);
  k.box(conventional,[-2.68,.77,.40],[3.65,1.08,.10],C.light);
  k.box(conventional,[-4.45,.76,1.01],[.10,1.08,1.31],C.light);
  for(const x of [-4.43,-3.57,-2.70,-1.84,-.99]){
    for(const z of [.42,1.61])k.box(conventional,[x,.77,z],[.08,1.09,.08],C.steel);
    k.rod(conventional,[x,1.30,.42],[x,1.47,1.0],.038,C.steel);
    k.rod(conventional,[x,1.47,1.0],[x,1.30,1.61],.038,C.steel);
  }
  k.box(conventional,[-2.70,1.31,1.61],[3.62,.10,.085],C.steel);
  section(k,conventional,-2.68,3.68,[[.34,1.30],[1.69,1.30],[1.69,1.34],[1.01,1.55],[.34,1.34]],0x729698);
  k.box(conventional,[-2.68,.79,1.63],[3.64,1.02,.08],C.light);
  windows(k,conventional,-2.68,.91,1.685,3.31,10);
  // Public cooling principle shown using a teaching-scale inlet and outlet.
  k.box(sea,[2.89,.33,1.74],[.78,.34,.34],C.concrete);
  for(const dx of [-.18,.18]){
    k.rod(sea,[2.88+dx,.3,1.91],[2.88+dx,.3,2.13],.073,dx<0?0x438fac:0xbc886e);
    k.rod(sea,[2.88+dx,.3,2.13],[2.88+dx,.10,2.54],.073,dx<0?0x438fac:0xbc886e);
  }
  pulse(k,sea,[[2.70,.13,2.57],[2.70,.38,2.13],[2.70,.38,1.92]],C.foam,.039,1);
  pulse(k,sea,[[3.06,.38,1.92],[3.06,.38,2.13],[3.06,.13,2.57]],0xe9cca6,.039,1);
  transformer(k,out,5.20,.59,.15);
  for(const x of [-5.65,5.95])tree(k,coast,x,1.66,.8,.15);
}

function conveyor(k,p,from,to,color) {
  // Two side trusses and regular ties show the long enclosed elevated conveyor gallery.
  const a=new k.THREE.Vector3(...from),b=new k.THREE.Vector3(...to),d=b.clone().sub(a);
  const normal=new k.THREE.Vector3(d.z,0,-d.x).normalize().multiplyScalar(.15);
  for(const sign of [-1,1]){
    const off=normal.clone().multiplyScalar(sign),bottom=a.clone().add(off),end=b.clone().add(off);
    const top=bottom.clone().add(new k.THREE.Vector3(0,.25,0)),finish=end.clone().add(new k.THREE.Vector3(0,.25,0));
    k.rod(p,bottom.toArray(),end.toArray(),.036,color);k.rod(p,top.toArray(),finish.toArray(),.038,color);
    const n=Math.ceil(d.length()/.36);
    for(let j=0;j<n;j++){
      const u=bottom.clone().lerp(end,j/n),v=top.clone().lerp(finish,(j+1)/n);
      k.rod(p,u.toArray(),v.toArray(),.023,color);
    }
  }
  k.rod(p,from,to,.105,C.dark);
  const center=a.clone().lerp(b,.52);
  for(const sign of [-1,1]){
    const pt=center.clone().addScaledVector(normal,sign);
    k.rod(p,[pt.x,.12,pt.z],pt.toArray(),.047,C.steel);
  }
}
function dockCrane(k,p,x,z) {
  for(const dx of [-.33,.33])for(const dz of [-.19,.19])
    k.rod(p,[x+dx,.28,z+dz],[x+dx*.69,1.32,z+dz*.71],.066,C.yellow);
  k.box(p,[x,1.36,z],[.93,.18,.53],C.yellow);
  k.box(p,[x-.29,1.54,z-.06],[.31,.25,.32],C.dark);
  k.rod(p,[x,1.4,z-.12],[x,2.06,z],.06,C.yellow);
  for(const dx of [-.13,.13]){
    k.rod(p,[x+dx,1.42,z-.14],[x+dx,1.55,z+.81],.039,C.yellow);
    k.line(p,[[x+dx,1.42,z-.4],[x,2.04,z],[x+dx,1.55,z+.81]],C.dark);
  }
  const trolley=group(k,p);trolley.position.set(x,1.53,z+.65);
  k.line(trolley,[[0,0,0],[0,-.43,0]],C.dark);
  k.cyl(trolley,[0,-.48,0],.057,.125,.12,C.yellow,6);
  k.animate(a=>trolley.position.z=z+.37+.31*Math.sin(a));
}
function boilerEnvelope(k,p,x,z) {
  const w=1.65,d=1.43,h=2.75;
  k.box(p,[x,.26,z],[w+.18,.35,d+.16],C.concrete);
  k.box(p,[x,1.09,z],[w*.78,1.55,d*.77],C.steel);
  k.box(p,[x,2.10,z],[w,1.26,d],0xe2d9c4);
  for(const s of [-1,1])for(const t of [-1,1])k.box(p,[x+s*(w/2-.05),1.49,z+t*(d/2-.05)],[.09,2.56,.09],0x9d705d);
  for(const y of [.77,1.36,1.87,2.53]){
    k.box(p,[x,y,z+d/2+.045],[w+.14,.075,.17],0xa96d58);
    k.box(p,[x+w/2+.025,y,z],[.14,.075,d+.12],0xa96d58);
  }
  for(const dx of [-.55,0,.55])k.rod(p,[x+dx-.24,.47,z+d/2],[x+dx+.20,1.31,z+d/2],.035,C.steel);
  k.box(p,[x,h,z],[w+.18,.12,d+.17],C.steel);
  for(const dx of [-.47,0,.47])k.box(p,[x+dx,h+.11,z],[.13,.14,d*.8],C.concrete);
}
function thermalCircuit(k) {
  const fuel=innerPart(k,'fuel',[-.78,1.68,-.84]),boiler=innerPart(k,'boiler',[.02,1.66,-.90]);
  const turbine=innerPart(k,'turbine',[-.45,.68,.91]),gen=innerPart(k,'generator',[.64,.68,.91]);
  const cond=innerPart(k,'condenser',[-.27,.32,1.32]),pump=innerPart(k,'pump',[.47,.38,.05]);
  const cooling=innerPart(k,'cooling',[4.10,.32,1.76]),chimney=innerPart(k,'chimney',[2.18,2.91,-2.65]);
  for(const x of [.02,2.29]){
    const y=.69,z=.87;
    flowPipe(k,fuel,[[-.48,1.81,-.85],[x-.44,1.80,-.65],[x-.44,.71,-.65],[x-.08,.65,-.81]],.09,0x4f5554,0xb2a382);
    for(let n=0;n<5;n++){
      const flame=group(k,boiler);flame.position.set(x-.42+n*.21,.53,-.87);
      k.cyl(flame,[0,.21,0],.025,.16,.45,n%2?0xd99239:0xbc6837,8);
      k.animate(a=>flame.scale.y=.91+.17*Math.sin(3*a+n));
    }
    const bank=[];
    for(let n=0;n<8;n++){
      const px=x-.47+n*.135;
      bank.push([px,n%2?2.25:.84,-.94],[px,n%2?.84:2.25,-.94]);
    }
    flowPipe(k,boiler,bank,.046,0xb58757,0xffcb6d,5);
    flowPipe(k,turbine,[[x+.475,.84,-.94],[x+.56,2.46,-.94],[x+.59,2.46,-.44],[x+.59,1.33,.24],[x-.45,1.33,.24],[x-.45,y,z]],.066,0xbb7847,0xffdf99);
    machineTrain(k,turbine,x+.11,y,z,.67,gen);
    k.box(cond,[x-.27,.30,1.31],[.77,.32,.36],0x659b9e);
    flowPipe(k,cond,[[x-.25,.63,z],[x-.24,.45,1.15],[x-.24,.36,1.30]],.095,0x889d9c,0xdce6dc,1);
    k.cyl(pump,[x+.47,.31,.05],.117,.12,.22,0x4f7990);
    flowPipe(k,pump,[[x+.08,.29,1.32],[x+.47,.29,1.32],[x+.47,.31,.05],[x-.47,.31,.05],[x-.47,.84,-.94]],.051,0x4987aa,0xacdeee,3);
    flowPipe(k,cooling,[[4.21,.22,2.32],[4.21,.24,1.81],[x-.56,.24,1.81],[x-.56,.29,1.31]],.055,0x3b8991,0xa3e6d9,3);
    flowPipe(k,cooling,[[x-.01,.36,1.31],[x-.01,.32,1.65],[4.78,.32,1.65],[4.78,.22,2.32]],.054,0x6b9890,0xd6dfac,3);
  }
  flowPipe(k,chimney,[[.02,2.22,-1.11],[.02,1.14,-1.85],[-.18,.96,-2.69],[1.18,.96,-2.69],[2.18,.82,-2.65],[2.18,3.85,-2.65]],.088,0x697777,0xd8d9c6,4);
}
function buildThermal(k){
  base(k,0xbfc7be);
  const port=k.part('wharf',[-3.47,1.48,2.21]), storage=k.part('coal-handling',[-4.61,1.15,.02]);
  const boiler=k.part('boiler-block',[.07,2.71,-.85]), hall=k.part('turbine-hall',[2.01,1.55,.85]);
  const cleaning=k.part('flue',[1.77,3.91,-2.55]), cooling=k.part('river-cooling',[4.25,.40,2.14]);
  const out=k.part('export',[5.54,.86,.11]);
  k.shell(boiler); k.shell(hall); k.shell(cleaning); k.shell(cooling);
  k.box(port,[0,-.015,3.16],[14.1,.12,1.78],0x6a9c9e);
  riverMarks(k,port,-6.9,6.6,2.44,3.97,.048);
  k.box(port,[0,.10,2.24],[14.1,.36,.21],C.stone);
  road(k,k.root,.30,1.69,12.48,.34,.012);road(k,k.root,3.92,-.10,.34,3.58,.012);
  k.box(port,[-3.57,.20,2.44],[5.51,.15,.59],C.concrete);
  for(const x of [-5.73,-4.78,-3.81,-2.84,-1.87])k.cyl(port,[x,.08,2.62],.065,.065,.22,C.dark,10);
  dockCrane(k,port,-4.53,2.36);dockCrane(k,port,-2.66,2.36);
  ship(k,port,-3.67,.065,3.26,4.14,.76,true);
  // A front-open bay makes the covered coal stockpile distinguishable from the steam buildings.
  k.box(storage,[-4.88,.12,-.60],[2.77,.25,2.4],C.concrete);
  // Cross section ribs define the opening; retain the roof's rear and side mass.
  const archRoof=[];
  for(let i=0;i<=18;i++){
    const a=Math.PI*i/18,xx=-4.85+1.36*Math.cos(a),yy=.43+.97*Math.sin(a);
    archRoof.push([[xx,yy,-1.82],[xx,yy,.52]]);
  }
  ribbon(k,storage,archRoof,0x879ca3);
  for(const z of [-1.82,-1.18,-.54,.10,.52]){
    const curve=[];
    for(let j=0;j<=16;j++){const a=Math.PI*j/16;curve.push([-4.85+1.36*Math.cos(a),.45+.975*Math.sin(a),z]);}
    k.line(storage,curve,C.dark);
  }
  k.box(storage,[-4.85,.29,-1.76],[2.65,.42,.12],C.stone);
  for(const dx of [-.63,.03,.66]){
    const mound=k.mesh(storage,new k.THREE.IcosahedronGeometry(.53,1),0x41484a,[-4.85+dx,.31,.28]);
    mound.scale.set(1.1,.72,1.05);
  }
  conveyor(k,storage,[-3.50,.67,2.32],[-4.52,.85,.33],0x9a855c);
  conveyor(k,storage,[-3.55,.64,-.76],[-.48,1.81,-.85],0x9a855c);
  for(const x of [.02,2.29])boilerEnvelope(k,boiler,x,-.92);
  shed(k,hall,1.19,.88,4.72,1.35,1.15,0xd6d0c5,0x929ea1,.06);
  for(const x of [-.78,.24,1.27,2.29,3.17])k.box(hall,[x,.62,1.57],[.13,1.12,.08],0xb68973);
  for(const x of [.02,2.29]){
    k.rod(hall,[x+.59,2.46,-.44],[x+.59,1.33,.24],.073,C.steel);
    k.rod(hall,[x+.59,1.33,.24],[x-.45,1.33,.24],.073,C.steel);
  }
  for(const x of [-.18,1.18]){
    k.box(cleaning,[x,.49,-2.68],[.86,.75,1.06],C.concrete);
    for(let j=0;j<4;j++)k.box(cleaning,[x,.9,-3.01+j*.21],[.9,.085,.065],C.steel);
    k.cyl(cleaning,[x+.45,.69,-2.22],.29,.31,1.13,0xbfc5bb,16);
    k.box(cleaning,[x+.28,.84,-1.95],[.47,.17,.60],C.steel);
  }
  const cx=2.18,cz=-2.65;
  k.cyl(cleaning,[cx,.32,cz],.37,.48,.62,C.concrete,32);
  k.cyl(cleaning,[cx,2.06,cz],.20,.35,3.56,0xd1cebf,36);
  for(const y of [2.80,3.26,3.70]){const r=.35-(y-.28)/3.56*.15;k.cyl(cleaning,[cx,y,cz],r+.002,r+.011,.22,0xb76251,36);}
  k.cyl(cleaning,[cx,3.85,cz],.20,.21,.06,C.light,28);
  k.cyl(cleaning,[cx,3.883,cz],.15,.15,.008,C.dark,28);
  k.box(cooling,[4.5,.24,1.97],[1.13,.48,.64],C.concrete);
  for(const dx of [-.27,.0,.27])k.box(cooling,[4.5+dx,.22,2.307],[.17,.22,.04],C.glass);
  pulse(k,cooling,[[4.21,.07,2.91],[4.21,.117,2.38],[4.21,.21,2.35]],C.foam,.036,2);
  pulse(k,cooling,[[4.78,.21,2.35],[4.78,.117,2.38],[4.78,.07,2.91]],0xe2c2a5,.036,2);
  thermalCircuit(k);
  transformer(k,out,5.34,.22,.02);
  for(const x of [-6.38,-5.71,4.63,5.42,6.21])tree(k,k.root,x,-3.28,.85);
}

export const majorSites = {
  hydro: {
    station: '三峡水电站', location: '湖北宜昌 · 长江西陵峡',
    description: '把视角转向大坝下游，沿坝身可看到中间的泄洪段和两侧的坝后厂房。上游水流只有经过水轮机、推动转轮的那一部分才参与发电。左岸的船闸和升船机帮助船舶跨越水位落差。',
    scale: '坝轴线在模型中缩短，坝高、闸室宽度和厂房开口作了放大。闸门和厂房按代表性单元绘制。场景展示两座地面厂房，地下电站及电源电站在文字中说明。',
    interiorNote:'从坝的上游侧找进水口，沿蓝管穿过坝体，在厂房内观察水轮机和正上方的发电机，最后跟随尾水回到长江。',
    interiorParts:[
      part('intake','坝上游进水口','引库水进入坝体','进水口设在高水位一侧。拦污栅拦截漂浮物，水从这里进入机组的压力管道。'),
      part('penstock','坝内压力管道','把水引向坝后机组','剖开混凝土，可以沿蓝色管道从高处向下追踪水流，到达厂房内的水轮机。浅色移动标记表示流向。'),
      part('runner','水轮机转轮','将水流能量转为旋转的机械能','水流进入转轮，推动叶片和竖直主轴转动。转轮位于发电机下方，排出的水向下进入尾水通道。'),
      part('generator','立轴发电机','用同一根竖轴带动磁极转动','位于厂房上层的转子随水轮机一起转动。固定的定子绕组中产生感应电压。'),
      part('tailrace','尾水通道','把流过转轮的水送回下游','水离开转轮后先向下，再沿尾水通道排回长江。中央的泄洪道是另一条水路。')
    ],
    facts:['坝轴线长 2309.47 米','最大坝高 181 米','总装机容量 2250 万千瓦'],
    sources:[
      source('中国三峡集团 · 三峡枢纽工程有哪些主要建筑物？','https://www.ctg.com.cn/sxjt/sxgc4/bwsx/2024081104052424463/index.html'),
      source('中国三峡集团 · 三峡电站的供电范围','https://www.ctg.com.cn/sxjt/sxgc4/bwsx/2024081104052461958/index.html'),
      source('中国三峡集团 · 三峡升船机主体结构及功能','https://www.ctg.com.cn/sxjt/kjkp/kpsx/ztsx/2024081104052559713/index.html')
    ],
    parts:[
      part('dam','混凝土重力坝','挡水形成水位差','转到侧面，观察坝体上窄下宽的截面。重力坝主要靠自身重量承受水压力，坝后两座厂房利用上下游水位差发电。'),
      part('reservoir','上游库区与尾水','观察发电水头','大坝上游水面明显高于下游。水通过水轮机后从尾水通道回到江中。模型两侧绿色山坡表现峡谷地形。'),
      part('powerhouse','左右岸坝后厂房','水轮机与发电机在这里工作','两座地面厂房靠近坝后。真实工程的左、右岸地面电站分别安装 14 台、12 台 70 万千瓦机组，右岸另有 6 台同容量地下机组。打开原位透视，可观察坝后厂房下层的水轮机带动上层发电机。'),
      part('spillway','中部泄洪坝段','泄水和消能','闸门开放时，一部分水经泄洪通道排向下游。模型以部分闸孔泄水为例，白色流迹表示这股水沿泄槽下行。泄洪通道与水轮机通道各有用途。'),
      part('locks','双线五级船闸','船舶逐级克服落差','两条并列通道各有五级闸室。通过向闸室充水或泄水，把室内水位逐步调到相邻一级，船就能沿水阶梯翻越大坝。模型放大了闸室宽度和级间水面差。'),
      part('lift','垂直升船机','船随承船厢升降','船驶入盛水的承船厢，承船厢带着船和水一起垂直升降。观察两排塔柱之间的升降运动，再与旁边五级船闸的逐级过坝比较。'),
      part('export','并网出口','升压后进入电网','水轮发电机输出三相交流电。主变压器升高电压，使同样功率可以用较小电流送出。模型用变压器表示厂内发电与公共电网之间的衔接。')
    ], build:buildHydro
  },
  nuclear:{
    station:'大亚湾核电站',location:'广东深圳 · 大鹏半岛',
    description:'在海湾与山地之间，两台压水堆机组分别利用核裂变供热。观察双穹顶、低而长的汽轮机厂房和滨海冷却环境，再打开原位透视，分辨一回路、二回路和冷却海水。',
    scale:'保留双机组和滨海外观。各机组用一组典型压水堆循环表示；机组间距、管线走向、容器尺寸和电网连接采用教学布局。',
    interiorNote:'透过安全壳和常规岛屋顶，追踪一回路、二回路和凝汽器内的海水。三种流体通过不同通道，到换热面传递能量。',
    interiorParts:[
      part('reactor','反应堆与一回路','把核裂变释放的热送到蒸汽发生器','穹顶内的反应堆给高压水供热。热水经橙红管进入蒸汽发生器，放热后经蓝管返回，形成封闭的一回路。'),
      part('exchanger','蒸汽发生器','通过管壁把热传给二回路水','蒸汽发生器也在穹顶内。两侧水各走自己的通道，二回路水吸热汽化后，蒸汽沿金色管路去汽轮机。'),
      part('steam','二回路汽水管','将蒸汽送到常规岛并收回凝结水','沿暖色主汽管从穹顶内走向汽机房。做功后蒸汽在凝汽器中凝结，凝结水经给水系统返回蒸汽发生器。'),
      part('shaft','汽轮机','二回路蒸汽推动动叶转动','从常规岛透明屋顶下看，金色叶片在二回路蒸汽推动下转动，机械能沿轴传给发电机。'),
      part('generator','同轴发电机','将转动的机械能转换成电能','有色磁极随汽轮机轴旋转，固定的定子绕组中产生交变电压。'),
      part('condenser','凝汽器','使汽轮机乏汽液化','汽轮机排汽在凝汽器的换热管外放热凝结。凝结水重新进入二回路。'),
      part('seawater','滨海冷却管路','从凝汽器带走热量','沿厂房外的两条冷却管观察海水进、出凝汽器。海水在管内流动，与二回路水隔着管壁换热。')
    ],
    facts:['两台百万千瓦级压水堆机组','凝汽器通过海水冷却','所发电能供应广东和香港'],
    sources:[
      source('中电集团 · 大亚湾核电站','https://www.clpgroup.com/en/about/our-business/assets-and-services/chinese-mainland/daya-bay-nuclear-power-station.html'),
      source('香港特区政府保安局 · 大亚湾核电厂','https://www.sb.gov.hk/sc/special/nuclear/Station.html'),
      source('香港核电投资有限公司 · 机组与能量转换','https://www.hknuclear.com/en/dayabay/safetyfacility.html')
    ],
    parts:[
      part('containment','双机组核岛','把核能转化为热能','两座圆柱形穹顶建筑表现两台机组的反应堆安全壳。受控核裂变释放的热量由一回路水带到蒸汽发生器，二回路水在那里吸热产生蒸汽。'),
      part('conventional','常规岛厂房','容纳蒸汽做功设备','核岛输出的是热量。二回路蒸汽在常规岛进入汽轮机膨胀做功。打开原位透视，两座汽机房的屋顶与外墙变透明，可以看到汽轮机与发电机沿同一条轴线布置。'),
      part('shaft','汽轮发电机组','机械能转化为电能','固定导叶导引蒸汽，蒸汽推动转动叶片。汽轮机带着发电机转子旋转，使定子绕组产生感应电压。按播放可观察露出的轴和叶轮。'),
      part('condenser-water','海水冷却','使二回路的乏汽液化','凝汽器内的冷却海水隔着管壁吸热，乏汽凝结成水后回到蒸汽系统。模型以蓝色、暖色流迹区分冷却水吸热前后，一回路水在封闭回路内循环。'),
      part('coast','大鹏半岛海岸','观察滨海选址与冷源','陆侧山地、海岸和开阔海面表现深圳大亚湾的滨海环境。附近的岭澳核电站也属于大亚湾核电基地。本模型选取大亚湾核电站的两台机组。'),
      part('export','并网出口','把电能送往负荷中心','汽轮发电机的电能经升压送入电网，可供应广东和香港。电网将多个电源和多地用户联系起来，家中的用电由电网共同保障。')
    ],build:buildNuclear
  },
  thermal:{
    station:'上海外高桥第三发电厂',location:'上海浦东 · 长江口',
    description:'一艘运煤船靠泊长江岸边。沿抓斗卸船机、输煤栈桥、高大的锅炉房和较低的汽轮机厂房前进，煤的化学能在这里依次转化为内能、机械能、电能。',
    scale:'保留滨江卸煤、双机组主厂房和烟囱。炉内受热面、汽机叶片及换热件作了放大；省略部分再热级与辅助设备，各段管线按教学比例缩短。',
    interiorNote:'打开主厂房后沿暖色主汽管去汽轮机，沿蓝色给水管回锅炉，再找独立进出长江的冷却水路。',
    interiorParts:[
      part('fuel','制粉与燃料通道','将煤粉送入炉膛','燃煤经输送、制粉后进入燃烧器。观察栈桥末端进入锅炉房的燃料通道，图中将磨煤和分配过程合并。'),
      part('boiler','直流锅炉与受热管','将煤的化学能传给水','燃料在炉膛燃烧放热。给水沿受热面连续流动并受热，形成驱动汽轮机的高温高压蒸汽。'),
      part('turbine','汽轮机与主汽管','蒸汽膨胀推动汽轮机','金色主汽管从锅炉进入汽机房。蒸汽将能量传给动叶，驱动汽轮机和发电机共用的转轴。'),
      part('generator','交流发电机','机械能转化为电能','沿蒸汽轮机的轴看向发电机，磁极随轴旋转，定子绕组中产生交变电压。'),
      part('condenser','凝汽器','让乏汽在换热管外凝结','汽轮机排出的蒸汽在凝汽器中放热凝结，热量穿过管壁传给流动的江水。'),
      part('pump','给水泵与回水管','把水加压送回锅炉','凝结水经泵重新进入锅炉受热面，构成汽水循环。此处将凝结水泵与给水泵合并显示。'),
      part('cooling','江水直流冷却','独立的冷却水路进出长江','江水经取水设施进入凝汽器的换热管，带走热量后排回江中。它与循环使用的锅炉给水隔管换热。'),
      part('chimney','烟道与烟囱','排出经过净化的烟气','炉膛烟气经过厂房后方的处理设备，最后由烟囱排出。观察它与主蒸汽的两条不同路径。')
    ],
    facts:['两台 100 万千瓦燃煤机组','超超临界直流锅炉','配套 5 万吨级卸煤码头'],
    sources:[
      source('国家能源局 · 浦东：三个电厂一台戏','https://www.nea.gov.cn/2018-11/15/c_137607966.htm'),
      source('上海市政府 · 外高桥第三发电公司卸煤码头批复','https://www.shanghai.gov.cn/nw39224/20200821/0001-39224_37824.html'),
      source('浦东新区政府 · 项目环评所附三期竣工环保验收，第 123 页','https://www.pudong.gov.cn/zwgk/14464.gkml_ywl_wsgs_hbspgs/2023/184/311992/e3bcb8c22d0a456da44dceee1723f677.pdf#page=123')
    ],
    parts:[
      part('wharf','江岸卸煤码头','接收水运燃煤','运煤船把燃料送至江岸。桥式卸船机的抓斗从船舱取煤，再送入陆上输煤系统。动画用沿吊臂移动的抓斗表示船与岸之间的装卸过程。'),
      part('coal-handling','煤场与输煤栈桥','储存并连续供应燃料','燃煤可先进入煤场储存，再通过带式输送设备进入备煤和制粉设备。拱形煤棚及缩短的栈桥表示储运环节，钢桁架托住架空的输送带。'),
      part('boiler-block','两座锅炉主厂房','燃烧放热并产生高参数蒸汽','外高桥三期建设两台超超临界机组。直流锅炉让给水流过受热面获得热量并成为高温蒸汽。观察两座高耸锅炉房与外侧支承框架。'),
      part('turbine-hall','汽轮机厂房','蒸汽做功带动发电机','锅炉送来的高温高压蒸汽进入汽轮机，推动转轴。发电机和汽轮机沿轴布置，低而长的厂房容纳整列设备。打开原位透视，可在厂房里追踪蒸汽、回水和机械能的去向。'),
      part('flue','净化装置和烟囱','净化并排出燃烧烟气','沿锅炉后的烟道观察净化设备和烟囱。燃煤烟气需经过除尘、脱硫、脱硝等处理。烟气沿此路径离开，驱动汽轮机的蒸汽则在汽水系统内循环。'),
      part('river-cooling','江水冷却示意','把凝汽器的余热传给江水','直流冷却系统取用江水，让其流经凝汽器带走热量，再排回水体。锅炉给水及凝结水在独立的汽水系统内循环。'),
      part('export','并网出口','向公共电网输出电能','负载接通时，发电机可持续输出电能。经厂内升压和并网环节，电能送入电网，供给城市和工业负荷。')
    ],build:buildThermal
  }
};
