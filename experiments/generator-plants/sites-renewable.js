const tau = Math.PI * 2;
const part = (id, name, role, detail) => ({ id, name, role, detail });
const offWhite = 0xe7eeeb,
  steel = 0x547280,
  concrete = 0xbac0b6;
const amber = 0xe8ae46,
  marine = 0x4e9aa3,
  navy = 0x31586d;

function group(k, parent, position = [0, 0, 0], moving = false) {
  const g = new k.THREE.Group();
  g.position.fromArray(position);
  if (moving) g.userData.moving = true;
  parent.add(g);
  return g;
}

function insidePart(k, id, point) {
  return k.inside(k.part(id, point));
}

function pipeRun(k, parent, points, radius, color) {
  for (let i = 1; i < points.length; i++) k.rod(parent, points[i-1], points[i], radius, color);
}

// Markers follow actual pipe/cable segments at constant distance per unit phase.
function trace(k, parent, points, color, radius, count = 3) {
  const path = new k.THREE.CurvePath();
  for (let i = 1; i < points.length; i++)
    path.add(new k.THREE.LineCurve3(new k.THREE.Vector3(...points[i-1]), new k.THREE.Vector3(...points[i])));
  const dots = Array.from({length:count}, () => {
    const dot = group(k, parent, [0,0,0], true);
    k.mesh(dot, new k.THREE.SphereGeometry(radius, 8, 6), color);
    return dot;
  });
  k.animate(angle => dots.forEach((dot, i) =>
    dot.position.copy(path.getPoint(k.THREE.MathUtils.euclideanModulo(angle / tau + i/count, 1)))));
}

// A partial stator exposes the moving shaft and poles from the normal inspection angle.
function alternator(k, parent, position, radius, length, alongX, phase) {
  const machine = group(k, parent, position);
  if (alongX) machine.rotation.y = Math.PI / 2;
  k.box(machine, [0,-radius,0], [radius*1.9,radius*0.18,length*1.1], steel);
  const ring = k.mesh(machine, new k.THREE.CylinderGeometry(radius,radius,length,24,1,true,1.37*Math.PI,1.26*Math.PI), 0x287b80);
  ring.rotation.x = Math.PI/2;
  for (let i=0;i<7;i++) {
    const a = (1.38+i*0.205)*Math.PI;
    k.rod(machine,[Math.sin(a)*radius*0.86,-Math.cos(a)*radius*0.86,-length/2],
      [Math.sin(a)*radius*0.86,-Math.cos(a)*radius*0.86,length/2],radius*0.1,0xc57d3d);
  }
  const rotor = group(k, machine, [0,0,0], true);
  k.rod(rotor,[0,0,-length*0.61],[0,0,length*0.61],radius*0.23,steel);
  k.box(rotor,[0,0,0],[radius*1.03,radius*0.42,length*0.83],0xc17b48);
  k.animate(a => { rotor.rotation.z = phase(a); });
}

function lines(k, parent, pairs, color) {
  const geometry = new k.THREE.BufferGeometry();
  geometry.setAttribute('position', new k.THREE.Float32BufferAttribute(pairs.flat(), 3));
  const segments = new k.THREE.LineSegments(geometry, new k.THREE.LineBasicMaterial({ color }));
  parent.add(segments);
}

function foundation(k, color) {
  k.box(k.root, [0, -0.38, 0], [14, 0.38, 8], 0x566875);
  k.box(k.root, [0, -0.12, 0], [13.98, 0.2, 7.98], color);
}

function shed(k, g, x, y, z, w, h, d, roof = 0x557f95) {
  k.box(g, [x, y + h / 2, z], [w, h, d], 0xdbe0d5);
  const roofSlope = Math.atan2(h * 0.2, d / 2);
  for (const side of [-1, 1]) {
    const face = k.box(
      g,
      [x, y + h + h * 0.05, z + side * d * 0.25],
      [w * 1.045, 0.045, (d * 0.53) / Math.cos(roofSlope)],
      roof
    );
    face.rotation.x = side * roofSlope;
  }
  const count = Math.max(3, Math.floor(w / 0.44));
  for (let j = 0; j < count; j++)
    k.box(
      g,
      [x + w * ((j + 0.5) / count - 0.5), y + h * 0.66, z + d / 2 + 0.009],
      [(w / count) * 0.66, h * 0.26, 0.016],
      navy
    );
  k.box(g, [x + w * 0.29, y + h * 0.23, z + d / 2 + 0.012], [w * 0.15, h * 0.46, 0.018], steel);
}

function exportYard(k, g, x, y, z, scale = 1) {
  const assembly = group(k, g, [x, y, z]);
  assembly.scale.setScalar(scale);
  k.box(assembly, [0, 0.08, 0], [2.0, 0.16, 1.25], concrete);
  k.box(assembly, [-0.31, 0.38, 0.02], [0.69, 0.48, 0.55], 0x748e85);
  for (let i = 0; i < 8; i++) k.box(assembly, [-0.66 + i * 0.1, 0.39, 0.32], [0.05, 0.4, 0.14], 0x547875);
  for (let i = 0; i < 3; i++) {
    const x = -0.53 + i * 0.22;
    k.cyl(assembly, [x, 0.76, 0.02], 0.055, 0.075, 0.3, 0x775b4e, 8);
    for (let j = 0; j < 3; j++) k.cyl(assembly, [x, 0.68 + j * 0.075, 0.02], 0.081, 0.06, 0.03, 0x897365, 10);
  }
  for (const z of [-0.43, 0.43]) {
    for (const x of [0.35, 0.82]) k.rod(assembly, [x, 0.13, z], [x, 0.98, z], 0.035, steel);
    k.rod(assembly, [0.3, 0.98, z], [0.89, 0.98, z], 0.035, steel);
  }
  for (const x of [0.35, 0.58, 0.82]) k.rod(assembly, [x, 0.94, -0.43], [x, 0.94, 0.43], 0.022, 0x798790);
}

