import { createLandscape } from './plants.js';

export const gridParts = [
  {id:'source',name:'电厂出力',role:'把电能送到并网环节',detail:'左端保留所选电厂的缩略全景。旁边单独放大了升压环节。旋转发电机输出交流电，光伏阵列的直流电先经逆变器变为交流电。'},
  {id:'boost',name:'并网升压',role:'提高电压，将电能送入电网',detail:'大型电站的主变压器将交流电压升高。输送相同有功功率、功率因数相同时，电压越高，线路电流越小，电阻上的发热损耗越小。小型电站也可就近接入当地配电网。'},
  {id:'line',name:'输电网',role:'电能通过高压架空线送往负荷中心',detail:'铁塔支撑导线，绝缘子把带电导线与塔身隔开。电网中有多个电源和用电点。这里的光点表示所观察的电能输送方向，交流导线内电流的方向随时间交替变化。'},
  {id:'substation',name:'区域变电站',role:'分级降压，把电能分配给不同片区',detail:'进入用电区域后，通过变压器逐级降压。这里将多级变电合并到一个站点，并以 10 kV 配电线路举例。实际电压等级随地区和接入条件而异。'},
  {id:'local',name:'配电变压器',role:'把配电电压降到低压用电等级',detail:'在这个社区示例中，配电变压器将 10 kV 降至 380/220 V。380 V 是两根相线之间的电压，220 V 是一根相线与中性线之间的电压。'},
  {id:'home',name:'居民小区',role:'家庭灯具把电能转为光能和内能',detail:'低压线路经楼栋配电设施和电能表接入住宅。普通家用灯具使用单相 220 V。图中的亮窗代表一个正在照明的家庭。'},
  {id:'school',name:'学校',role:'教室照明和教学设备用电',detail:'以低压供电的学校为例，配电变压器送出的电能经校内配电箱进入照明回路，教室灯具发光。不同规模学校的接入方式可以不同。'},
  {id:'factory',name:'工业用户',role:'车间电动机把电能转为机械能',detail:'此处用较大工厂举例：工厂从 10 kV 配电网受电，自备变压器向低压车间供电，三相 380 V 电动机带动风机转动。'}
];
export const gridRoutes = {
  home: {name:'居民小区',steps:['source','boost','line','substation','local','home'],end:'单相 220 V → 家庭照明'},
  school:{name:'学校',steps:['source','boost','line','substation','local','school'],end:'单相 220 V → 教室照明'},
  factory:{name:'工厂',steps:['source','boost','line','substation','factory'],end:'10 kV 受电 → 厂内降压 → 三相 380 V 电动机'}
};

