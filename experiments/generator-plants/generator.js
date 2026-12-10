import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { sampleGenerator, currentTravel } from './generator-physics.js';
import { createCurrentDots, conductorTrack, slipRingTrack, DOT_SPACING } from './current-dots.js';
import { makeHandDrive } from './hand-crank.js';

export { sampleGenerator };

export const generatorParts = [
  {
    id: 'coil',
    name: '矩形线圈',
    role: '线圈在磁场中转动，两条长边切割磁感线，产生感应电动势。',
    detail:
      'a、b、c、d 标出四角。观察导线上的亮点。线圈转过半周，ab、cd 两边的运动方向反转，电流随之换向。在线圈位置相同的瞬间反向摇动，亮点也会反向。',
  },
  {
    id: 'north',
    name: 'N 极',
    role: 'N 极与 S 极在线圈所在的气隙中建立磁场，磁感线从 N 极进入气隙。',
    detail: '显示磁场方向，再对调两极。气隙中的磁场始终从 N 极指向 S 极；线圈在同一位置沿同方向转动时，对调两极会使感应电压反向。',
  },
  {
    id: 'south',
    name: 'S 极',
    role: '来自 N 极的磁感线在气隙中指向 S 极。',
    detail: '两侧内凹的极面围绕转轴布置，给线圈留出转动空间。这里用匀强磁场近似两极间的磁场。',
  },
  {
    id: 'drive',
    name: '摇柄与握把',
    role: '手推动偏心握把绕轴转动，把机械能输入发电机。',
    detail:
      '右侧摇柄带动旁轴。顺、逆向摇动时，线圈转动方向随之改变。停手并使线圈静止后，磁通量不再变化，灯泡熄灭。',
  },
  {
    id: 'belt',
    name: '带轮与皮带',
    role: '后侧皮带把右侧旁轴的转动传给线圈转轴。',
    detail:
      '从侧后方观察两只等径带轮。两轮间的开口皮带同向传动；模型假定皮带不打滑，摇柄转一周，线圈也转一周。',
  },
  {
    id: 'shaft',
    name: '转轴与轴承',
    role: '转轴带动线圈和两个滑环同轴转动，轴承支承转轴。',
    detail: '绝缘连接件把转轴与线圈、滑环隔开。轴承座固定在底座上。',
  },
  {
    id: 'rings',
    name: '滑环',
    role: '两个完整的金属圆环彼此绝缘，各与线圈的一端永久相连。',
    detail: '滑环跟随线圈转动，各自与一只固定电刷保持接触，线圈转动时仍能连续接入外电路。',
  },
  {
    id: 'brushes',
    name: '电刷',
    role: '两块固定的导电碳刷分别压在两个滑环的外圆面上。',
    detail: '滑环从电刷下方滑过，把旋转线圈的两端引到静止的接线柱。沿前后两个环分别追踪各自的电刷。',
  },
  {
    id: 'leads',
    name: '外接导线',
    role: '把两个电刷、开关和灯泡串联，提供外电路的电流通路。',
    detail:
      '沿底座前方的导线观察移动的亮点。电流为正时亮点从开关移向灯泡，为负时从灯泡移向开关。电流为零时点列消失。',
  },
  {
    id: 'switch',
    name: '开关',
    role: '刀闸控制外电路的通断。',
    detail: '断开时线圈仍可产生感应电动势，外电路中的电流为零。用“闭合外电路”开关作对照。',
  },
  {
    id: 'lamp',
    name: '灯泡',
    role: '灯丝接入闭合电路后，电能转化为内能并发光。',
    detail: '电流反向时，灯丝仍会发热。模型按瞬时功率示意亮度，实际白炽灯丝的温度变化有滞后。',
  },
  {
    id: 'base',
    name: '实验底座',
    role: '固定磁极、轴承座、刷架、灯座和开关。',
    detail: '底座保持气隙、转轴与滑环的位置稳定。各接线端通过绝缘件与金属底板隔开。',
  },
];

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const tau = Math.PI * 2;
const axisY = 0.42;