function windFarm(k) {
  foundation(k, 0x336879);
  // Only the water immediately over the representative seabed cable turns transparent.
  for (const [lo,hi] of [[-6.96,-4.18],[-3.62,4.6]])
    k.box(k.root, [(lo+hi)/2,0.06,-0.02],[hi-lo,0.29,7.88],marine);
  k.box(k.root,[-3.9,0.06,-1.49],[0.56,0.29,4.94],marine);
  k.shell(k.box(k.root,[-3.9,0.06,2.45],[0.56,0.29,2.94],marine));
  k.box(k.root, [5.76, 0.15, 0], [2.45, 0.47, 7.92], 0x9fa889);
  k.box(k.root, [4.6, 0.24, 0], [0.28, 0.4, 7.9], 0xb8b19a);
  const seaMarks = [];
  for (let i = 0; i < 100; i++) {
    const x = -6.8 + ((i * 2.7041) % 11.0),
      z = -3.8 + ((i * 1.7463) % 7.6);
    seaMarks.push([x, 0.213, z], [x + 0.15 + (i % 5) * 0.075, 0.213, z + 0.025]);
  }
  lines(k, k.root, seaMarks, 0x98c6c5);
  const wind = k.part('rotors', [-3.9, 2.57, 1.52]),
    support = k.part('foundation', [-3.9, 0.54, 1.28]);
  const bladeShape = new k.THREE.Shape();
  bladeShape.moveTo(-0.032, 0.08);
  bladeShape.quadraticCurveTo(-0.12, 0.36, -0.09, 0.55);
  bladeShape.quadraticCurveTo(-0.043, 0.92, 0.068, 1.26);
  bladeShape.quadraticCurveTo(0.083, 1.28, 0.082, 1.23);
  bladeShape.quadraticCurveTo(0.052, 0.7, 0.07, 0.33);
  bladeShape.lineTo(0.035, 0.08);
  bladeShape.closePath();
  const bladeGeometry = new k.THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.025,
    bevelEnabled: false,
    curveSegments: 5,
  });
  const stations = [
    [-5.55, -1.12],
    [-2.5, -1.12],
    [0.61, -1.12],
    [3.23, -1.12],
    [-3.9, 1.28],
    [-0.76, 1.28],
    [2.31, 1.28],
  ];
  const drive = insidePart(k, 'windShaft', [-3.9,2.58,1.3]);
  const gen = insidePart(k, 'windGenerator', [-3.9,2.58,0.82]);
  const drop = insidePart(k, 'windDrop', [-3.855,1.39,1.28]);
  stations.forEach(([x, z], n) => {
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6;
      k.rod(
        support,
        [x + 0.39 * Math.cos(a), -0.03, z + 0.39 * Math.sin(a)],
        [x + 0.25 * Math.cos(a), 0.51, z + 0.25 * Math.sin(a)],
        0.047,
        0x778687
      );
    }
    k.cyl(support, [x, 0.55, z], 0.38, 0.35, 0.2, concrete, 16);
    k.cyl(support, [x, 0.64, z], 0.41, 0.41, 0.039, amber, 16);
    const rail = [];
    for (let i = 0; i < 14; i++) {
      const a = (tau * i) / 14,
        b = (tau * (i + 1)) / 14;
      rail.push(
        [x + 0.37 * Math.cos(a), 0.78, z + 0.37 * Math.sin(a)],
        [x + 0.37 * Math.cos(b), 0.78, z + 0.37 * Math.sin(b)]
      );
      if (i % 2 === 0)
        rail.push(
          [x + 0.37 * Math.cos(a), 0.65, z + 0.37 * Math.sin(a)],
          [x + 0.37 * Math.cos(a), 0.78, z + 0.37 * Math.sin(a)]
        );
    }
    lines(k, support, rail, 0xae883b);
    const post = k.cyl(wind, [x, 1.6, z], 0.08, 0.135, 1.92, offWhite);
    const example = n === 4;
    const nacelle = k.box(wind, [x, 2.58, z - (example ? 0.28 : 0.02)],
      example ? [0.64,0.50,1.04] : [0.23,0.19,0.44], offWhite);
    if (example) {
      k.shell(post);
      k.shell(nacelle);
      k.box(drive,[x,2.36,z-0.28],[0.57,0.055,1.0],steel);
      k.rod(drive,[x,2.57,z+0.27],[x,2.57,z-0.34],0.058,amber);
      for (const offset of [0.12,-0.06]) {
        k.box(drive,[x,2.46,z+offset],[0.23,0.14,0.065],navy);
        k.rod(drive,[x,2.57,z+offset-0.038],[x,2.57,z+offset+0.038],0.105,steel);
      }
      alternator(k,gen,[x,2.57,z-0.50],0.197,0.41,false,a=>a*3+n*0.74);
      const cablePath = [[x+0.14,2.5,z-0.52],[x+0.045,2.4,z],[x+0.045,0.32,z],
        [x+0.045,0.015,z+0.25],[x+0.045,0.015,3.94],[x+0.045,-0.21,4.025]];
      pipeRun(k,drop,cablePath,0.037,0xb1783f);
      trace(k,drop,cablePath,0xffcf64,0.056,4);
    }
    const rotor = group(k, wind, [x, 2.57, z + 0.24], true);
    const hub = k.cyl(rotor, [0, 0, 0.026], 0.08, 0.13, 0.17, offWhite, 16);
    hub.rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) {
      const blade = k.mesh(rotor, bladeGeometry.clone(), offWhite, [0, 0, 0]);
      blade.rotation.z = (tau * i) / 3;
    }
    k.animate((a) => {
      rotor.rotation.z = a * 3 + n * 0.74;
    });
  });
  const bridge = k.part('bridge', [-2.18, 1.32, -3.06]);
  k.box(bridge, [-0.64, 0.85, -3.06], [12.4, 0.22, 0.5], 0xa8b3b0);
  k.box(bridge, [-0.64, 0.978, -3.06], [12.38, 0.039, 0.45], 0x61757b);
  for (const z of [-3.31, -2.81]) k.rod(bridge, [-6.8, 1.02, z], [5.55, 1.02, z], 0.036, concrete);
  for (let i = 0; i < 12; i++) k.box(bridge, [-6.55 + i * 1.03, 0.47, -3.06], [0.15, 0.72, 0.34], concrete);
  for (const x of [-2.18, 0.72]) {
    for (const sign of [-1, 1])
      k.rod(bridge, [x, 0.79, -3.06 + sign * 0.22], [x, 1.73, -3.06], 0.055, concrete);
    k.rod(bridge, [x, 1.66, -3.06], [x, 2.2, -3.06], 0.065, concrete);
    for (let j = 1; j <= 5; j++)
      for (const sign of [-1, 1])
        k.rod(bridge, [x, 1.66 + j * 0.1, -3.06], [x + sign * j * 0.25, 1.01, -3.06], 0.012, 0xabb9bf);
  }
  const cable = k.part('cable', [-1.6, -0.24, 3.95]);
  k.box(cable, [-1.15, -0.24, 3.96], [11.63, 0.23, 0.095], 0x7c6e5d);
  for (let i = 0; i < 3; i++)
    k.rod(
      cable,
      [-5.95, -0.28 + i * 0.06, 4.024],
      [4.52, -0.28 + i * 0.06, 4.024],
      0.023,
      [0xe8af55, 0xa6d5d1, 0xd48461][i]
    );
  const yard = k.part('export', [5.65, 1.0, 0.9]);
  shed(k, yard, 5.65, 0.388, -0.76, 1.57, 0.65, 1.19);
  exportYard(k, yard, 5.6, 0.39, 1.16, 0.94);
}