export function createGrid() {
  let insertStation, clearStation, selectTarget;
  const model=createLandscape(k=>{
    const {THREE:T,box,cyl,rod,part,root}=k;
    const C={pad:0xcbd8d0,asphalt:0x76858a,road:0xd1d6ce,steel:0x6c828a,ink:0x445c65,cream:0xe8ddc9,cyan:0x679da7,glass:0x548295,roof:0x65767a,line:0x3f5869};
    box(root,[0,-.24,0],[20.3,.46,10.3],0xafbdb7);
    box(root,[0,-.015,0],[20.1,.13,10.15],0xdce4d5);
    function road(x,z,w,d){box(root,[x,.061,z],[w,.034,d],C.road);box(root,[x,.083,z],[w-.09,.013,d-.09],C.asphalt);}
    road(1.65,1,15.6,.58);road(4.52,0,.58,8.9);
    for(let x=-5.7;x<9.4;x+=.68)if(Math.abs(x-4.52)>.4)box(root,[x,.095,1],[.30,.009,.038],0xf4f0d1);
    for(let z=-4;z<4.1;z+=.68)if(Math.abs(z-1)>.4)box(root,[4.52,.095,z],[.035,.009,.28],0xf4f0d1);
    const source=part('source',[-7,.8,-1.1]), nursery=new T.Group();source.add(nursery);
    // The model in this inset shares the overview's geometries and materials.
    clearStation=()=>nursery.clear();
    insertStation=station=>{
      nursery.clear();
      const mini=station.group.clone(true);mini.traverse(n=>{if(n.userData.part)n.userData.part='source';});
      const limits=new T.Box3().setFromObject(mini), size=limits.getSize(new T.Vector3()),center=limits.getCenter(new T.Vector3());
      const s=Math.min(4.8/size.x,3.45/size.z,2.5/Math.max(size.y,.1));
      mini.scale.multiplyScalar(s);mini.position.set(-7.55-center.x*s,.33-limits.min.y*s,-.7-center.z*s);nursery.add(mini);
    };
    box(source,[-7.55,.16,-.7],[5.25,.24,4.12],0xf4f5ef);
    const boost=part('boost',[-4.15,.96,-.75]), line=part('line',[-1.72,2.97,-1.68]), sub=part('substation',[2.12,1.05,-1.78]), local=part('local',[4.05,.67,2.04]);
    function transformer(g,x,z,s=1) {
      const unit=new T.Group();unit.position.set(x,.1,z);unit.scale.setScalar(s);g.add(unit);
      box(unit,[0,.085,0],[1.48,.17,1.16],0xafb9b7);
      box(unit,[0,.53,0],[.84,.72,.74],C.cyan);
      for(let i=0;i<8;i++)for(const side of [-1,1])box(unit,[(i-3.5)*.10,.54,side*.42],[.043,.62,.19],C.steel);
      for(const xx of [-.26,0,.26]){
        cyl(unit,[xx,1.03,-.15],.06,.08,.38,C.cream,12);
        for(let j=0;j<4;j++)cyl(unit,[xx,.91+j*.078,-.15],.094,.069,.035,0x8d7562,12);
      }
      const tank=cyl(unit,[0,1.04,.26],.14,.14,.63,C.steel);tank.rotation.z=Math.PI/2;
    }
    transformer(boost,-4.12,-.78);transformer(sub,2.28,-2.02,1.2);transformer(local,3.86,2.08,.77);
    function building(g,x,z,w,h,d,wall,roof,rows=2,cols=5){
      box(g,[x,.10+h/2,z],[w,h,d],wall);box(g,[x,h+.13,z],[w+.12,.105,d+.12],roof);
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
        box(g,[x+w*((i+.55)/cols-.5),.17+h*(j+.53)/rows,z+d/2+.012],[w/cols*.49,h/rows*.36,.026],C.glass);
      }
    }
    function lattice(g,x,z){
      const spans=[[.08,.39],[1.05,.26],[2.11,.16],[2.87,.094]];
      const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
      for(let j=0;j<spans.length-1;j++){
        const [y,r]=spans[j],[yy,rr]=spans[j+1];
        for(let i=0;i<4;i++){
          const [a,b]=corners[i],[c,d]=corners[(i+1)%4];
          rod(g,[x+a*r,y,z+b*r],[x+a*rr,yy,z+b*rr],.033,C.steel,6);
          rod(g,[x+a*r,y,z+b*r],[x+c*rr,yy,z+d*rr],.019,C.steel,5);
          rod(g,[x+c*r,y,z+d*r],[x+a*rr,yy,z+b*rr],.019,C.steel,5);
        }
      }
      for(const [yy,zz] of [[2.88,0],[2.38,.52],[2.38,-.52]]){
        if(zz)rod(g,[x,yy,z],[x,yy,z+zz],.04,C.steel,6);
        if(zz)rod(g,[x,yy-.3,z],[x,yy,z+zz],.035,C.steel,6);
        cyl(g,[x,yy-.095,z+zz],.059,.059,.19,0xb7d7ce,9);
      }
    }
    lattice(line,-2.25,-1.73);lattice(line,.02,-1.73);
    const mainPoints=[];
    function span(a,b,dip){
      const pts=[];for(let i=0;i<=12;i++){const t=i/12;pts.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-4*dip*t*(1-t),a[2]+(b[2]-a[2])*t]);}return pts;
    }
    for(const [offset,h] of [[-.52,2.19],[0,2.69],[.52,2.19]]){
      const pts=[[-4.12,1.33,-.78+.3*offset],[-2.25,h,-1.73+offset],[.02,h,-1.73+offset],[2.28,1.54,-2.02+.3*offset]];
      const path=pts.slice(1).flatMap((p,i)=>span(pts[i],p,.13).slice(i?1:0));
      k.line(line,path,C.line);if(!offset)mainPoints.push(...path);
    }
    building(sub,2.0,-3.33,2.13,.75,.79,0xece5d4,C.roof,1,5);
    const home=part('home',[7.25,1.65,2.98]),school=part('school',[.34,.93,3.41]),factory=part('factory',[7.65,1.18,-2.12]);
    for(const [x,z,h] of [[6.7,2.38,1.9],[8.37,3.59,2.65],[6.38,4.04,1.25]]){
      building(home,x,z,1.12,h,.92,0xe2c9ac,0x717b78,Math.round(h*1.6),3);
      box(home,[x-.26,h+.27,z],[.32,.23,.34],C.cream);
    }
    building(school,.75,3.24,2.95,1.28,.97,0xe6c8a1,0xab6450,2,8);
    box(school,[-1.62,.11,3.25],[1.33,.08,1.99],0xbd7962);
    box(school,[-1.62,.154,3.25],[.97,.01,1.60],0x709e85);
    box(school,[-1.62,.166,3.25],[.95,.012,.03],0xe8eae0);
    building(factory,7.3,-2.9,3.14,1.34,1.62,0xa5bec0,0x748790,1,7);
    for(let i=0;i<4;i++){const r=box(factory,[6.12+i*.78,1.59,-2.9],[.72,.11,1.64],0xa1b3ba);r.rotation.z=.20;}
    transformer(factory,6.0,-1.15,.77);
    const fan=new T.Group();fan.position.set(7.48,1,-1.78);factory.add(fan);
    const ring=new T.Mesh(new T.TorusGeometry(.43,.048,6,32),new T.MeshStandardMaterial({color:C.ink}));ring.position.copy(fan.position);factory.add(ring);
    for(let i=0;i<5;i++){const blade=box(fan,[Math.cos(i*1.257)*.22,Math.sin(i*1.257)*.22,0],[.36,.105,.06],0xce994a);blade.rotation.z=i*1.257+.28;}
    for(const [x,z] of [[-3.15,3.32],[-2.75,3.6],[3.1,4.1],[5.17,3.12],[5.35,3.63],[8.9,1.98],[-4.1,2.25],[-4.8,2.25]]){
      cyl(root,[x,.34,z],.06,.075,.58,0xa1896d,7);
      k.mesh(root,new T.IcosahedronGeometry(.32,1),0x809e72,[x,.81,z]);
    }
    const start=[-5.02,.32,-.74], bushing=mainPoints[0], hub=mainPoints.at(-1);
    const feeder=[[2.85,.13,-1.88],[3.4,.13,-1.88],[3.4,.13,2.08],[3.86,.84,2.08]];
    const homeLine=[[3.86,.84,2.08],[4.85,.16,2.08],[6.48,.16,2.08],[6.7,.5,2.85]];
    const schoolLine=[[3.86,.84,2.08],[2.95,.16,2.08],[.75,.16,2.08],[.75,.46,2.76]];
    const industrial=[[2.85,.13,-1.88],[3.4,.13,-1.88],[3.4,.13,-.55],[6.0,.13,-.55],[6,.97,-1.15],[7.48,.88,-1.78]];
    const warm=0xe59724, quiet=0x7a8f94;
    function indicate(parent,pts){const g=new T.Group();parent.add(g);const ink=new T.LineBasicMaterial({color:warm});const wire=new T.Line(new T.BufferGeometry().setFromPoints(pts.map(p=>new T.Vector3(...p))),ink);g.add(wire);return g;}
    const prefix=[start,bushing,...mainPoints.slice(1),[2.85,.13,-1.88]];
    const paths={home:[...prefix,...feeder.slice(1),...homeLine.slice(1)],school:[...prefix,...feeder.slice(1),...schoolLine.slice(1)],factory:[...prefix,...industrial.slice(1)]};
    k.line(boost,[start,bushing],quiet); k.line(sub,[hub,feeder[0]],quiet);
    for(const [g,path] of [[local,feeder],[home,homeLine],[school,schoolLine],[factory,industrial]])k.line(g,path,quiet);
    const selectedLines=Object.fromEntries(Object.entries(paths).map(([id,pts])=>[id,indicate(root,pts)]));
    const curves={};for(const [id,pts] of Object.entries(paths)){
      const curve=new T.CurvePath();for(let i=1;i<pts.length;i++)curve.add(new T.LineCurve3(new T.Vector3(...pts[i-1]),new T.Vector3(...pts[i])));curves[id]=curve;
    }
    const beadMat=new T.MeshBasicMaterial({color:0xd28213}),beadShape=new T.SphereGeometry(.085,9,7);
    const beads=Array.from({length:9},()=>{const m=new T.Mesh(beadShape,beadMat);m.userData.moving=true;root.add(m);return m;});
    const lights={};
    for(const [id,g,x,y,z] of [['home',home,6.7,1.1,2.856],['school',school,.75,.99,3.747]]){
      const mat=new T.MeshBasicMaterial({color:0xffc568});const strip=new T.Mesh(new T.BoxGeometry(id==='home'?.53:1.24,.14,.025),mat);
      strip.position.set(x,y,z);strip.userData.moving=true;g.add(strip);lights[id]=strip;
    }
    let target='home';
    function animate(angle){
      const p=((angle/(Math.PI*2))%1+1)%1;
      beads.forEach((m,i)=>curves[target].getPointAt((p+i/beads.length)%1,m.position));
      if(target==='factory')fan.rotation.z=angle*3;
    }
    selectTarget=(id,angle=0)=>{
      target=id;for(const [key,obj] of Object.entries(selectedLines))obj.visible=key===id;
      for(const [key,obj] of Object.entries(lights))obj.visible=key===id;
      animate(angle);
    };
    selectTarget('home');k.animate(animate);
  });
  return {...model,insertStation,clearStation,selectTarget};
}