export function createGenerator() {
  const group = new THREE.Group();
  const anchors = {};
  function assembly(id, parent = group) {
    const g = new THREE.Group();
    g.userData.part = id;
    parent.add(g);
    return g;
  }
  function material(color, metalness = 0.22, roughness = 0.43) {
    return new THREE.MeshStandardMaterial({ color, metalness, roughness });
  }
  const slate = material(0x344954, 0.34);
  const edge = material(0x879b9e, 0.48);
  const steel = material(0xb9cecb, 0.52, 0.28);
  const black = material(0x26333b, 0.08, 0.6);
  const rubber = material(0x18252a, 0.02, 0.78);
  const ceramic = material(0xd1d3bf, 0.06, 0.36);
  const brass = material(0xd3a765, 0.4, 0.3);
  const copper = material(0xc77333, 0.55, 0.24);
  const red = material(0xb73432, 0.19, 0.36);
  const blue = material(0x245e95, 0.19, 0.36);
  const cableA = material(0x875042, 0.1);
  const cableB = material(0x397485, 0.1);

  function mesh(parent, geometry, mat, x, y, z) {
    const m = new THREE.Mesh(geometry, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  function box(parent, x, y, z, w, h, d, mat, radius = 0.02) {
    const geo = radius
      ? new RoundedBoxGeometry(w, h, d, 2, Math.min(radius, w / 2, h / 2, d / 2))
      : new THREE.BoxGeometry(w, h, d);
    return mesh(parent, geo, mat, x, y, z);
  }
  function cylinder(parent, x, y, z, radius, length, mat, axis = 'y', sides = 32) {
    const m = mesh(parent, new THREE.CylinderGeometry(radius, radius, length, sides), mat, x, y, z);
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    return m;
  }
  function rod(parent, start, end, radius, mat, sides = 12) {
    const a = V(...start),
      b = V(...end);
    const delta = b.clone().sub(a);
    const m = cylinder(
      parent,
      (a.x + b.x) / 2,
      (a.y + b.y) / 2,
      (a.z + b.z) / 2,
      radius,
      delta.length(),
      mat,
      'y',
      sides
    );
    m.quaternion.setFromUnitVectors(V(0, 1, 0), delta.normalize());
    return m;
  }
  // Corners use true straight runs joined by short tangential quadratic bends.
  function wire(parent, points, radius, mat, bend = 0.1) {
    const pts = points.map((p) => V(...p)),
      path = new THREE.CurvePath();
    let start = pts[0];
    for (let i = 1; i < pts.length - 1; i++) {
      const prev = pts[i - 1],
        p = pts[i],
        next = pts[i + 1];
      const cut = Math.min(bend, p.distanceTo(prev) * 0.42, p.distanceTo(next) * 0.42);
      const enter = p.clone().addScaledVector(prev.clone().sub(p).normalize(), cut);
      const leave = p.clone().addScaledVector(next.clone().sub(p).normalize(), cut);
      path.add(new THREE.LineCurve3(start, enter));
      path.add(new THREE.QuadraticBezierCurve3(enter, p, leave));
      start = leave;
    }
    path.add(new THREE.LineCurve3(start, pts.at(-1)));
    return mesh(
      parent,
      new THREE.TubeGeometry(path, Math.max(36, points.length * 15), radius, 10, false),
      mat,
      0,
      0,
      0
    );
  }
  function ring(parent, x, y, z, radius, thick, mat) {
    return mesh(parent, new THREE.TorusGeometry(radius, thick, 10, 48), mat, x, y, z);
  }
  function bolt(parent, x, y, z, r = 0.075) {
    cylinder(parent, x, y, z, r, 0.047, steel, 'y', 6);
  }
  function label(parent, text, x, y, z, h, sprite = false) {
    const cv = document.createElement('canvas');
    cv.width = 128;
    cv.height = 128;
    const ctx = cv.getContext('2d');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = sprite ? 'italic bold 95px Georgia' : 'bold 94px Arial';
    ctx.lineWidth = sprite ? 15 : 2;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = sprite ? '#fafcff' : 'rgba(0,0,0,.25)';
    ctx.strokeText(text, 64, 69);
    ctx.fillStyle = sprite ? '#183750' : '#fff7df';
    ctx.fillText(text, 64, 69);
    const map = new THREE.CanvasTexture(cv);
    map.colorSpace = THREE.SRGBColorSpace;
    if (sprite) {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map,
          transparent: true,
          depthWrite: false,
          depthTest: false,
          toneMapped: false,
        })
      );
      s.position.set(x, y, z);
      s.scale.set(h, h, 1);
      parent.add(s);
      s.renderOrder = 12;
      return s;
    }
    return mesh(
      parent,
      new THREE.PlaneGeometry(h, h),
      new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
      x,
      y,
      z
    );
  }

  const base = assembly('base');
  box(base, 0.22, -1.35, 0.12, 8.34, 0.27, 5.72, slate, 0.13);
  box(base, 0.22, -1.46, 0.12, 8.23, 0.09, 5.63, edge, 0.04);
  for (const x of [-3.58, 4.04])
    for (const z of [-2.43, 2.66]) {
      cylinder(base, x, -1.56, z, 0.23, 0.2, rubber);
      bolt(base, x, -1.2, z, 0.088);
    }
  anchors.base = V(-2.6, -1.25, 2.53);

  // The pole shoes follow circular arcs concentric with the shaft, leaving free clearance at every angle.
  const poles = [];
  for (const [id, s, mat, letter] of [
    ['north', -1, red, 'N'],
    ['south', 1, blue, 'S'],
  ]) {
    const pole = assembly(id);
    box(pole, s * 2.58, -1.1, -0.26, 1.57, 0.19, 2.72, black, 0.08);
    box(pole, s * 2.57, -0.83, -0.26, 1.2, 0.45, 2.34, slate, 0.06);
    const sh = new THREE.Shape();
    sh.moveTo(s * 3.36, -1.04);
    sh.lineTo(s * 3.36, 1.04);
    for (let i = 0; i <= 26; i++) {
      const y = 1.04 - (2.08 * i) / 26;
      sh.lineTo(s * Math.sqrt(1.58 ** 2 - y * y), y);
    }
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: 2.3,
      bevelEnabled: true,
      bevelSegments: 3,
      bevelThickness: 0.045,
      bevelSize: 0.045,
      steps: 1,
    });
    mesh(pole, geo, mat, 0, axisY, -1.54);
    // Exposed machined steel on the concave pole shoe.
    const shoeShape = new THREE.Shape();
    for (const [i, r] of [1.553, 1.61].entries()) {
      for (let j = 0; j <= 30; j++) {
        const y = (i ? -1 : 1) * (1.02 - (2.04 * j) / 30);
        const x = s * Math.sqrt(r * r - y * y);
        if (i === 0 && j === 0) shoeShape.moveTo(x, y);
        else shoeShape.lineTo(x, y);
      }
    }
    shoeShape.closePath();
    mesh(
      pole,
      new THREE.ExtrudeGeometry(shoeShape, { depth: 2.31, bevelEnabled: false }),
      steel,
      0,
      axisY,
      -1.545
    );
    for (const y of [-0.8, 0.8]) {
      cylinder(pole, s * 3.09, axisY + y, 0.814, 0.063, 0.025, slate, 'z', 20);
      box(pole, s * 3.09, axisY + y, 0.83, 0.068, 0.012, 0.006, steel, 0);
    }
    const badge = label(pole, letter, s * 2.38, axisY + 0.08, 0.808, 0.62);
    // A painted index stripe and retaining bolts on each magnet's outer foot.
    box(pole, s * 2.99, axisY + 1.092, -0.39, 0.047, 0.012, 1.92, ceramic, 0);
    for (const z of [-1.45, 0.91]) bolt(pole, s * 3.1, -0.992, z);
    anchors[id] = V(s * 2.33, axisY + 0.52, 0.78);
    poles.push({ pole, badge, anchor: anchors[id], x: anchors[id].x });
  }

  const shaft = assembly('shaft');
  for (const z of [-1.91, 2.52]) {
    box(shaft, 0, -1.1, z, 0.91, 0.2, 0.45, slate, 0.05);
    box(shaft, 0, -0.44, z, 0.3, 1.28, 0.25, edge, 0.05);
    cylinder(shaft, 0, axisY, z, 0.274, 0.34, slate, 'z');
    ring(shaft, 0, axisY, z + 0.176, 0.182, 0.042, steel);
    for (const x of [-0.34, 0.34]) bolt(shaft, x, -0.986, z, 0.06);
  }
  anchors.shaft = V(0, axisY, 2.65);

  const rotor = new THREE.Group();
  rotor.position.y = axisY;
  group.add(rotor);
  const axle = assembly('shaft', rotor);
  cylinder(axle, 0, 0, -2.1225, 0.095, 1.485, steel, 'z');
  cylinder(axle, 0, 0, -0.15, 0.091, 2.46, black, 'z');
  cylinder(axle, 0, 0, 1.9175, 0.095, 1.675, steel, 'z');
  for (const z of [-1.35, 0.98]) cylinder(axle, 0, 0, z, 0.165, 0.21, black, 'z');
  const coil = assembly('coil', rotor);
  // One turn, with a break between b and c to lead out to separate rings.
  const side = 1.09,
    back = -1.36,
    front = 0.99;
  // Insulating cheeks transmit shaft torque to the loop without shorting its ends.
  const phenolic = material(0x805438, 0.08, 0.63);
  for (const z of [back, front]) {
    box(coil, 0, 0, z - 0.085, 0.09, side * 1.93, 0.075, phenolic, 0.028);
    for (const s of [-1, 1]) {
      const clamp = ring(coil, 0, s * side, z + (z === back ? 0.08 : -0.08), 0.074, 0.018, phenolic);
      clamp.scale.set(1, 1, 1.2);
      rod(
        coil,
        [0, s * side * 0.93, z - 0.085],
        [0, s * side, z + (z === back ? 0.08 : -0.08)],
        0.036,
        phenolic
      );
    }
  }
  const coilWinding = wire(
    coil,
    [
      [0, 0.238, 1.67],
      [0, 0.238, front],
      [0, side, front],
      [0, side, back],
      [0, -side, back],
      [0, -side, front],
      [0, -0.238, front],
    ],
    0.064,
    copper,
    0.14
  );
  // The second lead passes through the first ring's insulated bore before reaching its own ring.
  const coilTail = wire(
    coil,
    [
      [0, -0.238, front],
      [0, -0.165, 1.2],
      [0, -0.165, 2.11],
      [0, -0.28, 2.11],
    ],
    0.029,
    copper,
    0.045
  );
  const letters = assembly('coil');
  const leaderMaterial = new THREE.LineBasicMaterial({
    color: 0x52697a,
    transparent: true,
    opacity: 0.8,
    depthTest: false,
    depthWrite: false,
  });
  const callouts = [];
  for (const [letter, y, z] of [
    ['a', side, back],
    ['b', side, front],
    ['c', -side, front],
    ['d', -side, back],
  ]) {
    const tag = label(letters, letter, 0, 0, 0, 0.395, true);
    const ends = new THREE.Float32BufferAttribute(new Float32Array(6), 3);
    ends.setUsage(THREE.DynamicDrawUsage);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', ends);
    const leader = new THREE.Line(geometry, leaderMaterial);
    leader.frustumCulled = false;
    leader.renderOrder = 11;
    letters.add(leader);
    callouts.push({ tag, ends, y, z });
  }
  anchors.coil = V(0, axisY + side, 0.2);

  const drive = makeHandDrive(group, rotor, {
    assembly,
    material,
    ring,
    cylinder,
    mesh,
    rod,
    box,
    bolt,
    steel,
    brass,
    rubber,
    slate,
    edge,
  });
  anchors.drive = drive.crank.handle;
  anchors.belt = V(2.09, axisY + 0.568, -2.35);

  const rings = assembly('rings', rotor);
  cylinder(rings, 0, 0, 1.86, 0.197, 0.91, black, 'z');
  const brushes = assembly('brushes');
  const brushBraids = [];
  for (const [s, z] of [
    [-1, 1.67],
    [1, 2.11],
  ]) {
    // The insulating sleeve remains between both conductive shells and the shaft.
    const sh = new THREE.Shape();
    sh.absarc(0, 0, 0.336, 0, tau, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, 0.204, 0, tau, true);
    sh.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.185, bevelEnabled: false, curveSegments: 32 });
    mesh(rings, geo, brass, 0, 0, z - 0.0925);
    for (const dz of [-0.076, 0.076]) ring(rings, 0, 0, z + dz, 0.332, 0.009, copper);
    // Stationary carbon block touches the ring at x = +/-0.336.
    box(brushes, s * 0.485, axisY, z, 0.3, 0.17, 0.141, black, 0.008);
    box(brushes, s * 0.71, axisY, z, 0.18, 0.22, 0.19, brass, 0.02);
    box(brushes, s * 0.82, axisY - 0.09, z, 0.15, 0.36, 0.17, steel, 0.02);
    box(brushes, s * 0.82, -0.41, z, 0.19, 1.25, 0.2, ceramic, 0.035);
    box(brushes, s * 0.82, -1.1, z, 0.48, 0.21, 0.44, slate, 0.035);
    const springPoints = [];
    for (let i = 0; i <= 64; i++) {
      const t = i / 64;
      springPoints.push(
        V(
          s * (0.52 + 0.22 * t),
          axisY + 0.07 + 0.064 * Math.cos(t * tau * 4),
          z + 0.064 * Math.sin(t * tau * 4)
        )
      );
    }
    mesh(
      brushes,
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(springPoints), 64, 0.014, 6, false),
      steel,
      0,
      0,
      0
    );
    const braid = wire(
      brushes,
      [
        [s * 0.48, axisY + 0.055, z + 0.061],
        [s * 0.53, axisY + 0.23, z + 0.067],
        [s * 0.72, axisY + 0.24, z + 0.069],
        [s * 0.76, axisY + 0.07, z + 0.068],
      ],
      0.021,
      copper,
      0.055
    );
    brushBraids.push(braid.geometry.parameters.path);
  }
  anchors.rings = V(0, axisY + 0.28, 2.11);
  anchors.brushes = V(-0.57, axisY, 1.67);

  const leads = assembly('leads');
  const switchLead = wire(
    leads,
    [
      [-0.79, axisY, 1.67],
      [-1.11, axisY, 1.67],
      [-1.42, -0.94, 1.78],
      [-2.15, -1.08, 1.87],
      [-2.15, -0.91, 2.27],
    ],
    0.041,
    cableA,
    0.18
  );
  const lampLead = wire(
    leads,
    [
      [-1.27, -0.91, 2.27],
      [-1.15, -1.09, 2.72],
      [1.95, -1.09, 2.72],
      [2.34, -0.94, 2.45],
    ],
    0.041,
    cableA,
    0.16
  );
  const returnLead = wire(
    leads,
    [
      [0.79, axisY, 2.11],
      [1.06, axisY, 2.11],
      [1.38, -0.94, 1.86],
      [2.68, -1.08, 1.62],
      [2.77, -0.94, 2.13],
    ],
    0.041,
    cableB,
    0.18
  );
  anchors.leads = V(0.7, -1.06, 2.72);
  const sw = assembly('switch');
  box(sw, -1.71, -1.11, 2.27, 1.3, 0.18, 0.56, black, 0.06);
  for (const x of [-2.15, -1.27]) {
    cylinder(sw, x, -0.945, 2.27, 0.117, 0.17, brass);
    box(sw, x, -0.82, 2.27, 0.12, 0.22, 0.14, brass, 0.015);
  }
  const blade = new THREE.Group();
  sw.add(blade);
  blade.position.set(-2.15, -0.77, 2.27);
  box(blade, 0.45, 0, 0, 0.96, 0.065, 0.13, copper, 0.01);
  box(blade, 0.89, 0.075, 0, 0.22, 0.13, 0.21, black, 0.03);
  anchors.switch = V(-1.7, -0.72, 2.27);

  const lamp = assembly('lamp'),
    lx = 2.54,
    lz = 2.28;
  cylinder(lamp, lx, -1.106, lz, 0.47, 0.19, black);
  cylinder(lamp, lx, -0.964, lz, 0.34, 0.17, ceramic);
  cylinder(lamp, lx, -0.786, lz, 0.218, 0.24, brass);
  for (let i = 0; i < 4; i++) {
    const r = ring(lamp, lx, -0.885 + i * 0.058, lz, 0.214, 0.024, ceramic);
    r.rotation.x = Math.PI / 2;
  }
  for (const [x, z] of [
    [2.34, 2.45],
    [2.77, 2.13],
  ])
    cylinder(lamp, x, -0.937, z, 0.074, 0.12, brass);
  const glass = new THREE.MeshPhongMaterial({
    color: 0xd4f4ef,
    emissive: 0x254348,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    shininess: 100,
    specular: 0xffffff,
  });
  glass.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float glassRim=pow(1.0-abs(dot(normalize(normal),normalize(vViewPosition))),2.0);
      diffuseColor.a=min(1.0,diffuseColor.a+0.60*glassRim);
      outgoingLight=mix(outgoingLight,vec3(0.19,0.32,0.39),0.62*glassRim);
      #include <opaque_fragment>`
    );
  };
  const profile = [
    [0.14, -0.713],
    [0.169, -0.64],
    [0.18, -0.52],
    [0.23, -0.415],
    [0.32, -0.29],
    [0.366, -0.16],
    [0.372, -0.04],
    [0.347, 0.081],
    [0.276, 0.174],
    [0.18, 0.238],
    [0.07, 0.27],
    [0, 0.273],
  ];
  mesh(
    lamp,
    new THREE.LatheGeometry(
      profile.map(([r, y]) => new THREE.Vector2(r, y)),
      40
    ),
    glass,
    lx,
    0,
    lz
  );
  rod(lamp, [lx - 0.055, -0.69, lz], [lx - 0.143, -0.17, lz], 0.014, steel, 8);
  rod(lamp, [lx + 0.055, -0.69, lz], [lx + 0.143, -0.17, lz], 0.014, steel, 8);
  const filament = material(0x302a28, 0.26);
  filament.emissive.setHex(0xff9c37);
  const filamentPts = [];
  for (let i = 0; i <= 56; i++) {
    const t = i / 56;
    filamentPts.push(
      V(
        lx - 0.143 + 0.286 * t,
        -0.17 + 0.038 * Math.sin(t * tau * 7),
        lz + 0.022 * Math.sin(t * tau * 7 + Math.PI / 2)
      )
    );
  }
  const filamentCurve = new THREE.CatmullRomCurve3(filamentPts);
  mesh(
    lamp,
    new THREE.TubeGeometry(filamentCurve, 72, 0.014, 7, false),
    filament,
    0,
    0,
    0
  );
  anchors.lamp = V(lx, -0.06, lz);
  // Positive current goes a → b, out through the rear ring and left brush,
  // across the switch/filament, then back through the front ring to c.
  const pathOf = (wireMesh) => wireMesh.geometry.parameters.path.getPoints(12);
  const rotorTrack = conductorTrack([
    V(0, -.336, 2.11), ...pathOf(coilTail).reverse(), ...pathOf(coilWinding).reverse(), V(0, .336, 1.67)
  ]);
  const externalTrack = conductorTrack([
    V(-.336, axisY, 1.67), ...brushBraids[0].getPoints(12), ...pathOf(switchLead),
    V(-2.15, -.77, 2.27), V(-1.27, -.77, 2.27), ...pathOf(lampLead),
    V(lx - .055, -.69, lz), V(lx - .143, -.17, lz), ...filamentCurve.getPoints(140),
    V(lx + .143, -.17, lz), V(lx + .055, -.69, lz), ...pathOf(returnLead).reverse(),
    ...brushBraids[1].getPoints(12).reverse(), V(.336, axisY, 2.11)
  ]);
  const dots = createCurrentDots([
    { parent: rotor, track: rotorTrack },
    { parent: group, track: externalTrack },
    { parent: group, track: slipRingTrack(axisY, 1.67, true) },
    { parent: group, track: slipRingTrack(axisY, 2.11, false), start: externalTrack.length }
  ]);
  let travel = 0, previousAngle;
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = haloCanvas.height = 128;
  const haloContext = haloCanvas.getContext('2d');
  const gradient = haloContext.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255,255,232,0.97)');
  gradient.addColorStop(0.18, 'rgba(255,231,125,0.91)');
  gradient.addColorStop(0.4, 'rgba(255,177,52,0.58)');
  gradient.addColorStop(0.71, 'rgba(255,181,58,0.14)');
  gradient.addColorStop(1, 'rgba(255,190,76,0)');
  haloContext.fillStyle = gradient;
  haloContext.fillRect(0, 0, 128, 128);
  const haloMap = new THREE.CanvasTexture(haloCanvas);
  haloMap.colorSpace = THREE.SRGBColorSpace;
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: haloMap, transparent: true, depthWrite: false, toneMapped: false })
  );
  halo.position.set(lx, -0.16, lz);
  lamp.add(halo);
  // This optical overlay has no hardware surface to pick.
  halo.raycast = () => {};
  const lampLight = new THREE.PointLight(0xffbf61, 0, 3.5, 2);
  lampLight.position.set(lx, -0.1, lz);
  lamp.add(lampLight);
  const coolGlass = new THREE.Color(0x829ba3),
    hotGlass = new THREE.Color(0xffc348);

  const field = new THREE.Group();
  field.visible = false;
  group.add(field);
  const fieldMat = new THREE.MeshBasicMaterial({
    color: 0x087e95,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  for (const z of [-0.92, 0.34])
    for (const y of [-0.42, 0.48]) {
      const dx = Math.sqrt(1.58 ** 2 - y * y) - 0.052;
      rod(field, [-dx, axisY + y, z], [dx, axisY + y, z], 0.012, fieldMat, 6);
      const arrow = mesh(field, new THREE.ConeGeometry(0.066, 0.21, 8), fieldMat, 0.7, axisY + y, z);
      arrow.rotation.z = -Math.PI / 2;
    }

  function update(angle, signedSpeed, fieldVisible, closed = true, manual = false, polarity = 1, moving = true) {
    rotor.rotation.z = angle;
    drive.update(angle, manual);
    if (field.scale.x !== polarity) {
      field.scale.x = polarity;
      for (const { pole, badge, anchor, x } of poles) {
        pole.scale.x = polarity;
        // Keep the printed letter upright when its whole assembly moves across the air gap.
        badge.scale.x = polarity;
        anchor.x = x * polarity;
      }
    }
    field.visible = fieldVisible;
    blade.rotation.z = closed ? 0 : 0.77;
    const { current } = sampleGenerator(angle, signedSpeed, closed, polarity);
    if (moving && previousAngle !== undefined) travel += currentTravel(previousAngle, angle, closed, polarity);
    previousAngle = angle;
    dots.update(angle, current, travel);
    const power = Math.min(current * current, 4);
    const warmth = Math.min(1, Math.sqrt(power) * 0.94);
    filament.emissiveIntensity = power * 4;
    glass.color.copy(coolGlass).lerp(hotGlass, warmth);
    glass.opacity = 0.17 + warmth * 0.4;
    glass.emissive.setRGB(power * 0.21, power * 0.073, 0);
    halo.visible = power > 1e-8;
    halo.material.opacity = Math.min(0.85, power * 0.72);
    halo.scale.setScalar(1.2 + 0.27 * Math.sqrt(power));
    lampLight.intensity = power * 1.2;
    anchors.coil.set(-side * Math.sin(angle), axisY + side * Math.cos(angle), 0.18);
    for (const { tag, ends, y, z } of callouts) {
      const x = -y * Math.sin(angle),
        h = axisY + y * Math.cos(angle),
        rear = z === back;
      const labelX = rear ? x * 0.77 : x * 1.15;
      tag.position.set(labelX, h + (rear ? 0.24 : -0.005), z + (rear ? -0.24 : 0.28));
      ends.setXYZ(0, x, h, z);
      ends.setXYZ(1, labelX, h + (rear ? 0.18 : 0), z + (rear ? -0.175 : 0.19));
      ends.needsUpdate = true;
    }
  }
  update((68 * Math.PI) / 180, 0, false, true, true);
  return {
    group, anchors, update, crank: drive.crank,
    get currentDotPhase() { return THREE.MathUtils.euclideanModulo(travel / DOT_SPACING, 1); },
  };
}