function panelRows(k, parent, fields, major = true) {
  const tilt = 0.32,
    cc = Math.cos(tilt),
    ss = Math.sin(tilt),
    seams = [];
  for (const [x, z, w, d, height] of fields) {
    const y = height;
    const panel = k.box(parent, [x, y, z], [w, 0.048, d], 0x245681);
    panel.rotation.x = tilt;
    const onGlass = (u, v) => [x + u, y + 0.032 * cc - v * ss, z + 0.032 * ss + v * cc];
    const n = Math.max(3, Math.round(w / 0.28));
    for (let i = 0; i <= n; i++)
      seams.push(onGlass(w * (i / n - 0.5), -d / 2), onGlass(w * (i / n - 0.5), d / 2));
    for (let i = 0; i <= 2; i++)
      seams.push(onGlass(-w / 2, d * (i / 2 - 0.5)), onGlass(w / 2, d * (i / 2 - 0.5)));
    for (const a of [-1, 1]) {
      const u = x + a * w * 0.35;
      k.rod(parent, [u, 0.005, z - 0.14], [u, y + 0.14 * ss, z - 0.14], major ? 0.029 : 0.024, steel);
      k.rod(parent, [u, 0.005, z - 0.14], [u, y - 0.12 * ss, z + 0.12], 0.021, steel);
    }
  }
  lines(k, parent, seams, 0x7fa4bb);
}

