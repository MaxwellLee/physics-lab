import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// A small studio environment gives the copper and machined surfaces readable reflections.
function studioEnvironment() {
  const w = 128,
    h = 64,
    data = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = y / h,
        light = v > 0.56 && v < 0.88 && ((u > 0.12 && u < 0.25) || (u > 0.66 && u < 0.83));
      const level = light ? 2.8 : 0.14 + 0.5 * v,
        j = 4 * (y * w + x);
      data.set([level * 0.91, level, level * 1.07, 1], j);
    }
  const map = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
  map.mapping = THREE.EquirectangularReflectionMapping;
  map.needsUpdate = true;
  return map;
}
export function createViewer(viewport, onPick, onOrbit) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  const canvas = renderer.domElement;
  renderer.setClearColor(0xffffff, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .97;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  viewport.prepend(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-5, 5, 4, -4, .1, 120);
  scene.environment = studioEnvironment();
  scene.environmentIntensity = .72;
  scene.add(new THREE.HemisphereLight(0xf4f8ff, 0x8a8276, 1.5));
  let keyLight;
  for (const [x, y, z, power, color] of [
    [-5, 9, 6, 2.3, 0xffedd6], [5, 5, -6, 1.65, 0xdeefff], [4, 2, 8, .8, 0xf3f9ff],
  ]) {
    const light = new THREE.DirectionalLight(color, power);
    light.position.set(x, y, z);
    if (!keyLight) {
      keyLight = light;
      keyLight.shadow.mapSize.set(1024, 1024);
      Object.assign(keyLight.shadow.camera, { left:-8, right:8, top:7, bottom:-7, near:.3, far:28 });
      keyLight.shadow.camera.updateProjectionMatrix();
      keyLight.shadow.normalBias = .018;
      keyLight.shadow.bias = -.00035;
    }
    scene.add(light);
  }
  const grid = new THREE.GridHelper(36, 48, 0x8ca6bb, 0xb2c7d4);
  grid.material.transparent = true;
  grid.material.opacity = .28;
  grid.material.depthWrite = false;
  scene.add(grid);
  const contactFloor = new THREE.Mesh(new THREE.PlaneGeometry(36,36), new THREE.ShadowMaterial({opacity:.10,depthWrite:false}));
  contactFloor.rotation.x = -Math.PI / 2;
  contactFloor.receiveShadow = true;
  scene.add(contactFloor);

  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minZoom = .65;
  controls.maxZoom = 5.5;
  controls.maxPolarAngle = Math.PI * .84;
  const anchor = viewport.querySelector('#anchor');
  const pinLayer=viewport.querySelector('#map-pins');
  let pins=[];
  function setPins(parts){
    pinLayer.replaceChildren();
    pins=parts.map((part,i)=>{
      const b=document.createElement('button');b.className='map-pin';b.textContent=String(i+1);
      b.title=part.name;b.setAttribute('aria-label',part.name);
      b.onclick=()=>onPick(part.id);pinLayer.append(b);return {id:part.id,button:b};
    });
    dirty=true;
  }
  const crankTag = viewport.querySelector('#crank-tag');
  const crankLeader = document.createElement('span');
  crankLeader.className = 'crank-leader';crankLeader.hidden = true;
  viewport.append(crankLeader);
  const raycaster = new THREE.Raycaster();
  const center = new THREE.Vector3();
  const projected = new THREE.Vector3();
  let model, selected, mode, focused = false, frontal = false, dirty = true;
  let height = 1, width = 1, frameWidth = 9, frameHeight = 6;
  let crankEvents, drag, pickStart;
  controls.addEventListener('change', () => { dirty = true; });
  controls.addEventListener('start', () => { frontal = false; onOrbit(); });

  function updateProjection() {
    const aspect = width / height;
    const half = Math.max(frameHeight / 2, frameWidth / (2 * aspect));
    Object.assign(camera, { left: -half * aspect, right: half * aspect, top: half, bottom: -half });
    camera.updateProjectionMatrix();
  }
  function resize() {
    width = Math.max(1, viewport.clientWidth);
    height = Math.max(1, viewport.clientHeight);
    renderer.setSize(width, height, false);
    updateProjection();
    dirty = true;
  }
  new ResizeObserver(resize).observe(viewport);

  // Fit the projections of the individual assemblies. Projecting the enclosing
  // world-axis box also includes all its empty corners at an oblique viewpoint.
  function fitOverview() {
    model.group.updateWorldMatrix(true, true);
    camera.updateMatrixWorld();
    const bounds = new THREE.Box3();
    const transform = new THREE.Matrix4();
    const componentBounds = new THREE.Box3();
    model.group.traverseVisible((node) => {
      if (!node.isMesh || node.userData.excludeFromFit) return;
      if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
      transform.multiplyMatrices(camera.matrixWorldInverse, node.matrixWorld);
      bounds.union(componentBounds.copy(node.geometry.boundingBox).applyMatrix4(transform));
    });
    if (model.crank?.motionBounds) {
      transform.multiplyMatrices(camera.matrixWorldInverse, model.group.matrixWorld);
      bounds.union(componentBounds.copy(model.crank.motionBounds).applyMatrix4(transform));
    }
    if (bounds.isEmpty()) return;
    const offset = bounds.getCenter(new THREE.Vector3());
    offset.z = 0;
    offset.applyQuaternion(camera.quaternion);
    controls.target.add(offset);
    camera.position.add(offset);
    // Keep a small safety margin around the circuit, moving hand and its labels.
    frameWidth = (bounds.max.x - bounds.min.x) * 1.10;
    frameHeight = (bounds.max.y - bounds.min.y) * 1.16;
  }
  function home(front = false) {
    if (!model) return;
    stopDrag();
    focused = false;
    frontal = front;
    const direction = front ? new THREE.Vector3(0, .04, 14)
      : mode === 'generator' ? new THREE.Vector3(1.05, 7, 13) : mode==='grid'?new THREE.Vector3(1.1,10,15):new THREE.Vector3(6, 6.8, 11);
    controls.target.copy(center);
    camera.position.copy(center).add(direction);
    camera.zoom = 1;
    controls.update();
    fitOverview();
    updateProjection();
    controls.update();
    dirty = true;
  }
  function setModel(next, id) {
    if (model === next) {
      mode = id;
      dirty = true;
      return;
    }
    stopDrag();
    if (model) scene.remove(model.group);
    model = next;
    mode = id;
    selected = null;
    scene.add(model.group);
    const box = new THREE.Box3().setFromObject(model.group);
    box.getCenter(center);
    grid.position.y = box.min.y - .055;
    const shadows = ['generator','site','equipment','grid'].includes(mode);
    const station=mode!=='generator';
    const radius=station?Math.max(8,box.getSize(new THREE.Vector3()).length()*.56):8;
    Object.assign(keyLight.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,far:radius*5});
    keyLight.shadow.camera.updateProjectionMatrix();
    keyLight.position.set(-5,9,6).multiplyScalar(station?2:1);
    scene.environmentIntensity=station?.52:.72;
    renderer.toneMappingExposure=station?.88:.97;
    keyLight.castShadow = renderer.shadowMap.enabled = contactFloor.visible = shadows;
    contactFloor.position.y = grid.position.y - .006;
    if(shadows) model.group.traverse(node=>{
      if(node.isMesh && node.material?.isMeshStandardMaterial && !node.material.transparent)
        node.castShadow = node.receiveShadow = true;
    });
    resize();
    home();
  }
  function focusPart() {
    const target = model?.anchors[selected];
    if (!target) return;
    stopDrag();
    const world = model.group.localToWorld(target.clone());
    const direction = camera.position.clone().sub(controls.target).normalize();
    controls.target.copy(world);
    camera.position.copy(world).addScaledVector(direction, 14);
    if (mode === 'equipment') {
      const assembly = model.group.children.find(node => node.userData.part === selected);
      const extent = assembly ? new THREE.Box3().setFromObject(assembly).getSize(new THREE.Vector3()).length() : 3;
      camera.zoom = THREE.MathUtils.clamp(frameWidth / Math.max(2,extent * 1.5), 2, 5.2);
    } else camera.zoom = selected === 'base' ? 1.42 : 2.25;
    focused = true;
    updateProjection();
    controls.update();
    dirty = true;
  }
  function setPart(id, name, preserveView = false) {
    selected = id;
    anchor.querySelector('b').textContent = name;
    if (focused && !preserveView) focusPart();
    dirty = true;
  }
  function projectPoint(local) {
    projected.copy(local);
    model.group.localToWorld(projected);
    projected.project(camera);
    return new THREE.Vector2((1 + projected.x) * width / 2, (1 - projected.y) * height / 2);
  }
  function inView(p) {
    return p.x > 4 && p.x < width - 4 && p.y > 4 && p.y < height - 4;
  }
  function draw(force = false) {
    if (!model || (!dirty && !force)) return;
    dirty = false;
    renderer.render(scene, camera);
    const placed=[];
    for(const {id,button} of pins){
      const position=model.anchors[id];
      if(!position||id===selected){button.hidden=true;continue;}
      const p=projectPoint(position);
      button.hidden=!inView(p)||p.y<26||p.y>height-26||placed.some(q=>q.distanceTo(p)<20);
      if(!button.hidden){button.style.left=p.x+'px';button.style.top=p.y+'px';placed.push(p);}
    }
    if (model.anchors[selected]) {
      const p = projectPoint(model.anchors[selected]);
      anchor.hidden = !inView(p) || (selected === 'drive' && !!model.crank && document.body.dataset.drive === 'manual');
      anchor.style.left = p.x + 'px';
      anchor.style.top = p.y + 'px';
      anchor.classList.toggle('left', p.x > width * .68);
    } else anchor.hidden = true;
    if (crankTag) {
      const p = model.crank && projectPoint(model.crank.handle);
      crankTag.hidden = !p || !inView(p) || !!drag || document.body.dataset.drive !== 'manual';
      crankLeader.hidden=crankTag.hidden;
      if (p && !crankTag.hidden) {
        const boxWidth=crankTag.offsetWidth, boxHeight=crankTag.offsetHeight;
        const offset=THREE.MathUtils.clamp(height*.14,35,79);
        const left=THREE.MathUtils.clamp(p.x+offset*.75,5,width-boxWidth-5);
        const top=p.y>offset+boxHeight+6 ? p.y-offset-boxHeight : Math.min(height-boxHeight-5,p.y+offset);
        crankTag.style.left=left+'px';crankTag.style.top=top+'px';
        const dx=THREE.MathUtils.clamp(p.x,left+5,left+boxWidth-5)-p.x;
        const dy=(top<p.y ? top+boxHeight : top)-p.y;
        crankLeader.style.left=p.x+'px';crankLeader.style.top=p.y+'px';
        crankLeader.style.width=Math.hypot(dx,dy)+'px';
        crankLeader.style.transform='rotate('+Math.atan2(dy,dx)+'rad)';
      }
    }
  }
  function hits(event) {
    const b = canvas.getBoundingClientRect();
    raycaster.setFromCamera({x: 2*(event.clientX-b.left)/b.width-1, y:1-2*(event.clientY-b.top)/b.height},camera);
    return raycaster.intersectObject(model.group, true).filter(hit => {
      if (hit.object.userData.pickThrough) return false;
      for(let n=hit.object; n; n=n.parent) if(!n.visible) return false;
      return true;
    });
  }
  function ancestorData(object,key) {
    for(let n=object; n; n=n.parent) if(n.userData[key]) return n.userData[key];
  }
  function pointerInViewport(event) {
    const b = canvas.getBoundingClientRect();
    return new THREE.Vector2(event.clientX-b.left,event.clientY-b.top);
  }
  function gripHit(event,p,handle) {
    if (crankTag?.contains(event.target)) return true;
    const topHit = hits(event).find(hit=>ancestorData(hit.object,'part') || ancestorData(hit.object,'crankGrip'));
    if (topHit && ancestorData(topHit.object,'crankGrip')) return true;
    const radius = event.pointerType==='touch' ? 26 : 16;
    return p.distanceTo(handle)<radius && (!topHit || ancestorData(topHit.object,'part')==='drive');
  }
  // The screen image of a circular crank is generally an ellipse. Resolving
  // the pointer in the projected radial/tangential basis preserves its true
  // angular displacement even when the camera looks diagonally at the wheel.
  function crankFrame(crank) {
    const handle = crank.handle.clone();
    const axis = crank.axis.clone().normalize();
    const centerOnPlane = crank.center.clone().addScaledVector(axis, handle.clone().sub(crank.center).dot(axis));
    const radius = handle.clone().sub(centerOnPlane);
    const tangent = new THREE.Vector3().crossVectors(axis,radius);
    const c = projectPoint(centerOnPlane);
    const u = projectPoint(handle).sub(c);
    const v = projectPoint(centerOnPlane.add(tangent)).sub(c);
    let determinant = u.cross(v);
    // At an edge-on viewpoint the projected ellipse collapses to a segment.
    // Supply a circular gesture area around the grip in that case.
    let origin=c;
    if(Math.abs(determinant)<.15*Math.max(u.lengthSq(),v.lengthSq()) || Math.abs(determinant)<1){
      const facing = axis.transformDirection(model.group.matrixWorld).dot(camera.getWorldDirection(new THREE.Vector3()));
      const handed = facing<=0 ? -1 : 1;
      const r = Math.max(26,u.length(),v.length());
      const radial = u.length()>8 ? u.clone().normalize() : new THREE.Vector2(1,0);
      origin=projectPoint(handle).addScaledVector(radial,-r);
      u.copy(radial).multiplyScalar(r); v.set(-radial.y,radial.x).multiplyScalar(r*handed);
      determinant=u.cross(v);
    }
    return {origin,u,v,determinant};
  }
  function pointerPhase(point,state) {
    const delta=point.clone().sub(state.frame.origin).add(state.offset);
    const a=delta.cross(state.frame.v)/state.frame.determinant;
    const b=state.frame.u.cross(delta)/state.frame.determinant;
    return Math.hypot(a,b)<.16 ? null : Math.atan2(b,a);
  }
  function stopDrag() {
    if(!drag) return;
    const id=drag.id;
    drag=null;
    controls.enabled=true;
    if(viewport.hasPointerCapture(id)) viewport.releasePointerCapture(id);
    delete viewport.dataset.cranking;
    crankEvents?.end?.();
    dirty=true;
  }
  viewport.addEventListener('pointerdown', event=>{
    if(!event.isPrimary || event.button!==0 || !model?.crank || !crankEvents) return;
    const p=pointerInViewport(event);
    const handle=projectPoint(model.crank.handle);
    if(!gripHit(event,p,handle)) return;
    const frame=crankFrame(model.crank);
    if(crankEvents.start?.(event.timeStamp)===false) return;
    event.preventDefault();event.stopPropagation();
    pickStart=null;
    controls.enabled=false;
    drag={id:event.pointerId, frame,offset:handle.clone().sub(p),phase:0};
    viewport.setPointerCapture(event.pointerId);
    viewport.dataset.cranking='true';
    dirty=true;
  },true);
  viewport.addEventListener('pointermove',event=>{
    if(!drag || drag.id!==event.pointerId) return;
    const phase=pointerPhase(pointerInViewport(event),drag);
    if(phase!==null && drag.phase!==null){
      const delta=phase-drag.phase;
      crankEvents.move?.(Math.atan2(Math.sin(delta),Math.cos(delta)),event.timeStamp);
    }
    if(drag) drag.phase=phase;
    event.preventDefault();
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture']){
    viewport.addEventListener(name,event=>{if(drag?.id===event.pointerId) stopDrag();});
  }
  window.addEventListener('blur',stopDrag);
  document.addEventListener('visibilitychange',()=>{if(document.hidden) stopDrag();});
  canvas.addEventListener('pointerdown',event=>{
    pickStart=event.isPrimary ? pointerInViewport(event) : null;
  });
  canvas.addEventListener('pointercancel',()=>{pickStart=null;});
  canvas.addEventListener('pointerup',event=>{
    if(!pickStart || !model) return;
    const moved=pickStart.distanceTo(pointerInViewport(event));
    pickStart=null;
    if(moved>5) return;
    for(const hit of hits(event)){
      const id=ancestorData(hit.object,'part');
      if(id && (mode === 'generator' || pins.some(pin=>pin.id===id))){onPick(id);break;}
    }
  });
  viewport.addEventListener('keydown',event=>{
    if(event.target!==viewport || !['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-'].includes(event.key)) return;
    event.preventDefault();
    frontal=false; onOrbit();
    if(event.key.startsWith('Arrow')){
      const sphere=new THREE.Spherical().setFromVector3(projected.copy(camera.position).sub(controls.target));
      sphere.theta += event.key==='ArrowLeft'?-.14:event.key==='ArrowRight'?.14:0;
      sphere.phi=THREE.MathUtils.clamp(sphere.phi+(event.key==='ArrowUp'?-.10:event.key==='ArrowDown'?.10:0),.08,controls.maxPolarAngle);
      camera.position.copy(projected.setFromSpherical(sphere)).add(controls.target);
    } else{
      camera.zoom=THREE.MathUtils.clamp(camera.zoom*(event.key==='-'?.86:1.16),controls.minZoom,controls.maxZoom);
      camera.updateProjectionMatrix();
    }
    controls.update(); dirty=true;
  });
  return {
    setModel, setPart, setPins, home, draw, focusPart,
    installCrankDrag(callbacks){stopDrag();crankEvents=callbacks;},
    cancelCrankDrag:stopDrag,
    toggleView(){home(!frontal);return frontal;},
    invalidate(){dirty=true;}
  };
}