function plateau(k) {
  foundation(k, 0xa99778);
  k.box(k.root, [0, 0.01, 0], [13.92, 0.11, 7.91], 0xb2b48b);
  const terrain = k.part('plateau', [-3.8, 0.48, -3.56]);
  // Painted triangulated silhouette of the distant plateau; no real ridgeline geometry.
  const positions = [],
    colors = [];
  for (let n = 0; n < 28; n++) {
    const x = -6.95 + n * 0.49;
    const ridge = (i) =>
      0.3 + 0.46 * (0.5 + 0.5 * Math.sin(i * 0.56)) + 0.18 * (0.5 + 0.5 * Math.cos(i * 2.35));
    const a = [x, 0.06, -3.64],
      b = [x + 0.49, 0.06, -3.64],
      c = [x + 0.49, ridge(n + 1), -3.9],
      d = [x, ridge(n), -3.9];
    positions.push(...a, ...c, ...b, ...a, ...d, ...c);
    const tint = new k.THREE.Color(n % 3 === 0 ? 0x969989 : 0x9ca38f);
    for (let i = 0; i < 6; i++) colors.push(tint.r, tint.g, tint.b);
  }
  const geo = new k.THREE.BufferGeometry();
  geo.setAttribute('position', new k.THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new k.THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  terrain.add(
    new k.THREE.Mesh(geo, new k.THREE.MeshStandardMaterial({ vertexColors: true, side: k.THREE.DoubleSide }))
  );
  const panels = k.part('panels', [-2.57, 0.58, 0.62]),
    fields = [];
  for (let row = 0; row < 7; row++)
    for (let col = 0; col < 5; col++) {
      if (col === 4 && row > 2) continue;
      fields.push([-5.55 + col * 2.64, -2.9 + row * 0.97, 2.35, 0.52, 0.48]);
    }
  panelRows(k, panels, fields);
  const vegetation = [];
  for (let i = 0; i < 130; i++) {
    const x = -6.68 + ((i * 2.435) % 13.1),
      z = -3.33 + ((i * 0.816) % 7.1);
    vegetation.push(
      [x - 0.04, 0.066, z],
      [x, 0.13, z + 0.015],
      [x, 0.13, z + 0.015],
      [x + 0.06, 0.072, z - 0.01]
    );
  }
  lines(k, terrain, vegetation, 0x71865f);
  const inverter = k.part('inverter', [4.72, 0.61, 0.65]);
  k.box(inverter, [4.68, 0.12, 0.7], [2.26, 0.15, 1.2], concrete);
  const cabinet = k.shell(group(k,inverter));
  k.box(cabinet, [4.68,0.65,0.7],[2.16,0.92,1.10],0xd8e2da);
  k.box(cabinet, [4.68,1.14,0.7],[2.23,0.06,1.17],offWhite);
  for (let j=0; j<3; j++) {
    const x=3.99+j*0.68;
    k.box(cabinet,[x,0.67,1.26],[0.59,0.76,0.019],0xa9c4c4);
    for (let i=0; i<5; i++) k.box(cabinet,[x,0.43+i*0.055,1.28],[0.41,0.02,0.018],steel);
  }
  const dc=insidePart(k,'solarBus',[3.95,0.62,0.73]);
  const power=insidePart(k,'solarSwitch',[4.67,0.65,0.77]);
  const ac=insidePart(k,'solarFilter',[5.37,0.54,0.76]);
  for (let j=0;j<2;j++) {
    const x=3.88+j*0.22,z=0.84+j*0.13;
    const branch=[[3.44,0.41,z],[3.44,0.22,z],[x,0.22,z],[x,0.59,z],[4.33,0.59,z]];
    pipeRun(k,dc,branch,0.035,j?navy:0xb65f38);
    k.box(dc,[x,0.54,0.62],[0.09,0.55,0.37],j?navy:0xb65f38);
    trace(k,dc,branch,0xffcc67,0.044,2);
  }
  k.box(power,[4.63,0.45,0.69],[0.54,0.27,0.59],steel);
  for(let j=0;j<6;j++) k.box(power,[4.39+j*0.094,0.64,0.64],[0.041,0.15,0.53],0x859faa);
  for(let j=0;j<3;j++){
    const x=4.45+j*0.17;
    k.box(power,[x,0.66,0.94],[0.13,0.19,0.09],0x26465a);
    k.cyl(power,[x,0.81,0.52],0.067,0.067,0.18,0xd0b96f,12);
  }
  for (let j=0;j<3;j++) {
    const z=0.44+j*0.26;
    k.rod(ac,[5.04,0.57,z],[5.57,0.57,z],0.072,steel);
    for(let t=0;t<6;t++) k.rod(ac,[5.13+t*0.053,0.57,z],[5.16+t*0.053,0.57,z],0.131,0xc78443);
    pipeRun(k,ac,[[4.91,0.57,z],[5.1,0.57,z]],0.034,navy);
  }
  const acPath=[[5.53,0.57,0.96],[5.64,0.34,0.96],[5.64,0.21,1.34],[5.59,0.21,2.49],[5.23,0.5,2.52]];
  pipeRun(k,ac,acPath,0.039,navy);
  trace(k,ac,acPath,0xffcd68,0.054,3);
  const yard = k.part('export', [5.62, 0.78, 2.43]);
  exportYard(k, yard, 5.54, 0.1, 2.5, 1.13);
  const road = k.part('access', [-1.27, 0.1, 3.4]);
  k.box(road, [-0.12, 0.077, 3.71], [13.38, 0.028, 0.22], 0xcac6a7);
  for (let i = 0; i < 2; i++) k.box(road, [-4.22 + i * 7.91, 0.077, 0.19], [0.17, 0.028, 6.92], 0xcac6a7);
  const feed = [[3.4,0.43,1.03],[3.44,0.22,1.03],[3.66,0.22,1.03]];
  pipeRun(k,inverter,feed,0.029,0x98613d);
  trace(k,inverter,feed,amber,0.043,1);
}

function tank(k, g, x, z, radius, height, band) {
  k.cyl(g, [x, 0.12, z], radius * 1.12, radius * 1.12, 0.18, concrete, 32);
  const walls = k.shell(group(k,g));
  k.cyl(walls, [x, 0.21 + height / 2, z], radius, radius, height, 0xbdc7c6, 32);
  k.cyl(walls, [x, 0.21 + height + 0.06, z], radius * 0.76, radius * 1.02, 0.13, offWhite, 32);
  for (let i = 0; i < 3; i++)
    k.cyl(
      walls,
      [x, 0.34 + i * height * 0.33, z],
      radius * 1.008,
      radius * 1.008,
      0.035,
      i === 2 ? band : steel,
      32
    );
}

function towerPlant(k) {
  foundation(k, 0xb18558);
  k.box(k.root, [0, 0.005, 0], [13.94, 0.13, 7.92], 0xd3b78c);
  const field = k.part('mirrors', [-3.26, 0.3, 1.59]),
    tower = k.part('receiver', [-1.78, 3.44, 0]);
  const tx = -1.78,
    top = 3.56,
    rr = 0.2;
  k.cyl(tower, [tx, 1.63, 0], 0.2, 0.37, 3.16, 0xc1baa9, 32);
  k.cyl(tower, [tx, 3.23, 0], 0.23, 0.25, 0.16, 0xcecab9, 32);
  k.cyl(tower, [tx, top, 0], rr, rr, 0.55, 0x564746, 32);
  for (let i = 0; i < 18; i++) {
    const a = (i * tau) / 18;
    k.rod(
      tower,
      [tx + rr * Math.cos(a), 3.31, rr * Math.sin(a)],
      [tx + rr * Math.cos(a), 3.79, rr * Math.sin(a)],
      0.014,
      0xc79764
    );
  }
  for (const y of [3.28, 3.85]) k.cyl(tower, [tx, y, 0], 0.235, 0.235, 0.055, concrete, 32);
  const sun = new k.THREE.Vector3(-0.44, 0.88, 0.18).normalize(),
    normalUp = new k.THREE.Vector3(0, 1, 0);
  const traced = [];
  for (const [ring, n] of [
    [1, 16],
    [1.65, 24],
    [2.3, 36],
    [2.96, 44],
    [3.51, 50],
  ]) {
    for (let i = 0; i < n; i++) {
      // A radial service passage leaves the tower and heat block visible together.
      const a = ((i + 0.32) * tau) / n;
      if (Math.cos(a) > 0.97) continue;
      const x = tx + ring * Math.cos(a),
        z = ring * Math.sin(a),
        y = 0.3;
      const center = new k.THREE.Vector3(x, y, z);
      const outward = new k.THREE.Vector3(x - tx, 0, z).normalize();
      const aim = new k.THREE.Vector3(tx, top, 0).addScaledVector(outward, rr);
      const normal = aim.clone().sub(center).normalize().add(sun).normalize();
      k.cyl(field, [x, 0.18, z], 0.022, 0.031, 0.25, steel, 6);
      const mirror = k.box(field, [x, y, z], [0.33, 0.022, 0.282], i % 3 === 0 ? 0x8faebf : 0xb0c7ce);
      mirror.quaternion.setFromUnitVectors(normalUp, normal);
      if (ring === 2.96 && [7, 19, 31].includes(i)) {
        // Start the very thin teaching ray at its intersection with the mirror face.
        const p = center.clone().addScaledVector(normal, 0.011);
        const outgoing = sun.clone().negate().reflect(normal);
        const dx = p.x - tx,
          dz = p.z,
          qa = outgoing.x ** 2 + outgoing.z ** 2;
        const qb = dx * outgoing.x + dz * outgoing.z,
          qc = dx ** 2 + dz ** 2 - rr ** 2;
        const t = (-qb - Math.sqrt(Math.max(0, qb * qb - qa * qc))) / qa;
        const finish = p.clone().addScaledVector(outgoing, t),
          start = p.clone().addScaledVector(sun, 0.8);
        k.line(field, [start.toArray(), p.toArray(), finish.toArray()], 0xc68f38);
        const pulse = group(k, field, [0, 0, 0], true);
        k.mesh(pulse, new k.THREE.SphereGeometry(0.045, 8, 5), amber);
        traced.push({ start, p, finish, pulse, t, i });
      }
    }
  }
  k.animate((angle) =>
    traced.forEach(({ start, p, finish, pulse, t, i }) => {
      const d = k.THREE.MathUtils.euclideanModulo(angle / tau + i / 17, 1) * (t + 0.8);
      if (d < 0.8) pulse.position.lerpVectors(start, p, d / 0.8);
      else pulse.position.lerpVectors(p, finish, (d - 0.8) / t);
    })
  );
  const tanks = k.part('storage', [2.38, 1.16, 1.62]);
  tank(k, tanks, 2.47, 1.65, 0.66, 0.83, 0xba7354);
  tank(k, tanks, 4.0, 1.65, 0.66, 0.83, 0x528f9e);
  for (const r of [1.32, 2.65, 3.75]) {
    const road = k.mesh(field, new k.THREE.RingGeometry(r - 0.037, r + 0.037, 96), 0xc0a37d, [tx, 0.076, 0]);
    road.rotation.x = -Math.PI / 2;
  }
  const heat = k.part('block', [3.03, 0.83, -0.49]);
  shed(k, k.shell(group(k,heat)), 3.02, 0.08, -1.25, 3.0, 1.12, 1.30);
  k.box(heat,[3.02,0.12,-1.25],[3.06,0.1,1.34],concrete);
  const circuit = insidePart(k,'saltLoop',[2.45,0.75,1.64]);
  const exchanger = insidePart(k,'steamExchanger',[2.57,0.79,0.14]);
  const turbine = insidePart(k,'solarTurbine',[2.35,0.73,-1.17]);
  const gen = insidePart(k,'solarGenerator',[3.78,0.63,-1.27]);
  const condenser = insidePart(k,'airCondenser',[3.13,0.50,-2.86]);
  k.cyl(circuit,[2.47,0.46,1.65],0.61,0.61,0.49,0xce8150,32);
  k.cyl(circuit,[4.0,0.46,1.65],0.61,0.61,0.49,0x599aa2,32);
  const hot=[ [tx-0.08,3.32,0.19],[tx-0.08,0.33,0.25],[1.54,0.33,0.25],
    [1.54,0.33,1.65],[2.0,0.33,1.65] ];
  const cold=[[4.13,0.38,1.14],[4.13,0.38,0.6],[tx+0.09,0.38,0.6],[tx+0.09,0.38,0.25],[tx+0.09,3.32,0.19]];
  const toExchanger=[[2.47,0.44,1.1],[2.47,0.44,0.78],[2.25,0.44,0.78],[2.25,0.88,0.19]];
  const fromExchanger=[[2.73,0.34,0.17],[3.22,0.34,0.17],[3.22,0.34,0.97],[3.64,0.34,1.2]];
  for(const [route,color] of [[hot,0xc56e43],[cold,0x347f94],[toExchanger,0xc56e43],[fromExchanger,0x347f94]]) {
    pipeRun(k,heat,route,0.052,color);
    trace(k,circuit,route,0xfae3a1,0.062,2);
  }
  k.shell(k.box(heat,[2.55,0.68,0.15],[0.90,1.03,0.64],0xb8c0bb));
  // Separated passages occupy the same exchanger. The hot and cold salt pipes meet one channel only.
  pipeRun(k,exchanger,[[2.25,0.88,0.19],[2.36,0.88,0.19],[2.36,0.36,0.19],[2.73,0.34,0.17]],0.09,0xca8757);
  const feedTube=[[2.85,0.32,0.10],[2.59,0.32,0.10],[2.59,0.48,0.10],[2.83,0.48,0.10],
    [2.83,0.65,0.10],[2.59,0.65,0.10],[2.59,0.82,0.10],[2.83,0.82,0.10],[2.83,1.02,0.10]];
  pipeRun(k,exchanger,feedTube,0.046,0x4299a5);
  const steam=[[2.83,1.02,0.10],[2.83,1.1,-0.4],[2.16,1.1,-0.4],[2.16,0.80,-1.22]];
  pipeRun(k,heat,steam,0.065,0xb5a899);
  trace(k,exchanger,steam,0xffdf85,0.084,3);
  k.box(turbine,[2.43,0.23,-1.27],[1.18,0.15,0.73],concrete);
  const rotor=group(k,turbine,[2.44,0.65,-1.27],true);
  k.rod(rotor,[-0.53,0,0],[1.25,0,0],0.066,steel);
  for(let row=0;row<4;row++){
    const x=-0.32+row*0.2,r=0.15+row*0.032;
    k.rod(rotor,[x-0.03,0,0],[x+0.03,0,0],r*0.68,steel);
    for(let i=0;i<10;i++){
      const blade=group(k,rotor,[x,0,0]);
      blade.rotation.x=i*tau/10+row*0.14;
      const b=k.box(blade,[0,r*0.70,0],[0.052,r*0.71,0.047],amber);
      b.rotation.y=0.35;
    }
  }
  k.animate(a=>{rotor.rotation.x=4*a;});
  alternator(k,gen,[3.76,0.65,-1.27],0.34,0.94,true,a=>4*a);
  const terminals=[[4.11,0.55,-1.25],[4.52,0.26,-1.25],[5.34,0.47,-0.95]];
  pipeRun(k,gen,terminals,0.042,navy);
  trace(k,gen,terminals,0xffdb72,0.06,2);
  const reject=[[2.69,0.60,-1.46],[2.69,0.63,-2.49],[3.51,0.63,-2.49]];
  const returnWater=[[3.56,0.26,-2.61],[4.65,0.26,-2.61],[4.65,0.26,-0.25],[2.85,0.26,-0.25],[2.85,0.32,0.10]];
  pipeRun(k,heat,reject,0.067,0xa6aaa4);
  pipeRun(k,heat,returnWater,0.039,0x338492);
  trace(k,condenser,returnWater,0x86d8db,0.052,2);
  for(const x of [3.0,3.85]) {
    for(const z of [-2.95,-2.23]) k.rod(heat,[x,0.07,z],[x,0.57,z],0.04,steel);
    for(const sign of [-1,1]){
      const bank=k.shell(k.box(heat,[x,0.75,-2.59+sign*0.18],[0.82,0.065,0.48],0x74949a));
      bank.rotation.x=sign*0.56;
    }
    const fan=group(k,condenser,[x,0.52,-2.59],true);
    k.cyl(fan,[0,0,0],0.082,0.095,0.11,steel,12);
    for(let j=0;j<5;j++){
      const blade=group(k,fan);
      blade.rotation.y=tau*j/5;
      const foil=k.box(blade,[0.16,0,0],[0.27,0.039,0.09],0x91b3b7);
      foil.rotation.x=0.28;
    }
    k.animate(a=>{fan.rotation.y=a*5;});
  }
  const yard = k.part('export', [5.28, 0.74, -1.1]);
  exportYard(k, yard, 5.65, 0.09, -0.97, 1.0);
}

function tidalPlant(k) {
  foundation(k, 0x806e56);
  const sea = k.part('sea', [0.75, 0.52, 2.45]),
    basin = k.part('basin', [-3.25, 0.61, -2.04]);
  const incoming = group(k, sea, [0, -0.025, 0], true),
    trapped = group(k, basin, [0, -0.025, 0], true);
  for (const [water,side,tint] of [[incoming,1,0x68a3a2],[trapped,-1,0x67a9a2]]) {
    for(const [lo,hi] of [[-6.98,0.08],[1.85,6.98]])
      k.box(water,[(lo+hi)/2,0.5,side*2.19],[hi-lo,1,3.57],tint);
    k.box(water,[0.965,0.5,side*3.2625],[1.77,1,1.425],tint);
    k.shell(k.box(water,[0.965,0.5,side*1.4775],[1.77,1,2.145],tint));
  }
  for (const [g, z] of [
    [trapped, -3.4],
    [incoming, 0.77],
  ]) {
    const marks = [];
    for (let i = 0; i < 52; i++) {
      const x = -6.72 + ((i * 2.475) % 13.05),
        zz = z + ((i * 0.637) % 2.9);
      marks.push([x, 1.006, zz], [x + 0.2 + (i % 4) * 0.08, 1.006, zz + 0.02]);
    }
    lines(k, g, marks, 0xaac7b8);
  }
  // Earth embankments flank the two physically different openings.
  const dam = k.part('barrage', [-3.9, 0.98, 0]);
  for (const side of [-1, 1]) {
    const vertices = [],
      colors = [],
      green = new k.THREE.Color(0x879b74),
      mud = new k.THREE.Color(0xb2a386);
    const row = (i) => {
      const z = -3.94 + (7.88 * i) / 18;
      const width = 1.12 + 0.52 * Math.cos(z * 0.91 + side);
      return [
        [side * (6.95 - width), 0.15, z],
        [side * (6.95 - width * 0.59), 0.68 + 0.07 * Math.sin(z * 1.8), z],
        [side * 6.95, 1.12 + 0.37 * Math.cos(z * 1.42 + side), z],
      ];
    };
    for (let i = 0; i < 18; i++) {
      const a = row(i),
        b = row(i + 1);
      for (let j = 0; j < 2; j++)
        for (const point of [a[j], b[j], b[j + 1], a[j], b[j + 1], a[j + 1]]) {
          vertices.push(...point);
          const c = j === 0 ? mud : green;
          colors.push(c.r, c.g, c.b);
        }
    }
    const terrain = new k.THREE.BufferGeometry();
    terrain.setAttribute('position', new k.THREE.Float32BufferAttribute(vertices, 3));
    terrain.setAttribute('color', new k.THREE.Float32BufferAttribute(colors, 3));
    terrain.computeVertexNormals();
    dam.add(
      new k.THREE.Mesh(
        terrain,
        new k.THREE.MeshStandardMaterial({ vertexColors: true, side: k.THREE.DoubleSide })
      )
    );
  }
  const pvRows = [];
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 3; i++) pvRows.push([-3.78 + i * 1.32, -3.26 + j * 0.59, 1.14, 0.38, 0.9]);
  panelRows(k, basin, pvRows, false);
  function earthDyke(x, length) {
    const shape = new k.THREE.Shape();
    shape.moveTo(-0.83, -0.03);
    shape.lineTo(-0.21, 1.04);
    shape.lineTo(0.21, 1.04);
    shape.lineTo(0.83, -0.03);
    shape.closePath();
    const embankment = k.mesh(
      dam,
      new k.THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false }),
      0x929e80,
      [x - length / 2, 0, 0]
    );
    embankment.rotation.y = Math.PI / 2;
    k.box(dam, [x, 1.055, 0], [length, 0.035, 0.41], 0xadb3a3);
  }
  earthDyke(-4.87, 4.2);
  earthDyke(4.44, 5.05);
  for (let i = 0; i < 6; i++) {
    const pier=k.box(dam,[-2.78+i*0.78,0.54,0],[0.15,1.12,1.12],concrete);
    if (i===4 || i===5) k.shell(pier);
  }
  const sluice = k.part('sluice', [-1.98, 1.35, 0]);
  for (let i = 0; i < 2; i++) {
    const x = -2.39 + i * 0.78;
    k.box(sluice, [x, 0.67, 0.035], [0.6, 1.0, 0.11], 0x55757b);
    for (let j = 0; j < 4; j++) k.box(sluice, [x, 0.3 + j * 0.21, 0.11], [0.59, 0.035, 0.08], steel);
    k.rod(sluice, [x, 1.1, 0.03], [x, 1.59, 0.03], 0.033, steel);
  }
  for (const x of [-2.75, -1.22]) k.box(sluice, [x, 1.31, 0], [0.13, 0.55, 0.78], concrete);
  shed(k, sluice, -1.98, 1.5, 0, 1.73, 0.3, 0.7, 0x7a939a);
  const house = k.part('units', [0.49, 1.19, 0]);
  const envelope=k.shell(group(k,house));
  k.box(envelope, [0.4, 0.82, 0], [3.08, 0.81, 0.95], concrete);
  shed(k,envelope,0.4,1.22,0,3.04,0.68,0.95,0x78939d);
  // Both gauge poles have ticks at the same elevations, allowing head to be compared.
  for (const [g, z] of [
    [sea, 0.64],
    [basin, -0.64],
  ]) {
    k.box(g, [-0.92, 0.64, z], [0.09, 1.14, 0.065], offWhite);
    for (let j = 0; j < 6; j++)
      k.box(g, [-0.92, 0.19 + j * 0.17, z + Math.sign(z) * 0.037], [0.085, 0.063, 0.013], 0xaa5441);
  }
  const rails = [];
  for (const z of [-0.53, 0.53]) {
    rails.push([-2.81, 1.25, z], [1.94, 1.25, z]);
    for (let j = 0; j <= 15; j++) rails.push([-2.81 + j * 0.31, 1.08, z], [-2.81 + j * 0.31, 1.25, z]);
  }
  lines(k, dam, rails, steel);
  const channel=insidePart(k,'tidalChannel',[0.53,0.16,0.37]);
  const wheel=insidePart(k,'tidalRunner',[0.73,0.33,0.28]);
  const gen=insidePart(k,'tidalBulb',[0.58,0.32,-0.23]);
  const unitX=0.73, axisY=0.33;
  for(const x of [-0.83,-0.05,unitX,1.51]) {
    k.box(house,[x,0.043,0],[0.64,0.065,1.71],concrete);
    for(const z of [-0.71,0.71]){
      const rim=k.mesh(house,new k.THREE.TorusGeometry(0.29,0.032,8,28),concrete,[x,axisY,z]);
      if (x===unitX) k.shell(rim);
    }
    for(const side of [-1,1]) k.box(house,[x+side*0.312,0.17,0],[0.065,0.31,1.49],concrete);
    if (x!==unitX) {
      const bulb=k.mesh(house,new k.THREE.SphereGeometry(0.14,12,8),steel,[x,axisY,-0.27]);
      bulb.scale.z=1.81;
    }
  }
  for(const z of [-0.73,-0.4,0,0.37,0.73]) {
    const open=k.mesh(channel,new k.THREE.TorusGeometry(0.285,0.024,7,32,1.52*Math.PI),0x548392,[unitX,axisY,z]);
    open.rotation.z=Math.PI*0.74;
  }
  for(const side of [-1,1]) pipeRun(k,channel,[[unitX+side*0.24,0.18,-0.84],[unitX+side*0.24,0.18,0.84]],0.025,0x447c88);
  const shaft = group(k, wheel, [unitX,axisY,0.25], true);
  k.rod(wheel,[unitX,axisY,-0.52],[unitX,axisY,0.41],0.043,steel);
  k.rod(wheel,[unitX,axisY,0.17],[unitX,axisY,0.35],0.09,0xb89456);
  const skin=k.mesh(house,new k.THREE.SphereGeometry(0.19,20,12),steel,[unitX,axisY,-0.30]);
  skin.scale.z=1.72;
  k.shell(skin);
  const spin=a=>8*Math.sin(a-0.88);
  alternator(k,gen,[unitX,axisY,-0.31],0.154,0.37,false,spin);
  k.rod(gen,[unitX,0.13,-0.30],[unitX,0.21,-0.30],0.07,steel);
  pipeRun(k,gen,[[unitX+0.12,axisY,-0.3],[unitX+0.19,1.35,-0.30],[1.88,1.35,-0.30],[3.08,1.36,0]],0.033,0xa97d42);
  for (let i = 0; i < 3; i++) {
    const bladeGroup = group(k, shaft);
    bladeGroup.rotation.z = (tau * i) / 3;
    const blade = k.box(bladeGroup, [0, 0.16, 0], [0.105, 0.24, 0.055], amber);
    blade.rotation.y = 0.32;
  }
  const port = k.part('export', [3.18, 1.51, 0.04]);
  exportYard(k, port, 3.32, 1.075, 0, 0.77);
  // A magnified flow arrow is raised just above the water surface next to the bay.
  const arrows = [];
  for (const z of [-1.27, 1.33]) {
    const arrow = group(k, house, [unitX, 0.72, z], true);
    k.rod(arrow, [0, 0, -0.18], [0, 0, 0.07], 0.026, 0xf2e1ae);
    const tip = k.cyl(arrow, [0, 0, 0.12], 0, 0.085, 0.17, 0xf2e1ae, 8);
    tip.rotation.x = Math.PI / 2;
    arrows.push(arrow);
  }
  k.animate((angle) => {
    const lag = 0.88;
    const ocean = 0.81 + 0.19 * Math.sin(angle);
    const pool = 0.81 + 0.19 * Math.cos(lag) * Math.sin(angle - lag);
    incoming.scale.y = ocean;
    trapped.scale.y = pool;
    // d(pool)/dt has the same sign as ocean - pool in this simplified basin.
    const flooding = ocean > pool;
    shaft.rotation.z = spin(angle);
    arrows.forEach((arrow, i) => {
      arrow.position.y = (i === 0 ? pool : ocean) + 0.05;
      arrow.rotation.y = flooding ? Math.PI : 0;
      arrow.visible = Math.abs(ocean - pool) > 0.018;
    });
  });
}

export const renewableSites = {
  wind: {
    station: '上海东海大桥海上风电场（一期）',
    location: '上海 · 近海',
    description:
      '跨海大桥边，一排排风机由海面上的承台托起。观察三叶风轮的转动，再沿海床边缘的电缆剖面找到岸上升压装置。',
    scale: '抽取七台风机和一段桥跨，压缩海岸距离。放大前排左侧风机的机舱、轴系与电缆，其他机组提示风场规模。',
    interiorNote: '看前排左侧风机。透过机舱与塔筒，跟随轮毂、主轴和发电机，再沿塔内电缆抵达海床。轴系按功能简化。',
    interiorParts: [
      part('windShaft','轮毂与传动轴','把风轮转矩传向发电机','主轴位于叶轮轮毂后方，由轴承支承。风吹动叶片时，轮毂和传动轴随之转动，机械能沿机舱内的轴系传递。'),
      part('windGenerator','机舱内的发电机','在机舱内完成机械能到电能的转化','透明机舱内，转子在固定的定子内部转动，绕组通过电磁感应产生电能。传动细节按功能合并，转速按教学比例展示。'),
      part('windDrop','塔筒内的电缆','把机组电能引至海底集电线路','从机舱跟随金色能流标记向下看。电缆经过塔筒，出塔后接入海底集电线路，再由风场送电上岸。'),
    ],
    facts: [
      '一期 34 台风机，每台额定功率 3 兆瓦',
      '一期总装机容量 102 兆瓦',
      '2010 年 6 月，一期全部风机并网',
    ],
    sources: [
      {
        label: '国家能源局 · 东海大桥风电一期并网',
        url: 'https://www.nea.gov.cn/2011-09/07/c_131107723.htm',
      },
      {
        label: '国家能源局派出机构 · 海缆与岸上升压',
        url: 'https://sxb.nea.gov.cn/dtyw/hyxx/202309/t20230913_61048.html',
      },
      {
        label: '中国工程科学 · 风机高桩混凝土承台',
        url: 'https://www.engineering.org.cn/sscae/CN/1160099560720753212',
      },
      { label: '上海市土木工程学会 · 东海大桥', url: 'https://www.cnssce.org/50/201308/1190.html' },
    ],
    parts: [
      part(
        'rotors',
        '海上风机群',
        '风轮带动发电机',
        '每台机组的三片叶片从风中获取机械能，轮毂带动机舱内的传动系统和发电机。场内许多机组的输出可以汇集。'
      ),
      part(
        'foundation',
        '高桩承台',
        '在海床上支承塔筒',
        '塔筒下有混凝土承台，桩从承台向下延伸入海床。模型放大承台与海面的间距，便于看清承担荷载的桩。'
      ),
      part(
        'bridge',
        '东海大桥',
        '识别近海风场的地理背景',
        '长桥跨过海面。教学模型选取连续桥跨与斜拉桥段作为地标。向上海电网送电用的是电力电缆。'
      ),
      part(
        'cable',
        '海缆剖面',
        '汇集风电送往岸上',
        '底座前缘剖开一小段海床，示意海底电缆中的导体。机组产生的电能经风场集电线路和海缆送到岸上。'
      ),
      part(
        'export',
        '岸上升压站',
        '对接陆上交流电网',
        '风场电能送上岸后，变压器将交流电压升至适合送出的等级，随后经电网送往负荷中心。所画设备表示并网环节。'
      ),
    ],
    build: windFarm,
  },
  solar: {
    station: '龙羊峡水光互补光伏电站',
    location: '青海 · 共和县塔拉滩',
    description:
      '在开阔高原上观察分块成排的蓝色光伏方阵。方阵输出直流电，逆变并升压后送入电力系统，异地水电站可调节出力与之配合。',
    scale:
      '选取若干方阵、道路与一组电气设备，放大组件栅格和支架。龙羊峡水电站与光伏场分处两地，本景呈现光伏一侧。',
    interiorNote: '沿光伏方阵进入右侧逆变柜。柜内从左到右依次为直流输入、功率变换和交流滤波，金色点标记能量传递方向。',
    interiorParts: [
      part('solarBus','直流输入母排','收集方阵输出的直流电','沿方阵末端的两根引线，可以找到柜内直流正、负母排。母排是让多路输入连接在一起的导电金属条。'),
      part('solarSwitch','逆变功率模块','由直流电合成交流输出','功率半导体按控制信号交替导通和关断，合成交流输出。散热片帮助功率模块散热，柜内布局按典型功能布置。'),
      part('solarFilter','交流滤波与出线','平滑输出并接入升压环节','功率变换后通过含电感的滤波环节减小开关带来的波动。沿出线向前可看到方阵旁的变压器，随后电能进入电网。'),
    ],
    facts: [
      '光伏侧装机容量 85 万千瓦',
      '2015 年光伏项目全部建成并网',
      '水电机组的调节能力可平抑光伏功率波动',
    ],
    sources: [
      { label: '国家能源局 · 龙羊峡水光互补', url: 'https://www.nea.gov.cn/2023-06/02/c_1310724323.htm' },
      {
        label: '中国能源报 · 共和县塔拉滩现场采访',
        url: 'https://paper.people.com.cn/zgnyb/html/2017-09/04/content_1803142.htm',
      },
      {
        label: '人民日报 · 光伏与异地水电协调运行',
        url: 'https://cpc.people.com.cn/n1/2021/0908/c64387-32221014.html',
      },
    ],
    parts: [
      part(
        'panels',
        '光伏方阵',
        '把太阳辐射能转化成电能',
        '每块组件内有许多太阳电池。多块组件组成一串，多串再汇集，许多方阵一起输出直流电。倾斜安装有利于接收太阳辐射。'
      ),
      part(
        'plateau',
        '高原场地',
        '开阔地形容纳大规模排列',
        '共和县塔拉滩的开阔地带布置成片方阵。行间留出距离，使前排造成的遮挡减小，同时让检修人员能够接近支架。'
      ),
      part(
        'access',
        '方阵间道路',
        '为分区运行维护提供通道',
        '浅色通道将成片的光伏板分成若干区块。可以从低视角观察支架、离地高度和排间距。'
      ),
      part(
        'inverter',
        '逆变设备',
        '把直流电变成交流电',
        '组件的直流输出汇入逆变设备，逆变器转换成可并网的交流电。金色光点表示电能送往逆变设备。'
      ),
      part(
        'export',
        '升压并网',
        '把交流电送入电网',
        '光伏电能经变压器升压后送出。水光互补是协调两种电源的出力，阴云遮住组件时水轮机组可在运行条件允许时补充出力。'
      ),
    ],
    build: plateau,
  },
  csp: {
    station: '首航敦煌 100 兆瓦熔盐塔式光热电站',
    location: '甘肃 · 敦煌',
    description:
      '戈壁上的定日镜环绕高塔，将阳光汇聚到塔顶吸热器。沿塔旁储罐追踪热量，再到换热设备与动力厂房看蒸汽如何驱动发电机。',
    scale:
      '用五圈定日镜代表上万面镜子。为辨认吸热器和储罐，塔高与镜面尺寸相对镜场作了放大。光点示意传播路径。',
    interiorNote: '透过储罐和动力厂房，分别找出热盐往返的管路、蒸汽进入的汽轮机，以及同轴发电机；空冷设备使排汽凝结回用。',
    interiorParts: [
      part('saltLoop','冷热罐与熔盐管路','在塔、储罐与换热器之间运送热量','冷罐中的盐被送往塔顶，吸热后沿橙色管路流入热罐。发电时热盐经换热器放热，再沿蓝绿色管路回到冷罐。两种颜色均表示液态熔盐。'),
      part('steamExchanger','蒸汽发生器管束','让熔盐与水隔壁换热','两侧流体由金属壁隔开。热盐放热后返回冷罐，给水受热变成蒸汽，沿通往动力厂房的蒸汽管前进。'),
      part('solarTurbine','厂房内的汽轮机','使蒸汽的内能转化为机械能','蒸汽进入汽轮机，在几排叶片之间膨胀做功。观察叶片、主轴和右侧发电机转子的联动。'),
      part('solarGenerator','同轴发电机','将轴上机械能转化为电能','汽轮机带动发电机转子在定子内旋转，交流电由绕组输出，接入厂内变压器。'),
      part('airCondenser','空冷凝汽与回水','将排汽凝结为水回用','汽轮机排汽进入空冷设备散热。空气带走热量，凝结水经泵和给水系统回到蒸汽发生器，再次受热。'),
    ],
    facts: [
      '2018 年 12 月并网，装机容量 100 兆瓦',
      '约 260 米高的吸热塔，由 1.2 万多面定日镜环绕',
      '按项目投运公告，配置 11 小时熔盐储热系统',
    ],
    sources: [
      {
        label: '首航节能 · 2018 年并网公告',
        url: 'https://static.cninfo.com.cn/finalpage/2018-12-28/1205696818.PDF',
      },
      {
        label: '国家能源局 · 敦煌熔盐塔式光热电站',
        url: 'https://hunb.nea.gov.cn/dtyw/ywdd/202309/t20230913_64522.html',
      },
      { label: '项目自控供应商 · 熔盐换热与空冷', url: 'https://www.hollysys.com.cn/solution/case/50' },
    ],
    parts: [
      part(
        'mirrors',
        '环形定日镜场',
        '调整镜面使反射光投向塔顶',
        '实际镜场由上万面定日镜组成。模型取一个太阳位置，根据太阳方向和吸热器位置确定各镜面的法线。三条示范光路的光点先到镜面，再到塔顶。'
      ),
      part(
        'receiver',
        '塔顶吸热器',
        '将集中辐射传给熔盐',
        '塔顶管束接收镜场反射的太阳光，管内流动的熔盐吸热升温。这里首先受热的是熔盐，蒸汽在动力区的换热设备内产生。'
      ),
      part(
        'storage',
        '冷热熔盐储罐',
        '把集热时间与发电时间分开',
        '较冷的液态熔盐从冷罐送往塔顶吸热，升温后存入热罐。需要发电时取出热盐放热，冷却后的盐回到冷罐。储有足够热量时，日落后仍可发电。'
      ),
      part(
        'block',
        '换热器与动力厂房',
        '用熔盐的热量产生蒸汽',
        '热盐与水隔壁换热，产生的蒸汽在汽轮机内做功，并带动发电机。同为太阳能电站，敦煌塔式电站需要汽轮机，光伏电站使用半导体电池。'
      ),
      part(
        'export',
        '厂内升压端',
        '从发电机接到电网',
        '汽轮发电机输出交流电。升压变压器调整电压，电能从厂内的送出端进入输电系统。'
      ),
    ],
    build: towerPlant,
  },
  tidal: {
    station: '温岭江厦潮汐试验电站',
    location: '浙江 · 温岭市江厦港',
    description:
      '海湾由坝堤围成蓄水库。启动模型，比较外海与库内水面的升降。两侧出现水位差后，水可以从较高的一侧流经贯流机组，从而带动发电机。',
    scale:
      '潮汐周期大幅缩短，水位差和流向标放大。用连续水位响应说明双向发电条件，实际工况还受闸门控制和启停水头限制。',
    interiorNote: '库海之间选取一个贯流孔。局部水体和厂房同时变得透明，能看到水平流道、转轮、主轴和灯泡壳体内的发电机。',
    interiorParts: [
      part('tidalChannel','坝下贯流孔','使库水和海水能从机组中通过','沿坝身两侧的开口看进去，水从水面较高的一侧沿近水平流道流向较低的一侧。旁边带闸门的泄水孔承担调水任务。'),
      part('tidalRunner','贯流式水轮机转轮','通过叶片把水流能量传给轴','潮汐形成的水位差推动水流，转轮上的叶片受力使主轴转动。观察水面箭头，在等水位附近流量趋小。'),
      part('tidalBulb','灯泡体内的发电机','让发电机在贯流孔内保持干燥','流线形密封外壳将发电机与水分开，水从灯泡体外侧流向或流出转轮。转轮与发电机的转子通过水平轴相连。'),
    ],
    facts: [
      '首台机组于 1980 年 5 月并网',
      '采用单库双向运行方式',
      '按业主 2022 年介绍，6 台双向灯泡贯流式机组共 4100 千瓦',
    ],
    sources: [
      {
        label: '国家能源集团 · 江厦潮汐试验电站',
        url: 'https://www.chnenergy.com.cn/gjnyjtww/chnjcxw/202204/c272bca119a6406897c3335122506939.shtml',
      },
      {
        label: '国家能源局派出机构 · 江厦双向潮汐机组',
        url: 'https://fjb.nea.gov.cn/dtyw/hyxx/202311/t20231113_210683.html',
      },
      {
        label: '龙源电力 · 温岭潮光互补光伏项目并网',
        url: 'https://lydl.chnenergy.com.cn/lydlww/gsyw/202207/13fbc07f1e874376b5bcdc1ead4af001.shtml',
      },
    ],
    parts: [
      part(
        'sea',
        '外海潮位',
        '随潮汐周期升降',
        '外海水面涨落较快。外海高于库内时，允许发电的来水可向库内通过机组。外海低于库内时，库水可反向出海发电。'
      ),
      part(
        'basin',
        '蓄水库与光伏',
        '保持水位差，库区还可利用太阳能',
        '水流通过闸门或机组需要时间，库内外水位出现差值。库区的深蓝色方阵代表 2022 年并网的温岭潮光互补光伏项目，光伏电池和潮汐水轮机分别取能。'
      ),
      part(
        'barrage',
        '拦潮坝堤',
        '分隔库内和外海',
        '土石坝堤把水库和外海隔开。水在受控条件下从闸孔或机组流道通过。'
      ),
      part(
        'sluice',
        '水闸',
        '调节进水与排水',
        '闸门开度和启闭时机影响库内水量与水位。运行中既要等待形成水头，也要在合适时候充水或排水。'
      ),
      part(
        'units',
        '贯流机组厂房',
        '涨潮与落潮均有发电工况',
        '水流沿近水平流道经过转轮。流道内的灯泡形壳体包容发电机，双向机组能够利用两个方向的水流做功。箭头表示通流方向，等水位附近消失。'
      ),
      part(
        'export',
        '电站送出端',
        '把潮汐电能送入配电网络',
        '机组输出的交流电经站内电气设备接入电网。每个潮汐周期内，可发电时段随库海水位差而变化。'
      ),
    ],
    build: tidalPlant,
  },
};
