import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const part = (id, name, role, detail) => ({ id, name, role, detail });
const turbine = part(
  'turbine',
  '汽轮机',
  '蒸汽推动叶片',
  '蒸汽在汽轮机内膨胀，经静止的导向叶片改变流向，推动各排动叶和转轴。模型打开部分机壳，放大级间距并放慢转速，便于分清静叶与动叶。'
);
const generator = part(
  'generator',
  '发电机',
  '机械能转化为电能',
  '转轴带动发电机转子旋转，定子绕组中的磁通量周期性变化，产生交流电压。接通外电路后可向负载供电。'
);
const condenser = part(
  'condenser',
  '凝汽器',
  '乏汽凝结成水',
  '汽轮机排出的乏汽经排汽管进入凝汽器，在冷却管外放热、液化，成为凝结水。冷却水从管内流过，两股水隔着管壁交换热量。'
);
const pump = part(
  'pump',
  '给水泵',
  '将水送回锅炉',
  '模型将凝结水泵和给水泵等环节合并显示。水泵提高水的压强，使水沿蓝色管道返回锅炉，重新吸热。'
);
const cooling = part(
  'cooling',
  '冷却塔',
  '把余热散入环境',
  '循环冷却水从凝汽器带走热量，在塔内与空气接触，部分水蒸发散热。冷却后的水沿青绿色管道返回凝汽器。'
);
const steamCycle = ['化学能', '内能', '机械能', '电能'];
export const plants = [
  {
    id: 'thermal',
    name: '火力发电',
    subtitle: '超超临界燃煤机组 · 江水直流冷却',
    summary: '跟着一股蒸汽走一圈：煤燃烧放热，锅炉产生的高温高压蒸汽推动汽轮机，汽轮机再带动同轴的发电机。',
    chain: steamCycle,
    parts: [
      part(
        'fuel',
        '输煤装置',
        '把燃料送入锅炉',
        '输送带把煤送往燃料处理设备。实际煤粉炉还要破碎、磨煤，再用气流将煤粉送入燃烧器。模型把煤块放大，并将处理和输送环节缩短为一个进料口。'
      ),
      part(
        'boiler',
        '直流锅炉',
        '把水加热成蒸汽',
        '给水沿受热管单向流过水冷壁和过热器，吸收燃煤放出的热，形成进入汽轮机的高温高压蒸汽。模型以连续管路示意正常发电阶段，压缩了受热面和中间再热环节。'
      ),
      turbine,
      part(
        'generator',
        '发电机',
        '旋转磁极、固定线圈',
        '汽轮机和发电机共用传动轴。红、蓝两极随轴旋转，固定在外圈的铜色定子绕组中产生交变电压。剖开的外壳便于沿轴比较两台机器。'
      ),
      condenser,
      pump,
      part('cooling','江水冷却水路','用长江水带走乏汽放出的热','江水经取水口进入凝汽器换热管，吸热后经排水口回到江中。江水与做功后的乏汽隔着管壁换热，蓝色给水沿另一条回路返回锅炉。'),
      part(
        'chimney',
        '烟囱',
        '排出处理后的烟气',
        '沿炉后烟道找到烟气净化设备及烟囱。净化环节经压缩呈现，剖口中的灰色箭头标出烟气去向。'
      ),
    ],
  },
  {
    id: 'hydro',
    name: '水力发电',
    subtitle: '水库式水电站',
    summary: '利用上下游水位差，让水流沿压力管道向下流动。水轮机把水流的能量传给发电机。',
    chain: ['水的重力势能', '水流动能', '机械能', '电能'],
    parts: [
      part(
        'reservoir',
        '水库与大坝',
        '形成水位差',
        '大坝拦水，让上游水面高于下游。相同质量的水经历的落差越大，能释放的重力势能越多。'
      ),
      part('penstock', '压力管道', '引水至机组', '闸门调节进入管道的流量，水沿压力管道流向低处的水轮机。'),
      part('runner', '水轮机', '水流推动转轮', '水流穿过转轮，推动叶片和竖直转轴转动，再从尾水道流向下游。'),
      generator,
    ],
  },
  {
    id: 'nuclear',
    name: '核能发电',
    subtitle: '压水堆核电站',
    summary: '核裂变释放热量。一回路的水将热量送到蒸汽发生器，二回路产生蒸汽，再推动汽轮机发电。',
    chain: ['核能', '内能', '机械能', '电能'],
    parts: [
      part(
        'reactor',
        '核反应堆',
        '为一回路供热',
        '堆芯中受控的核裂变释放热量。高压的一回路水流经堆芯，吸热后流向蒸汽发生器。'
      ),
      part(
        'exchanger',
        '蒸汽发生器',
        '一、二回路隔壁换热',
        '一回路水在管内流动，把热量传给管外的二回路水。二回路水受热产生蒸汽，两回路的水各自循环。'
      ),
      turbine,
      generator,
      condenser,
    ],
  },
  {
    id: 'wind',
    name: '风力发电',
    subtitle: '水平轴风力机',
    summary: '流动的空气作用在叶片上，驱动风轮。机舱内的发电机把转轴输入的机械能转化为电能。',
    chain: ['风的动能', '机械能', '电能'],
    parts: [
      part(
        'rotor',
        '风轮',
        '从风中获取能量',
        '三片叶片和轮毂一起转动。叶片受到空气动力作用，带动低速轴旋转。'
      ),
      part(
        'nacelle',
        '机舱与发电机',
        '将转动转化为电能',
        '沿主风机的剖开机舱，可看到轮毂、传动轴和发电机相连。这台教学机组采用直接驱动，其他风机也可用齿轮箱增速。'
      ),
      part(
        'tower',
        '塔架',
        '支撑机舱与风轮',
        '塔架把机舱和风轮支撑在较高位置。电缆沿塔身向下，将电能送往变电设备。'
      ),
    ],
  },
  {
    id: 'solar',
    name: '光伏发电',
    subtitle: '并网光伏电站',
    summary: '太阳能电池吸收光后直接输出直流电。逆变器将直流电转换成交流电，整个过程无需汽轮机或旋转发电机。',
    chain: ['太阳辐射能', '直流电', '交流电'],
    parts: [
      part(
        'panels',
        '光伏组件',
        '将光能转化为电能',
        '组件由多个半导体太阳能电池构成。受光时，电池两端产生电压，接入回路即可输出直流电。'
      ),
      part(
        'inverter',
        '逆变器',
        '把直流电变成交流电',
        '白色箭头只标示直流侧的常规电流方向：电流从组件正极流向逆变器，经回线返回负极。逆变器把直流电变成适于并网的交流电。'
      ),
      part(
        'transformer',
        '升压变压器',
        '升高交流电压',
        '将逆变器输出的交流电升压后送入电网。在输送相同功率时，提高电压可以减小线路上的电流。'
      ),
    ],
  },
  {
    id: 'geothermal',
    name: '地热发电',
    subtitle: '闪蒸式地热电站',
    summary: '深处的高温高压地热水被引至地面。降压时，一部分水迅速汽化，分离出的蒸汽驱动汽轮发电机组。',
    chain: ['地热能', '机械能', '电能'],
    parts: [
      part(
        'well',
        '生产井',
        '引出地热流体',
        '井管通向深处的热储层，将高温高压地热水引到地面。模型用剖面表示地下井道，深度大幅缩短。'
      ),
      part(
        'separator',
        '闪蒸分离器',
        '降压闪蒸并分离汽水',
        '压力降低，部分热水汽化。分离器把蒸汽送向汽轮机，其余热水可回灌地下。'
      ),
      turbine,
      generator,
      part(
        'reinjection',
        '回灌井',
        '把流体送回地下',
        '分离后的热水和可回收的凝结水可经回灌井送回地下，有助于维持热储层压力。'
      ),
    ],
  },
  {
    id: 'tidal',
    name: '潮汐发电',
    subtitle: '坝式潮汐电站',
    summary: '涨潮时蓄水，退潮时海面降低。利用蓄水池和外海之间的水位差，放水推动水轮发电机组。',
    chain: ['潮汐势能', '水流动能', '机械能', '电能'],
    parts: [
      part(
        'basin',
        '蓄水池',
        '储存潮水',
        '拦潮坝把海湾的一部分围成蓄水池。此处定格的是退潮发电阶段，池内水面高于外海。'
      ),
      part(
        'sluice',
        '拦潮坝与闸门',
        '控制进出水流',
        '涨潮时可开闸蓄水，关闸后等待形成水位差，退潮时再让蓄水经机组流向外海。'
      ),
      part(
        'runner',
        '水轮机',
        '从潮水中获取能量',
        '流经通道的海水推动叶片。青蓝色流向标由蓄水池穿过机组指向外海。这里放慢水流并保持两侧水位以观察一个发电阶段；双向机组也可在涨潮时发电。'
      ),
      generator,
    ],
  },
  {
    id: 'biomass',
    name: '生物质发电',
    subtitle: '生物质直燃电站',
    summary: '使用秸秆、木屑等生物质作燃料。这里演示直接燃烧供热，后续的蒸汽发电过程与燃煤蒸汽电厂相似。',
    chain: steamCycle,
    parts: [
      part(
        'fuel',
        '燃料料仓',
        '储存和输送生物质',
        '秸秆、木屑等燃料经适当处理后送入锅炉。燃料中的化学能来自生物质的形成过程。'
      ),
      part(
        'boiler',
        '生物质锅炉',
        '燃烧供热、产生蒸汽',
        '燃料在炉内燃烧，放出的热量经受热面传给水，产生驱动汽轮机的蒸汽。'
      ),
      turbine,
      generator,
      condenser,
      pump,
      cooling,
      part(
        'chimney',
        '烟囱',
        '排出处理后的烟气',
        '经过净化处理的燃烧烟气从烟囱排出。生物质燃烧同样需要控制烟气中的污染物。'
      ),
    ],
  },
  {
    id: 'gas',
    name: '燃气发电',
    subtitle: '单轴燃气—蒸汽联合循环',
    summary: '燃气推动燃气涡轮后，其排气余热在余热锅炉中产生蒸汽。燃气涡轮与汽轮机先后利用燃料释放的能量，通过同一轴系驱动发电机。',
    chain: steamCycle,
    parts: [
      part(
        'compressor',
        '压气机',
        '压缩进气',
        '外部空气进入压气机，旋转的压气机叶片对空气做功，提高空气压力。'
      ),
      part('combustor', '燃烧室', '形成高温燃气', '燃料与压缩空气混合并燃烧，气体温度升高，随后流入涡轮。'),
      part(
        'gasTurbine',
        '燃气涡轮',
        '燃气膨胀做功',
        '高温燃气在涡轮中膨胀，推动叶片。排气经后方的粗烟道进入余热锅炉。'
      ),
      part('hrsg','余热锅炉','回收燃机排气余热','高温烟气流过受热管外侧，管内的水受热产生蒸汽。橙色管路向汽轮机送汽，尾部烟囱排出换热后的烟气。'),
      turbine,
      generator,
      part('condensate','凝汽与给水','凝结乏汽并将水送回余热锅炉','汽轮机乏汽在凝汽器中放热凝结，经泵送回余热锅炉。独立的海水回路通过管壁带走热量，图中将凝结水泵和给水泵合并展示。'),
    ],
  },
  {
    id: 'csp',
    name: '光热发电',
    subtitle: '熔盐塔式光热电站',
    summary: '定日镜把太阳光反射到塔顶，先加热熔盐。热盐在蒸汽发生器中隔壁加热水，产生的蒸汽推动汽轮发电机组。冷热盐罐使集热与用热能够错开。',
    chain: ['太阳辐射能', '内能', '机械能', '电能'],
    parts: [
      part(
        'mirrors',
        '定日镜',
        '把阳光反射至塔顶',
        '定日镜随太阳位置调整角度。金色折线按反射定律画出三条代表光路，光点依次经过入射、反射两段；镜场与光的传播速度均采用教学尺度。'
      ),
      part(
        'receiver',
        '塔顶吸热器',
        '用聚集的太阳光加热熔盐',
        '冷盐由泵送上塔顶，在吸热器中接受集中的太阳辐射后升温。热盐从塔上流向热盐罐，液态熔盐在盐侧循环。'
      ),
      part('storage','冷热盐罐','将储热和放热分开','红色管道表示热盐，蓝绿色管道表示相对较冷的液态盐。集热时热盐入热罐，发电时热盐流向换热器。图中将泵和阀门简化。'),
      part('exchanger','蒸汽发生器','盐、水隔壁换热','热盐放热后返回冷盐罐。另一侧的水吸热产生蒸汽，沿橙色管道进入汽轮机。两种工质沿各自的管路流动。'),
      part('aircool','空冷与回水','蒸汽冷凝后回到水侧','汽轮机排汽放热凝结，余热最终散入空气。蓝色回水管将凝结水经泵送回蒸汽发生器。模型合并表示空冷、集水和给水等设备。'),
      turbine,
      generator,
    ],
  },
];

const C = {
  stone: 0x88969d,
  light: 0xc9d4d6,
  dark: 0x263641,
  steel: 0x637f8c,
  brass: 0xce994e,
  steam: 0xea9655,
  exhaust: 0xa4a7b1,
  return: 0x539dcd,
  cool: 0x42aaa9,
  green: 0x508e83,
  water: 0x2c91a3,
  land: 0x738775,
  copper: 0xbb6d43,
  flame: 0xf28c43,
};
const V = (a) => new THREE.Vector3(...a);
const up = new THREE.Vector3(0, 1, 0);
const floor = -0.83;
const tau = Math.PI * 2;
const materials = new Map();
function material(color) {
  if (!materials.has(color))
    materials.set(
      color,
      new THREE.MeshStandardMaterial({
        color,
        metalness: [C.brass, C.copper, C.steel].includes(color) ? 0.42 : 0.16,
        roughness: 0.57,
        side: THREE.DoubleSide,
        ...(color === C.flame ? { emissive: 0xa44213, emissiveIntensity: 0.49 } : {}),
      })
    );
  return materials.get(color);
}
function mesh(parent, geometry, color, position = [0, 0, 0]) {
  const item = new THREE.Mesh(geometry, material(color));
  item.position.fromArray(position);
  parent.add(item);
  return item;
}
function box(g, pos, size, color) {
  return mesh(g, new THREE.BoxGeometry(...size), color, pos);
}
function cyl(g, pos, top, bottom, height, color, segments = 24) {
  return mesh(g, new THREE.CylinderGeometry(top, bottom, height, segments), color, pos);
}
function ball(g, pos, r, color) {
  return mesh(g, new THREE.SphereGeometry(r, 12, 8), color, pos);
}
function rod(g, a, b, r, color, segments = 12) {
  const start = V(a),
    end = V(b),
    delta = end.clone().sub(start);
  const item = cyl(g, start.clone().lerp(end, 0.5).toArray(), r, r, delta.length(), color, segments);
  item.quaternion.setFromUnitVectors(up, delta.normalize());
  return item;
}
function pipe(g, points, r, color) {
  points.slice(1).forEach((p, i) => {
    rod(g, points[i], p, r, color);
    if (i) ball(g, points[i], r, color);
  });
}
function partGroup(ctx, id, p) {
  const g = new THREE.Group();
  g.userData.part = id;
  ctx.anchors[id] = V([p[0], p[1] + floor, p[2]]);
  ctx.body.add(g);
  return g;
}
function rotating(ctx, parent, pos, axis, factor = 1) {
  const g = new THREE.Group();
  g.position.fromArray(pos);
  parent.add(g);
  ctx.animations.push((angle) => {
    g.rotation[axis] = factor * angle;
  });
  return g;
}
function flow(ctx, parent, points, r, color, drawPipe = true, markerColor = C.light) {
  if (drawPipe) pipe(parent, points, r, color);
  const path = new THREE.CurvePath();
  points.slice(1).forEach((p, i) => path.add(new THREE.LineCurve3(V(points[i]), V(p))));
  const count = Math.max(1, Math.floor(path.getLength() / 1.5));
  const markers = [];
  for (let i = 0; i < count; i++)
    markers.push(mesh(parent, new THREE.ConeGeometry(r * 1.8, r * 3.2, 10), markerColor, [0, 0, 0]));
  markers.forEach((m) => (m.userData.moving = true));
  ctx.animations.push((angle) => {
    markers.forEach((m, i) => {
      const t = THREE.MathUtils.euclideanModulo(angle / tau + i / count, 1);
      path.getPoint(t, m.position);
      m.quaternion.setFromUnitVectors(up, path.getTangent(t));
    });
  });
}
function plinth(ctx, color = C.stone) {
  const b = ctx.body;
  box(b, [0, -0.16, 0], [7.95, 0.26, 4.4], C.dark);
  box(b, [0, -0.012, 0], [7.88, 0.045, 4.33], color);
  for (const x of [-3.81, 3.81])
    for (const z of [-2.02, 2.02]) cyl(b, [x, 0.02, z], 0.045, 0.045, 0.025, C.steel, 8);
}
function drumX(g, x, y, z, r, len, color) {
  const d = cyl(g, [x, y, z], r, r, len, color, 32);
  d.rotation.z = Math.PI / 2;
  return d;
}
function shellX(g, x, y, z, radius, length, start, arc, color) {
  const shell = mesh(g, new THREE.CylinderGeometry(radius, radius, length, 32, 1, true, start, arc), color, [
    x,
    y,
    z,
  ]);
  shell.rotation.z = -Math.PI / 2;
  return shell;
}
function turbineBlade(g, x, radius, angle, fixed, color) {
  // A curved, twisted airfoil cross-section with a wider root and a narrow tip.
  const vertices = [],
    indices = [];
  for (let station = 0; station < 3; station++) {
    const t = station / 2,
      r = radius * (0.39 + 0.6 * t);
    const chord = radius * (0.28 - 0.05 * t),
      twist = (fixed ? -1 : 1) * (0.42 + 0.32 * t);
    const section = [
      [-1, -0.05],
      [-0.5, 0.23],
      [0.3, 0.28],
      [1, 0],
      [0.15, 0.03],
      [-0.57, 0.02],
    ];
    for (const [a, b] of section) {
      const tangent = chord * (a * Math.sin(twist) + b * Math.cos(twist));
      vertices.push(
        x + chord * (a * Math.cos(twist) - b * Math.sin(twist)),
        r * Math.cos(angle) - tangent * Math.sin(angle),
        r * Math.sin(angle) + tangent * Math.cos(angle)
      );
    }
    if (station)
      for (let k = 0; k < 6; k++) {
        const a = (station - 1) * 6 + k,
          b = (station - 1) * 6 + ((k + 1) % 6);
        indices.push(a, b, b + 6, a, b + 6, a + 6);
      }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  // The static merge routine expects the same attributes as the cylinder hubs.
  geometry.setAttribute(
    'uv',
    new THREE.Float32BufferAttribute(new Float32Array((vertices.length / 3) * 2), 2)
  );
  mesh(g, geometry, color, [0, 0, 0]);
}
function finsX(ctx, g, x, y, z, radius, len) {
  const rotor = rotating(ctx, g, [x, y, z], 'x');
  const guides = new THREE.Group();
  guides.position.set(x, y, z);
  g.add(guides);
  drumX(rotor, 0, 0, 0, 0.085, len + 0.25, C.steel);
  for (let k = 0; k < 4; k++) {
    const pos = -len * 0.42 + k * len * 0.27,
      r = radius * (0.65 + 0.1 * k);
    drumX(rotor, pos, 0, 0, r * 0.42, 0.11, C.brass);
    for (let i = 0; i < 15; i++) {
      const a = (i * tau) / 15 + k * 0.13;
      turbineBlade(rotor, pos, r, a, false, k % 2 ? C.brass : C.light);
      // Only the rear half of each fixed diaphragm remains in the cutaway.
      if (k > 0 && Math.sin(a) < -0.08) turbineBlade(guides, pos - len * 0.135, r * 1.02, a, true, C.steel);
    }
  }
  // Reveal the front/top of the casing while retaining the rear wall and split flanges.
  const casing = mesh(
    g,
    new THREE.CylinderGeometry(radius * 1.05, radius * 0.8, len, 32, 1, true, Math.PI / 2, Math.PI),
    C.steel,
    [x, y, z]
  );
  casing.rotation.z = -Math.PI / 2;
  box(g, [x, y - radius * 0.64, z], [len + 0.12, 0.1, radius * 1.55], C.steel);
  for (const side of [-1, 1]) {
    const zz = z + side * radius * 0.77;
    box(g, [x, y - radius * 0.43, zz], [len + 0.07, 0.04, 0.09], C.steel);
    for (let i = 0; i < 6; i++)
      cyl(
        g,
        [x - len * 0.43 + i * len * 0.172, y - radius * 0.43 + 0.034, zz],
        0.026,
        0.026,
        0.032,
        C.brass,
        6
      );
  }
}
function electricMachine(ctx, g, x, y, z, len = 1.05, r = 0.43, cutaway = false) {
  if (cutaway) {
    // Remove the camera-facing part of the stator so each stationary coil and the rotor are distinct.
    shellX(g, x, y, z, r, len, 0.4 * Math.PI, 1.22 * Math.PI, C.green);
    for (let j = 0; j < 7; j++) {
      const a = Math.PI * (0.48 + j * 0.174),
        b = a + 0.22;
      const x1 = x - len * 0.4,
        x2 = x + len * 0.4,
        rad = r * 0.88;
      for (let turn = 0; turn < 2; turn++) {
        const rr = rad - 0.022 * turn;
        pipe(
          g,
          [
            [x1, y - rr * Math.sin(a), z + rr * Math.cos(a)],
            [x2, y - rr * Math.sin(a), z + rr * Math.cos(a)],
            [x2 + 0.048, y - rr * Math.sin((a + b) / 2), z + rr * Math.cos((a + b) / 2)],
            [x2, y - rr * Math.sin(b), z + rr * Math.cos(b)],
            [x1, y - rr * Math.sin(b), z + rr * Math.cos(b)],
            [x1 - 0.048, y - rr * Math.sin((a + b) / 2), z + rr * Math.cos((a + b) / 2)],
            [x1, y - rr * Math.sin(a), z + rr * Math.cos(a)],
          ],
          0.018,
          C.copper
        );
      }
    }
    for (let i = 0; i < 8; i++)
      shellX(g, x + len * (i * 0.11 - 0.39), y, z, r * 1.05, 0.034, 0.4 * Math.PI, 1.22 * Math.PI, C.steel);
  } else {
    drumX(g, x, y, z, r, len, C.green);
    for (let i = 0; i < 9; i++) drumX(g, x - len * 0.4 + i * len * 0.1, y, z, r * 1.06, 0.035, C.steel);
  }
  for (const side of [-1, 1]) {
    drumX(g, x + side * len * 0.515, y, z, r * 0.93, 0.1, C.light);
    box(g, [x + side * len * 0.32, y - r * 0.87, z], [0.19, 0.27, r * 1.8], C.dark);
  }
  box(g, [x, y + r, z], [len * 0.52, 0.15, r * 0.75], C.green);
  if (cutaway) {
    for (let i = -1; i <= 1; i++) {
      const xx = x + i * len * 0.17;
      cyl(g, [xx, y+r+.13, z], .024, .030, .19, C.copper);
      for (let fin = 0; fin < 3; fin++)
        cyl(g, [xx, y+r+.105+fin*.035, z], .048, .052, .014, C.light);
    }
  }
  const shaft = rotating(ctx, g, [x, y, z], 'x');
  if (cutaway) {
    drumX(shaft, 0, 0, 0, r * 0.53, len * 0.88, C.steel);
    for (const [angle, color] of [
      [0, 0xb54b3f],
      [Math.PI, 0x276e98],
    ]) {
      shellX(shaft, 0, 0, 0, r * 0.62, len * 0.75, angle + 0.14, Math.PI - 0.28, color);
    }
  }
  drumX(shaft, 0, 0, 0, r * 0.28, len + 0.49, C.brass);
  box(shaft, [len * 0.63, r * 0.105, 0], [0.07, r * 0.35, r * 0.5], C.steel);
}
function coolingTower(g, x, z, r = 0.72, h = 2.45) {
  const profile = [
    [r * 0.93, 0.3],
    [r * 0.99, 0.38],
    [r * 0.79, h * 0.33],
    [r * 0.6, h * 0.63],
    [r * 0.59, h * 0.76],
    [r * 0.63, h],
    [r * 0.57, h],
    [r * 0.53, h * 0.77],
  ];
  mesh(
    g,
    new THREE.LatheGeometry(
      profile.map((p) => new THREE.Vector2(...p)),
      36
    ),
    C.light,
    [x, 0, z]
  );
  cyl(g, [x, 0.075, z], r * 1.04, r * 1.08, 0.15, C.steel, 32);
  for (const [v,t] of [[.38,.99],[h*.63,.60],[h,.63]]) {
    const rim=mesh(g,new THREE.TorusGeometry(r*t,.012,6,48),C.stone,[x,v,z]);
    rim.rotation.x=Math.PI/2;
  }
  for (let i = 0; i < 14; i++) {
    const a = (i * tau) / 14,
      b = a + 0.18;
    rod(
      g,
      [x + r * 0.9 * Math.cos(a), 0.1, z + r * 0.9 * Math.sin(a)],
      [x + r * 0.88 * Math.cos(b), 0.35, z + r * 0.88 * Math.sin(b)],
      0.035,
      C.stone
    );
  }
}
function boilerUnit(ctx, g, x, z, onceThrough) {
  const w = 1.18,
    h = 2.24,
    d = 0.99;
  box(g, [x, h / 2, z - d / 2], [w, h, 0.095], C.steel);
  for (const dx of [-w / 2, w / 2]) {
    box(g, [x + dx, 1.05, z], [0.09, 2.1, d], C.stone);
    box(g, [x + dx, 1.06, z + d / 2], [0.085, 2.12, 0.085], C.light);
  }
  box(g, [x, 0.16, z], [w + 0.16, 0.3, d + 0.16], C.dark);
  if (!onceThrough) drumX(g, x, h - 0.13, z, 0.22, w + 0.14, C.steel);
  // Visible turns of a continuous wall tube in the cutaway furnace.
  const coil = [];
  for (let i = 0; i < 5; i++) {
    const y = 0.84 + i * 0.225,
      side = i % 2 ? -1 : 1;
    coil.push([x - 0.46 * side, y, z + 0.12], [x + 0.46 * side, y, z + 0.12]);
  }
  if (onceThrough) {
    // Above the waterwall, closely spaced pendant tubes represent the superheater.
    coil.push([x+.46,2.13,z+.12],[x+.46,2.13,z+.31]);
    for(let n=0;n<6;n++){
      const xx=x+.46-n*.062, yy=n%2?2.13:1.78;
      coil.push([xx,yy,z+.31],[xx-.062,yy,z+.31]);
    }
    coil.push([x+.02,2.13,z+.31],[x+.02,2.13,z],[x+.02,2.23,z]);
  } else coil.push([x + 0.46, 2.1, z + 0.12]);
  pipe(g, coil, 0.052, C.copper);
  for (let i = 0; i < 6; i++) {
    const xx = x + ((i % 3) - 1) * 0.26,
      zz = z + (i < 3 ? 0.2 : -0.08);
    const flame = new THREE.Group();
    flame.position.set(xx, 0.3, zz);
    g.add(flame);
    const profile = [
      [0.08, 0],
      [0.14, 0.07],
      [0.13, 0.18],
      [0.085, 0.31],
      [0.05, 0.41],
      [0.001, 0.54],
    ];
    const skin = new THREE.LatheGeometry(
      profile.map(([r, v]) => new THREE.Vector2(r, v)),
      10
    );
    const verts = skin.attributes.position;
    for (let k = 0; k < verts.count; k++)
      verts.setX(k, verts.getX(k) + 0.08 * Math.sin(verts.getY(k) * 7) * verts.getY(k));
    skin.computeVertexNormals();
    mesh(flame, skin, C.flame, [0, 0, 0]);
    const core = cyl(flame, [0.014, 0.14, 0.067], 0.008, 0.092, 0.32, 0xffc24a, 9);
    core.rotation.z = -0.15;
    ctx.animations.push((angle) => {
      flame.scale.y = 0.94 + 0.17 * Math.sin(5 * angle + 1.13 * i) + 0.065 * Math.sin(9 * angle - 0.72 * i);
      flame.rotation.z = 0.08 * Math.sin(4 * angle + i * 2.27);
    });
  }
  box(g, [x, h + 0.04, z], [w + 0.2, 0.1, d + 0.14], C.stone);
  // The service gallery and ladder sit behind the furnace cutaway.
  for (const level of [0.9, 1.78]) {
    box(g, [x, level, z - 0.61], [w + 0.22, 0.05, 0.28], C.steel);
    box(g, [x+.70,level,z-.02], [.21,.05,1.36], C.steel);
    for(const dz of [-.68,-.22,.22,.61])
      rod(g,[x+.79,level,z+dz],[x+.79,level+.20,z+dz],.014,C.brass,8);
    for(const rail of [.10,.20])
      rod(g,[x+.79,level+rail,z-.68],[x+.79,level+rail,z+.61],.012,C.brass,8);
    for (const xx of [x - 0.65, x, x + 0.65])
      rod(g, [xx, level, z - 0.73], [xx, level + 0.2, z - 0.73], 0.012, C.brass, 8);
    rod(g, [x - 0.65, level + 0.2, z - 0.73], [x + 0.65, level + 0.2, z - 0.73], 0.014, C.brass, 8);
  }
  for (const xx of [x - 0.7, x - 0.53]) rod(g, [xx, 0.06, z - 0.73], [xx, 2.33, z - 0.73], 0.015, C.steel);
  for (let k = 1; k < 15; k++)
    rod(g, [x - 0.7, k * 0.155, z - 0.73], [x - 0.53, k * 0.155, z - 0.73], 0.013, C.light);
}
function feedConveyor(ctx, parent, isBio) {
  const start = V([-3.36, 0.34, 1.22]),
    finish = V([-2.14, 0.74, 0.37]);
  const along = finish.clone().sub(start),
    length = along.length();
  along.normalize();
  const across = along.clone().cross(up).normalize(),
    normal = across.clone().cross(along).normalize();
  const frame = new THREE.Group();
  frame.position.copy(start);
  frame.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(along, normal, across));
  parent.add(frame);
  box(frame, [length / 2, 0, 0], [length, 0.09, 0.37], C.dark);
  for (const side of [-1, 1]) {
    rod(frame, [0, 0.025, side * 0.213], [length, 0.025, side * 0.213], 0.032, C.steel);
    for (let k = 0; k <= 3; k++) {
      const a = (k * length) / 4;
      rod(frame, [a, -0.04, side * 0.213], [a + length / 4, -0.17, side * 0.213], 0.013, C.brass);
    }
    rod(frame, [0, -0.17, side * 0.213], [length, -0.17, side * 0.213], 0.023, C.steel);
  }
  for (let i = 0; i < 5; i++) {
    const roller = cyl(frame, [(i * length) / 4, -0.06, 0], 0.061, 0.061, 0.46, C.steel);
    roller.rotation.x = Math.PI / 2;
  }
  for (const t of [0.16, 0.64]) {
    const xyz = start.clone().lerp(finish, t);
    for (const side of [-1, 1]) {
      const foot = xyz.clone().addScaledVector(across, side * 0.2);
      rod(parent, [foot.x, 0.045, foot.z], [foot.x, foot.y - 0.05, foot.z], 0.035, C.steel);
    }
  }
  for (let i = 0; i < 8; i++) {
    const piece = mesh(
      frame,
      new THREE.DodecahedronGeometry(0.081 + (i % 3) * 0.008),
      isBio ? 0xa57449 : 0x30393d,
      [0, 0, 0]
    );
    piece.userData.moving = true;
    piece.rotation.set(0.68 * i, 1.27 * i, 0.3 * i);
    ctx.animations.push((angle) => {
      const u = THREE.MathUtils.euclideanModulo(angle / tau + i / 8, 1);
      piece.position.set(u * length, 0.106, ((i % 3) - 1) * 0.066);
      piece.scale.setScalar(Math.min(1, u * 24, (1 - u) * 24));
    });
  }
  const inlet = cyl(parent, [-2.11, 0.64, 0.38], 0.22, 0.12, 0.3, C.steel, 8);
  inlet.rotation.z = -0.16;
}
// Soft moisture on the cooling tower. A deterministic alpha texture keeps the effect
// legible on white without depicting dark smoke or using external image assets.
let mistTexture;
function coolingMist(ctx, tower, x, height, z) {
  if (!mistTexture) {
    const n = 48,
      pixels = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const dx = ((x + 0.5) / n) * 2 - 1,
          dy = ((y + 0.5) / n) * 2 - 1,
          r = Math.hypot(dx, dy),
          k = 4 * (y * n + x);
        const d = Math.max(0, 1 - r * r),
          l = 1 - 0.18 * r - 0.06 * dy;
        pixels[k] = 201 * l;
        pixels[k + 1] = 220 * l;
        pixels[k + 2] = 230 * l;
        pixels[k + 3] = 255 * d * d * (0.82 + 0.18 * Math.sin(10 * dx) * Math.sin(8 * dy));
      }
    mistTexture = new THREE.DataTexture(pixels, n, n);
    mistTexture.colorSpace = THREE.SRGBColorSpace;
    mistTexture.magFilter = mistTexture.minFilter = THREE.LinearFilter;
    mistTexture.needsUpdate = true;
  }
  for (let i = 0; i < 9; i++) {
    const mat = new THREE.SpriteMaterial({
      map: mistTexture,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    const puff = new THREE.Sprite(mat);
    tower.add(puff);
    ctx.animations.push((angle) => {
      const t = THREE.MathUtils.euclideanModulo(angle / tau + i / 9, 1);
      puff.position.set(
        x + 0.32 * t + 0.14 * Math.cos(i * 2.4 + t),
        height + 0.06 + t * 0.88,
        z + 0.1 * Math.sin(i * 2.4 + t)
      );
      puff.scale.set(0.34 + 0.73 * t, 0.31 + 0.68 * t, 1);
      mat.opacity = 0.59 * Math.sin(Math.PI * t) ** 0.7;
    });
  }
}
function towerCooling(ctx) {
  const tower = partGroup(ctx, 'cooling', [2.55, 1.93, -1.22]);
  coolingTower(tower, 2.51, -1.15);
  coolingMist(ctx, tower, 2.51, 2.45, -1.15);
  flow(
    ctx,
    tower,
    [
      [0.56, 0.62, 0.6],
      [0.77, 0.62, 0.6],
      [0.77, 0.62, 1.34],
      [0.77, 0.25, 1.34],
      [3.32, 0.25, 1.34],
      [3.32, 0.25, -0.73],
      [3.32, 0.87, -0.73],
      [2.51, 0.87, -0.73],
    ],
    0.067,
    C.cool
  );
  flow(
    ctx,
    tower,
    [
      [2.53, 0.13, -0.65],
      [2.53, 0.2, -0.65],
      [2.92, 0.2, -0.65],
      [2.92, 0.2, 0.9],
      [0.56, 0.2, 0.9],
      [0.56, 0.42, 0.9],
    ],
    0.067,
    C.cool
  );
}
function riverCooling(ctx) {
  const g=partGroup(ctx,'cooling',[2.65,.56,-.98]);
  box(g,[2.12,.095,-1.51],[3.48,.15,1.04],0x66a9b8);
  box(g,[2.12,.17,-.96],[3.46,.29,.10],C.stone);
  for (let i=0;i<9;i++){
    const xx=.66+i*.36;
    rod(g,[xx,.19,-1.56-(i%2)*.18],[xx+.20,.19,-1.54-(i%2)*.18],.014,0x91c8ca,5);
  }
  box(g,[1.91,.35,-.92],[.67,.56,.38],C.stone);
  for(let i=0;i<6;i++)box(g,[1.67+i*.095,.36,-1.12],[.043,.28,.033],C.dark);
  cyl(g,[1.91,.67,-.90],.19,.2,.14,C.cool,20);
  // Intake to the lower water box; separate upper outlet sends warmed river water back.
  flow(ctx,g,[[1.91,.27,-1.48],[1.91,.27,-.91],[1.91,.27,-.56],[2.66,.27,-.56],[2.66,.27,.90],[.56,.27,.90],[.56,.42,.90]],.066,C.cool);
  flow(ctx,g,[[.56,.62,.60],[.78,.62,.60],[.78,.62,1.34],[.78,.24,1.34],[3.48,.24,1.34],[3.48,.24,-1.18],[3.48,.20,-1.49]],.067,C.cool);
  box(g,[3.48,.27,-1.04],[.44,.27,.16],C.steel);
}
function steamPlant(ctx, isBio) {
  plinth(ctx);
  const fuel = partGroup(ctx, 'fuel', [-3.1, 0.62, 0.87]);
  if (isBio) {
    for (const z of [0.42, 1.22]) {
      cyl(fuel, [-3.33, 0.58, z], 0.38, 0.38, 0.9, 0xb69666);
      cyl(fuel, [-3.33, 1.13, z], 0.02, 0.42, 0.24, C.copper);
      for (const h of [0.23, 0.72, 0.96]) cyl(fuel, [-3.33, h, z], 0.39, 0.39, 0.032, C.brass);
    }
  } else {
    box(fuel, [-3.12, 0.06, 1.18], [1.27, 0.1, 0.86], C.dark);
    for (let i = 0; i < 9; i++) {
      const piece = mesh(
        fuel,
        new THREE.DodecahedronGeometry(0.23 + (i % 3) * 0.035),
        i % 2 ? 0x323a40 : 0x455057,
        [-3.48 + (i % 3) * 0.32, 0.18 + (i === 4 ? 0.19 : 0), 0.94 + Math.floor(i / 3) * 0.23]
      );
      piece.rotation.set(i * 0.57, i * 0.36, i * 0.77);
    }
  }
  feedConveyor(ctx, fuel, isBio);
  const boiler = partGroup(ctx, 'boiler', [-1.89, 1.77, 0.05]);
  boilerUnit(ctx, boiler, -1.9, -0.13, !isBio);
  const turbo = partGroup(ctx, 'turbine', [-0.14, 1.33, 0.25]);
  for (const x of [-0.64, 0.39]) box(turbo, [x, 0.49, 0.29], [0.16, 0.98, 0.63], C.stone);
  finsX(ctx, turbo, -0.12, 1.18, 0.28, 0.46, 1.14);
  flow(
    ctx,
    boiler,
    [
      [-1.88, 2.23, -0.13],
      [-1.88, 2.54, -0.13],
      [-0.58, 2.54, -0.13],
      [-0.58, 1.38, -0.13],
      [-0.58, 1.38, 0.26],
    ],
    0.076,
    C.steam
  );
  const elec = partGroup(ctx, 'generator', [1.52, 1.45, 0.28]);
  // Main steam isolation valve and bolted pipe flanges on the boiler outlet.
  for(const xx of [-1.57,-1.12]){
    drumX(boiler,xx,2.54,-.13,.114,.045,C.steel);
    for(let k=0;k<6;k++){
      const a=tau*k/6;
      drumX(boiler,xx+.025,2.54+.093*Math.cos(a),-.13+.093*Math.sin(a),.014,.025,C.light);
    }
  }
  cyl(boiler,[-1.35,2.62,-.13],.04,.07,.16,C.brass);
  cyl(boiler,[-1.35,2.71,-.13],.016,.016,.10,C.steel);
  const wheel=mesh(boiler,new THREE.TorusGeometry(.089,.012,6,20),0xa6443d,[-1.35,2.76,-.13]);
  wheel.rotation.x=Math.PI/2;
  for(let k=0;k<3;k++){
    const a=tau*k/3;
    rod(boiler,[-1.35,2.76,-.13],[-1.35+.088*Math.cos(a),2.76,-.13+.088*Math.sin(a)],.009,0xa6443d,6);
  }
  for (const x of [1.06, 1.8]) box(elec, [x, 0.37, 0.28], [0.32, 0.74, 0.79], C.stone);
  drumX(elec, 0.67, 1.18, 0.28, 0.12, 0.48, C.brass);
  electricMachine(ctx, elec, 1.43, 1.18, 0.28, 1.13, 0.43, true);
  const cond = partGroup(ctx, 'condenser', [0.08, 0.52, 0.9]);
  // Front cutaway of the shell-and-tube condenser. The two isolated water boxes
  // at right feed and collect cooling water. Condensed exhaust collects in the sump below.
  box(cond, [0.02, 0.52, 0.36], [1.13, 0.61, 0.055], C.steel);
  box(cond, [0.02, 0.23, 0.67], [1.13, 0.09, 0.65], C.steel);
  box(cond, [0.02, 0.78, 0.67], [1.13, 0.05, 0.65], C.steel);
  box(cond, [-0.5, 0.52, 0.67], [0.075, 0.54, 0.65], C.steel);
  box(cond, [0.02, 0.285, 0.67], [1.01, 0.035, 0.57], C.return);
  box(cond, [0.53, 0.42, 0.77], [0.083, 0.12, 0.33], C.cool);
  box(cond, [0.53, 0.62, 0.77], [0.083, 0.12, 0.35], C.cool);
  for (let i = 0; i < 3; i++) {
    const zz = 0.63 + i * 0.11;
    pipe(
      cond,
      [
        [0.53, 0.42, zz],
        [-0.39, 0.42, zz],
        [-0.44, 0.47, zz],
        [-0.44, 0.57, zz],
        [-0.39, 0.62, zz],
        [0.53, 0.62, zz],
      ],
      0.035,
      C.cool
    );
  }
  for (let i = 0; i < 6; i++) {
    const drop = ball(cond, [-0.36 + i * 0.14, 0.38, 0.85], 0.029, C.return);
    drop.userData.moving = true;
    ctx.animations.push((angle) => {
      const t = THREE.MathUtils.euclideanModulo((angle / tau) * 3 + i / 6, 1);
      drop.position.y = 0.382 - t * t * 0.085;
      const size = Math.min(1, t * 5, (1 - t) * 8);
      drop.scale.set(size, size * (1 + 0.4 * t), size);
    });
  }
  flow(
    ctx,
    cond,
    [
      [0.27, 1.13, 0.32],
      [0.27, 1.13, 0.81],
      [0.27, 0.76, 0.81],
    ],
    0.095,
    C.exhaust
  );
  const pumps = partGroup(ctx, 'pump', [-1.16, 0.44, 1.56]);
  box(pumps, [-1.18, 0.1, 1.48], [0.7, 0.17, 0.43], C.stone);
  drumX(pumps, -1.14, 0.33, 1.48, 0.21, 0.46, C.return);
  cyl(pumps, [-1.31, 0.55, 1.48], 0.1, 0.1, 0.18, C.steel);
  flow(
    ctx,
    pumps,
    [
      [0.04, 0.32, 0.93],
      [0.04, 0.32, 1.48],
      [-1.08, 0.32, 1.48],
    ],
    0.056,
    C.return
  );
  flow(
    ctx,
    pumps,
    [
      [-1.35, 0.33, 1.48],
      [-2.36, 0.33, 1.48],
      [-2.36, 0.33, 0.38],
      [-2.36, 0.84, 0.38],
      [-2.36, 0.84, -0.01],
    ],
    0.058,
    C.return
  );
  if (isBio) towerCooling(ctx);
  else riverCooling(ctx);
  const stack = partGroup(ctx, 'chimney', [-3.01, 2.48, -1.3]);
  const stackSector = 1.62 * Math.PI;
  mesh(
    stack,
    new THREE.CylinderGeometry(0.16, 0.29, 2.84, 32, 1, true, 0.24 * Math.PI, stackSector),
    C.light,
    [-3.05, 1.42, -1.26]
  );
  for (const y of [2.3, 2.62]) {
    const r = 0.164 + (2.84 - y) * 0.046;
    mesh(
      stack,
      new THREE.CylinderGeometry(r - 0.004, r + 0.004, 0.16, 32, 1, true, 0.24 * Math.PI, stackSector),
      0xaa5846,
      [-3.05, y, -1.26]
    );
  }
  flow(
    ctx,
    stack,
    [
      [-3.05, 0.82, -1.26],
      [-3.05, 2.84, -1.26],
    ],
    0.062,
    C.stone,
    false,
    0x667d89
  );
  box(stack, [-2.53, 0.42, -1.13], [0.71, 0.67, 0.56], C.steel);
  for (let i = 0; i < 4; i++) {
    box(stack, [-2.8 + i * 0.17, 0.78, -1.13], [0.108, 0.06, 0.51], C.light);
    cyl(stack, [-2.8 + i * 0.17, 0.24, -1.14], 0.13, 0.056, 0.28, C.stone, 8);
  }
  flow(
    ctx,
    stack,
    [
      [-1.9, 0.82, -0.6],
      [-1.9, 0.82, -1.13],
      [-3.05, 0.82, -1.13],
      [-3.05, 0.82, -1.26],
    ],
    0.12,
    C.stone,
    true,
    0x505e69
  );
}

function water(g, x, z, w, d, h, color) {
  box(g, [x, h / 2, z], [w, h, d], color);
  for (let i = 0; i < 8; i++) {
    const xx = x + (((i * 0.317) % 1) - 0.5) * w * 0.75,
      zz = z + (((i * 0.451) % 1) - 0.5) * d * 0.85;
    box(g, [xx, h + 0.008, zz], [w * (0.07 + (i % 3) * 0.035), 0.012, 0.02], 0x81c9ca);
  }
}
function runnerY(ctx, g, x, y, z, r) {
  const rotor = rotating(ctx, g, [x, y, z], 'y');
  cyl(rotor, [0, 0, 0], r * 0.22, r * 0.32, 0.32, C.brass);
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8,
      blade = box(
        rotor,
        [Math.sin(a) * r * 0.57, 0, Math.cos(a) * r * 0.57],
        [r * 0.34, 0.096, r * 0.78],
        C.light
      );
    blade.rotation.order = 'YXZ';
    blade.rotation.y = a;
    blade.rotation.z = 0.46;
  }
}
function hydro(ctx) {
  plinth(ctx, C.land);
  const res = partGroup(ctx, 'reservoir', [-2.16, 1.64, -0.38]);
  water(res, -2.38, -0.12, 2.86, 3.68, 1.44, C.water);
  const dam = box(res, [-0.89, 0.83, -0.12], [0.47, 1.67, 3.8], C.stone);
  dam.rotation.z = 0.12;
  box(res, [-0.98, 1.68, -0.12], [0.56, 0.12, 3.87], C.light);
  for (let i = 0; i < 7; i++) box(res, [-0.68, 0.64, -1.78 + i * 0.55], [0.24, 1.26, 0.15], C.light);
  water(res, 2.36, 0.04, 2.9, 2.74, 0.17, 0x408898);
  const tube = partGroup(ctx, 'penstock', [-0.14, 0.98, 0.97]);
  flow(
    ctx,
    tube,
    [
      [-1.55, 1.2, 1.04],
      [-0.95, 1.2, 1.04],
      [0.2, 0.5, 1.04],
      [0.98, 0.5, 1.04],
    ],
    0.19,
    C.steel
  );
  const wheel = partGroup(ctx, 'runner', [1.19, 0.55, 1.04]);
  box(wheel, [1.3, 0.21, 1.04], [1.04, 0.15, 0.89], C.stone);
  runnerY(ctx, wheel, 1.26, 0.49, 1.04, 0.46);
  pipe(
    wheel,
    [
      [1.53, 0.43, 1.04],
      [1.84, 0.31, 1.04],
      [2.0, 0.22, 1.04],
    ],
    0.15,
    C.water
  );
  const gen = partGroup(ctx, 'generator', [1.27, 1.77, 1.05]);
  for (const dz of [-0.42, 0.42])
    for (const dx of [-0.42, 0.42]) box(gen, [1.26 + dx, 0.66, 1.04 + dz], [0.085, 1.27, 0.085], C.stone);
  box(gen, [1.26, 1.22, 1.04], [1.2, 0.14, 1.14], C.stone);
  cyl(gen, [1.26, 0.92, 1.04], 0.083, 0.083, 0.77, C.brass);
  cyl(gen, [1.26, 1.55, 1.04], 0.42, 0.42, 0.53, C.green);
  for (const yy of [1.38, 1.51, 1.64, 1.77]) cyl(gen, [1.26, yy, 1.04], 0.45, 0.45, 0.042, C.steel);
  cyl(gen, [1.26, 1.84, 1.04], 0.29, 0.39, 0.12, C.light);
}
function nuclear(ctx) {
  plinth(ctx);
  const rx = partGroup(ctx, 'reactor', [-2.42, 1.69, 0.18]);
  const xx = -2.41,
    zz = -0.05;
  // Rear half of the containment and dome retain a clear sightline to the vessel.
  mesh(rx, new THREE.CylinderGeometry(0.98, 0.98, 1.6, 32, 1, true, Math.PI / 2, Math.PI), C.stone, [
    xx,
    0.8,
    zz,
  ]);
  mesh(rx, new THREE.SphereGeometry(0.98, 32, 12, 0, Math.PI, 0, Math.PI / 2), C.light, [
    xx,
    1.6,
    zz,
  ]).rotation.y = Math.PI;
  cyl(rx, [xx, 0.11, zz], 1.04, 1.04, 0.2, C.stone);
  cyl(rx, [xx, 0.86, zz], 0.47, 0.44, 1.15, C.copper);
  const cap = ball(rx, [xx, 1.45, zz], 0.47, C.steel);
  cap.scale.y = 0.47;
  for (let i = 0; i < 5; i++) cyl(rx, [xx - 0.28 + i * 0.14, 1.67, zz], 0.035, 0.035, 0.43, C.brass);
  const exchanger = partGroup(ctx, 'exchanger', [-1.01, 1.66, 0.27]);
  cyl(exchanger, [-1.02, 1.02, 0.2], 0.37, 0.32, 1.65, C.light);
  const top = ball(exchanger, [-1.02, 1.85, 0.2], 0.36, C.stone);
  top.scale.y = 0.55;
  for (const y of [0.57, 1.26, 1.74]) cyl(exchanger, [-1.02, y, 0.2], 0.37, 0.37, 0.065, C.steel);
  flow(
    ctx,
    rx,
    [
      [xx, 1.12, 0.24],
      [xx, 1.12, 0.77],
      [-1.01, 1.12, 0.77],
      [-1.01, 1.12, 0.49],
    ],
    0.071,
    C.copper
  );
  flow(
    ctx,
    rx,
    [
      [-1.01, 0.57, 0.49],
      [-1.01, 0.57, 0.84],
      [xx, 0.57, 0.84],
      [xx, 0.57, 0.24],
    ],
    0.071,
    C.copper
  );
  const turbo = partGroup(ctx, 'turbine', [0.67, 1.21, 0.11]);
  box(turbo, [0.65, 0.45, 0.16], [1.22, 0.83, 0.76], C.stone);
  finsX(ctx, turbo, 0.67, 1.1, 0.18, 0.43, 1.15);
  flow(
    ctx,
    exchanger,
    [
      [-1.02, 1.98, 0.2],
      [-1.02, 2.17, 0.2],
      [0.18, 2.17, 0.2],
      [0.18, 1.33, 0.2],
    ],
    0.071,
    C.steam
  );
  const gen = partGroup(ctx, 'generator', [2.31, 1.32, 0.18]);
  box(gen, [2.22, 0.39, 0.18], [1.45, 0.74, 0.82], C.stone);
  drumX(gen, 1.52, 1.1, 0.18, 0.12, 0.47, C.brass);
  electricMachine(ctx, gen, 2.24, 1.1, 0.18, 1.15, 0.42);
  const cond = partGroup(ctx, 'condenser', [0.57, 0.62, 1.15]);
  box(cond, [0.6, 0.39, 1.17], [1.08, 0.57, 0.55], C.steel);
  for (let i = 0; i < 6; i++)
    rod(cond, [0.21 + 0.15 * i, 0.4, 1.45], [0.21 + 0.15 * i, 0.4, 1.48], 0.054, C.cool);
  pipe(
    cond,
    [
      [1.03, 0.96, 0.3],
      [1.03, 0.89, 1.2],
      [1.03, 0.64, 1.2],
    ],
    0.105,
    C.steel
  );
  flow(
    ctx,
    cond,
    [
      [0.12, 0.38, 1.17],
      [-1.02, 0.38, 1.17],
      [-1.02, 0.38, 0.45],
    ],
    0.064,
    C.return
  );
}
function wind(ctx) {
  plinth(ctx, C.land);
  const r = partGroup(ctx, 'rotor', [0.67, 2.86, 0.6]),
    n = partGroup(ctx, 'nacelle', [0.55, 2.59, 0.26]),
    t = partGroup(ctx, 'tower', [0.55, 1.29, 0.23]);
  const blade = new THREE.Shape();
  blade.moveTo(-0.055, 0.08);
  blade.bezierCurveTo(-0.17, 0.31, -0.19, 0.53, -0.13, 0.74);
  blade.quadraticCurveTo(-0.072, 1.32, 0.04, 1.67);
  blade.quadraticCurveTo(0.085, 1.35, 0.1, 0.59);
  blade.quadraticCurveTo(0.17, 0.24, 0.055, 0.08);
  blade.closePath();
  for (const [x, z, s] of [
    [0.65, 0.43, 1],
    [-2.1, -0.83, 0.71],
    [2.6, -1.3, 0.58],
  ]) {
    const h = 2.4 * s;
    cyl(t, [x, 0.055, z], 0.26 * s, 0.36 * s, 0.11, C.stone);
    cyl(t, [x, h / 2, z], 0.086 * s, 0.17 * s, h, C.light);
    if (s === 1) {
      // Open the roof of the main nacelle to expose the direct-drive shaft.
      box(n, [x, h - 0.105, z], [0.42, 0.09, 0.84], C.light);
      box(n, [x - 0.185, h + 0.015, z], [0.047, 0.23, 0.82], C.light);
      box(n, [x, h + 0.015, z - 0.39], [0.4, 0.26, 0.05], C.light);
      const shaft = rotating(ctx, n, [x, h, z], 'z');
      const axle = cyl(shaft, [0, 0, 0.075], 0.045, 0.045, 0.7, C.brass);
      axle.rotation.x = Math.PI / 2;
      const rotor = cyl(shaft, [0, 0, -0.1], 0.107, 0.107, 0.27, C.steel);
      rotor.rotation.x = Math.PI / 2;
      box(shaft, [0, 0.105, -0.1], [0.028, 0.022, 0.21], C.copper);
      for (let k = 0; k < 4; k++) {
        const winding = mesh(n, new THREE.TorusGeometry(0.133, 0.018, 7, 28, Math.PI * 1.55), C.copper, [
          x,
          h,
          z - 0.21 + k * 0.065,
        ]);
        winding.rotation.z = 0.63 * Math.PI;
      }
    } else {
      box(n, [x, h, z], [0.37 * s, 0.3 * s, 0.75 * s], C.light);
      box(n, [x, h + 0.17 * s, z - 0.09 * s], [0.29 * s, 0.085 * s, 0.37 * s], C.steel);
    }
    const rotor = rotating(ctx, r, [x, h, z + 0.4 * s], 'z', 1.0);
    const hub = ball(rotor, [0, 0, 0.018 * s], 0.17 * s, C.light);
    hub.scale.z = 1.3;
    for (let i = 0; i < 3; i++) {
      const b = mesh(
        rotor,
        new THREE.ExtrudeGeometry(blade, { depth: 0.062, bevelEnabled: false, curveSegments: 8 }),
        C.light,
        [0, 0, 0]
      );
      b.scale.setScalar(s);
      b.rotation.order = 'ZXY';
      b.rotation.z = (i * tau) / 3;
      b.rotation.y = 0.15;
    }
  }
}
function transformerModel(g, x, z) {
  box(g, [x, 0.14, z], [1.14, 0.2, 0.94], C.stone);
  box(g, [x, 0.58, z], [0.82, 0.72, 0.64], C.green);
  for (let i = 0; i < 7; i++) box(g, [x - 0.37 + i * 0.12, 0.57, z + 0.34], [0.044, 0.57, 0.13], C.steel);
  for (let i = 0; i < 3; i++) {
    const xx = x - 0.25 + i * 0.25;
    cyl(g, [xx, 1.15, z], 0.042, 0.056, 0.43, C.brass);
    for (let k = 0; k < 4; k++) cyl(g, [xx, 1.04 + k * 0.067, z], 0.076, 0.08, 0.035, C.light);
  }
}
function solar(ctx) {
  plinth(ctx, C.land);
  const panel = partGroup(ctx, 'panels', [-1.08, 1.22, 0.37]);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      const x = -2.84 + i * 1.6,
        z = -1.22 + j * 1.13;
      cyl(panel, [x, 0.31, z], 0.056, 0.069, 0.61, C.steel);
      const rack = new THREE.Group();
      rack.position.set(x, 0.68, z);
      rack.rotation.x = 0.33;
      panel.add(rack);
      box(rack, [0, 0, 0], [1.56, 0.077, 0.99], C.light);
      box(rack, [0, 0.049, 0], [1.48, 0.031, 0.91], 0x214a78);
      for (let a = 1; a < 6; a++)
        box(rack, [-0.74 + (a * 1.48) / 6, 0.068, 0], [0.012, 0.008, 0.9], 0x93b7c6);
      for (const zz of [-0.22, 0, 0.22]) box(rack, [0, 0.068, zz], [1.46, 0.008, 0.013], 0x93b7c6);
    }
  const inv = partGroup(ctx, 'inverter', [1.53, 1.11, 0.71]);
  box(inv, [1.55, 0.1, 0.63], [1.05, 0.18, 0.85], C.stone);
  box(inv, [1.55, 0.69, 0.63], [0.78, 1.02, 0.58], C.light);
  box(inv, [1.55, 0.82, 0.93], [0.37, 0.15, 0.025], C.dark);
  for (let i = 0; i < 4; i++) box(inv, [1.55, 0.41 + i * 0.055, 0.93], [0.54, 0.015, 0.03], C.steel);
  flow(
    ctx,
    inv,
    [
      [0.75, 0.53, 1.43],
      [0.75, 0.18, 1.76],
      [1.46, 0.18, 1.76],
      [1.46, 0.49, 1.45],
      [1.46, 0.49, 0.92],
    ],
    0.05,
    C.copper
  );
  flow(
    ctx,
    inv,
    [
      [1.72, 0.49, 0.92],
      [1.72, 0.49, 1.45],
      [1.72, 0.18, 1.96],
      [0.5, 0.18, 1.96],
      [0.5, 0.53, 1.43],
    ],
    0.05,
    C.return
  );
  const trans = partGroup(ctx, 'transformer', [2.94, 1.18, -0.53]);
  transformerModel(trans, 2.83, -0.68);
  pipe(
    trans,
    [
      [1.56, 0.11, 0.38],
      [1.56, 0.11, -0.68],
      [2.8, 0.11, -0.68],
    ],
    0.047,
    C.steel
  );
}

function geothermal(ctx) {
  plinth(ctx, 0x899082);
  const prod = partGroup(ctx, 'well', [-2.48, 0.96, 0.94]),
    injection = partGroup(ctx, 'reinjection', [2.58, 0.89, 1.03]);
  // The section exposes the wells along the front face of three geological strata.
  for (const [y, h, color] of [
    [0.17, 0.3, 0x9e624d],
    [0.46, 0.27, 0xa38569],
    [0.7, 0.18, 0x838d76],
  ])
    box(ctx.body, [0, y, -0.55], [7.64, h, 2.82], color);
  for (const [g, x, color] of [
    [prod, -2.56, C.copper],
    [injection, 2.61, C.return],
  ]) {
    box(g, [x, 0.88, 0.65], [0.72, 0.15, 0.64], C.stone);
    cyl(g, [x, 1.12, 0.62], 0.13, 0.17, 0.47, C.steel);
    for (const y of [1.01, 1.18, 1.33]) cyl(g, [x, y, 0.62], 0.19, 0.19, 0.06, color);
    const tube = [
      [x, 0.09, 0.99],
      [x, 0.81, 0.99],
      [x, 0.81, 0.62],
      [x, 1.32, 0.62],
    ];
    flow(ctx, g, g === prod ? tube : tube.reverse(), 0.085, color);
  }
  const separator = partGroup(ctx, 'separator', [-1.38, 2.04, 0.2]);
  cyl(separator, [-1.38, 1.49, 0.24], 0.37, 0.37, 1.11, C.light);
  const cap = ball(separator, [-1.38, 2.04, 0.24], 0.37, C.stone);
  cap.scale.y = 0.56;
  cyl(separator, [-1.38, 0.99, 0.24], 0.36, 0.19, 0.34, C.steel);
  flow(
    ctx,
    prod,
    [
      [-2.56, 1.32, 0.62],
      [-2.56, 1.54, 0.62],
      [-1.38, 1.54, 0.62],
      [-1.38, 1.54, 0.48],
    ],
    0.07,
    C.copper
  );
  const turbo = partGroup(ctx, 'turbine', [0.16, 1.66, -0.34]);
  box(turbo, [0.1, 0.99, -0.38], [1.24, 0.39, 0.77], C.stone);
  finsX(ctx, turbo, 0.1, 1.53, -0.38, 0.42, 1.07);
  flow(
    ctx,
    separator,
    [
      [-1.38, 2.18, 0.24],
      [-1.38, 2.35, 0.24],
      [-0.32, 2.35, 0.24],
      [-0.32, 1.68, 0.24],
      [-0.32, 1.68, -0.38],
    ],
    0.07,
    C.steam
  );
  const gen = partGroup(ctx, 'generator', [1.6, 1.85, -0.38]);
  box(gen, [1.55, 0.98, -0.38], [1.29, 0.37, 0.78], C.stone);
  drumX(gen, 0.79, 1.53, -0.38, 0.1, 0.5, C.brass);
  electricMachine(ctx, gen, 1.56, 1.53, -0.38, 1.06, 0.39);
  flow(
    ctx,
    injection,
    [
      [-1.38, 1.08, 0.55],
      [-1.38, 1.08, 0.78],
      [2.4, 1.08, 0.78],
      [2.4, 1.32, 0.78],
      [2.61, 1.32, 0.62],
    ],
    0.067,
    C.return
  );
}
function tidal(ctx) {
  plinth(ctx, 0x727e81);
  const pool = partGroup(ctx, 'basin', [-2.02, 1.07, -0.39]);
  water(pool, -2.0, -0.07, 3.68, 4.02, 0.95, 0x338d9e);
  water(pool, 1.92, -0.07, 3.69, 4.02, 0.27, 0x468b9d);
  const wall = partGroup(ctx, 'sluice', [0.09, 1.39, -0.72]);
  // Leave a transverse opening for the turbine channel in the near end of the barrage.
  for (const [z, d] of [
    [-0.74, 2.65],
    [1.8, 0.48],
  ])
    box(wall, [-0.1, 0.62, z], [0.52, 1.24, d], C.stone);
  box(wall, [-0.1, 1.3, -0.06], [0.82, 0.16, 4.08], C.light);
  for (const z of [-1.82, -0.87, 0.08]) {
    for (const dz of [-0.31, 0.31]) box(wall, [-0.11, 1.55, z + dz], [0.21, 0.53, 0.12], C.steel);
    box(wall, [-0.11, 1.83, z], [0.26, 0.12, 0.77], C.brass);
    box(wall, [0.2, 0.7, z], [0.08, 0.72, 0.51], C.steel);
  }
  const wheel = partGroup(ctx, 'runner', [0.28, 0.65, 1.12]);
  const rotor = rotating(ctx, wheel, [0.29, 0.57, 1.09], 'x');
  drumX(rotor, 0, 0, 0, 0.1, 0.36, C.brass);
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5,
      b = box(rotor, [0, 0.2 * Math.cos(a), 0.2 * Math.sin(a)], [0.13, 0.36, 0.12], C.light);
    b.rotation.x = a;
    b.rotation.z = 0.28;
  }
  const gen = partGroup(ctx, 'generator', [1.27, 0.75, 1.09]);
  electricMachine(ctx, gen, 1.2, 0.57, 1.09, 0.87, 0.23);
  drumX(gen, 0.63, 0.57, 1.09, 0.07, 0.59, C.brass);
  box(gen, [1.2, 0.32, 1.09], [1.03, 0.12, 0.43], C.stone);
  // Cut open the near half of the water passage, exposing both runner and flow.
  shellX(wheel, 0.12, 0.57, 1.09, 0.4, 0.86, Math.PI * 0.52, Math.PI * 0.96, C.steel);
  flow(
    ctx,
    wheel,
    [
      [-1.36, 0.98, 1.19],
      [-0.41, 0.96, 1.19],
      [-0.1, 0.8, 1.19],
      [0.3, 0.76, 1.19],
      [0.57, 0.6, 1.26],
      [0.94, 0.29, 1.44],
      [2.1, 0.29, 1.5],
    ],
    0.062,
    C.water,
    false,
    0x177585
  );
}
function gas(ctx) {
  plinth(ctx);
  const compressor = partGroup(ctx, 'compressor', [-2.14, 1.34, 0.04]);
  box(compressor, [-2.18, 0.27, 0.04], [1.71, 0.48, 1.25], C.stone);
  finsX(ctx, compressor, -2.14, 1.01, 0.04, 0.62, 1.49);
  const intake = cyl(compressor, [-3.17, 1.01, 0.04], 0.47, 0.73, 0.6, C.steel, 36);
  intake.rotation.z = -Math.PI / 2;
  for (let i = -2; i <= 2; i++) {
    const d = Math.sqrt(0.68 * 0.68 - (i * 0.21) ** 2);
    rod(compressor, [-3.47, 1.01 - d, 0.04 + i * 0.21], [-3.47, 1.01 + d, 0.04 + i * 0.21], 0.024, C.stone);
  }
  const burner = partGroup(ctx, 'combustor', [-0.76, 1.57, 0.22]);
  drumX(burner, -0.68, 1.01, 0.04, 0.43, 1.38, C.copper);
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8;
    drumX(burner, -0.66, 1.01 + 0.43 * Math.cos(a), 0.04 + 0.43 * Math.sin(a), 0.108, 1.17, C.steel);
  }
  pipe(
    burner,
    [
      [-0.68, 1.44, 0.04],
      [-0.68, 1.77, 0.04],
      [-0.68, 1.77, -0.94],
      [-0.68, 0.22, -0.94],
      [-2.0, 0.22, -0.94],
    ],
    0.079,
    C.brass
  );
  const turb = partGroup(ctx, 'gasTurbine', [0.50, 1.31, 0]);
  box(turb, [.50,.29,.04],[1.02,.53,1.12],C.stone);
  finsX(ctx,turb,.51,1.01,.04,.54,.90);
  const boiler = partGroup(ctx,'hrsg',[1.21,1.74,-1.45]);
  flow(ctx,boiler,[[.88,1.01,-.26],[.88,1.01,-.75],[.88,1.01,-1.43]],.18,C.steel);
  box(boiler,[1.38,.91,-1.82],[1.33,1.70,.09],C.steel);
  for(const x of [.70,2.08]) box(boiler,[x,.91,-1.48],[.085,1.72,.74],C.steel);
  const wallTube=[];
  for(let j=0;j<5;j++){
    const y=.41+j*.28;
    wallTube.push([j%2?1.96:.82,y,-1.47],[j%2?.82:1.96,y,-1.47]);
  }
  pipe(boiler,wallTube,.052,C.copper);
  cyl(boiler,[2.26,1.19,-1.58],.13,.19,2.24,C.steel);
  box(boiler,[2.1,.43,-1.57],[.37,.46,.42],C.steel);
  const steamRotor=partGroup(ctx,'turbine',[1.64,1.32,.04]);
  box(steamRotor,[1.62,.27,.04],[1.03,.49,1.0],C.stone);
  drumX(steamRotor,1.10,1.01,.04,.085,.45,C.brass);
  finsX(ctx,steamRotor,1.64,1.01,.04,.46,.90);
  flow(ctx,boiler,[[1.96,1.53,-1.47],[1.96,1.94,-1.47],[1.39,1.94,-1.47],[1.39,1.94,-.13],[1.39,1.18,-.13]],.074,C.steam);
  const gen=partGroup(ctx,'generator',[2.98,1.37,.04]);
  box(gen,[2.98,.27,.04],[1.45,.49,.94],C.stone);
  drumX(gen,2.22,1.01,.04,.10,.48,C.brass);
  electricMachine(ctx,gen,2.97,1.01,.04,1.17,.43,true);
  const cooling=partGroup(ctx,'condensate',[1.35,.71,1.36]);
  box(cooling,[1.40,.51,1.33],[1.16,.60,.52],C.steel);
  for(let i=0;i<6;i++) for(const y of [.39,.59])
    rod(cooling,[.99+i*.16,y,1.58],[.99+i*.16,y,1.62],.051,C.cool);
  flow(ctx,cooling,[[1.83,.97,.38],[1.83,.97,1.33],[1.83,.79,1.33]],.102,C.steel);
  drumX(cooling,.30,.35,1.33,.18,.49,C.return);
  flow(ctx,cooling,[[.84,.35,1.33],[.55,.35,1.33]],.060,C.return);
  flow(ctx,cooling,[[.05,.35,1.33],[-.12,.35,1.33],[-.12,.35,-1.48],[.82,.35,-1.48],[.82,.41,-1.47]],.06,C.return);
  for(const x of [1.11,1.63]) pipe(cooling,[[x,.48,1.58],[x,.48,1.91],[x,.12,1.91]],.072,C.cool);
}
function csp(ctx) {
  plinth(ctx, 0xaa987b);
  const mirrors = partGroup(ctx, 'mirrors', [-2.14, 0.62, 0.67]),
    receiver = partGroup(ctx, 'receiver', [0.1, 2.94, -0.68]);
  const target = V([0.1, 2.83, -0.68]),
    sun = V([-2.2, 7, 3]).normalize();
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++) {
      const x = -3.35 + i * 0.88,
        z = -1.34 + j * 1.28;
      cyl(mirrors, [x, 0.25, z], 0.047, 0.08, 0.5, C.steel);
      const mirrorCenter = V([x, 0.52, z]);
      // Aim at the receiver's visible cylindrical surface, not its internal axis.
      const outward = V([x - target.x, 0, z - target.z]).normalize();
      const aim = target.clone().addScaledVector(outward, 0.331);
      const normal = aim.clone().sub(mirrorCenter).normalize().add(sun).normalize();
      const panel = box(mirrors, [x, 0.52, z], [0.74, 0.045, 0.74], 0xc1dbe0);
      panel.quaternion.setFromUnitVectors(up, normal);
      for (const a of [-0.18, 0.18]) box(panel, [a, 0.027, 0], [0.012, 0.008, 0.72], C.steel);
      if ((i === 0 && j === 0) || (i === 1 && j === 2) || (i === 3 && j === 1)) {
        const hit = mirrorCenter.clone().addScaledVector(normal, 0.024);
        const incoming = hit.clone().addScaledVector(sun, 1.32);
        const reflected = sun.clone().negate().reflect(normal);
        // Intersect the reflected ray with the receiver's cylindrical jacket.
        const dx = hit.x - target.x,
          dz = hit.z - target.z,
          a = reflected.x ** 2 + reflected.z ** 2;
        const b = dx * reflected.x + dz * reflected.z,
          c = dx * dx + dz * dz - 0.33 ** 2;
        const distance = (-b - Math.sqrt(b * b - a * c)) / a;
        const outgoing = hit.clone().addScaledVector(reflected, distance);
        const ray = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([incoming, hit, outgoing]),
          new THREE.LineBasicMaterial({ color: 0xb96c18, transparent: true, opacity: 0.6 })
        );
        mirrors.add(ray);
        const pulse = ball(mirrors, hit.toArray(), 0.043, 0xe0a33c);
        pulse.userData.moving = true;
        const first = incoming.distanceTo(hit),
          second = hit.distanceTo(outgoing);
        ctx.animations.push((angle) => {
          const t = THREE.MathUtils.euclideanModulo(angle / tau + (i + j) * 0.18, 1) * (first + second);
          if (t <= first) pulse.position.lerpVectors(incoming, hit, t / first);
          else pulse.position.lerpVectors(hit, outgoing, (t - first) / second);
          pulse.scale.setScalar(Math.min(1, t * 9, (first + second - t) * 9));
        });
      }
    }
  cyl(receiver, [0.1, 1.31, -0.68], 0.2, 0.41, 2.62, C.stone);
  cyl(receiver, [0.1, 2.81, -0.68], 0.33, 0.33, 0.57, C.copper);
  for (const y of [2.55, 3.09]) cyl(receiver, [0.1, y, -0.68], 0.37, 0.37, 0.06, C.dark);
  const turbo = partGroup(ctx, 'turbine', [1.28, 1.05, 0.6]),
    gen = partGroup(ctx, 'generator', [2.81, 1.16, 0.6]);
  box(turbo, [1.28, 0.29, 0.6], [1.16, 0.54, 0.79], C.stone);
  finsX(ctx, turbo, 1.28, 0.88, 0.6, 0.4, 1.05);
  const storage=partGroup(ctx,'storage',[1.38,.76,-1.34]);
  const exchanger=partGroup(ctx,'exchanger',[.03,1.25,.60]);
  const air=partGroup(ctx,'aircool',[2.23,.64,1.69]);
  for (const [x,band] of [[1.30,0xb95e40],[2.41,0x459a9f]]) {
    cyl(storage,[x,.08,-1.31],.51,.52,.16,C.stone);
    cyl(storage,[x,.48,-1.31],.45,.45,.7,C.light);
    cyl(storage,[x,.84,-1.31],.37,.46,.08,C.steel);
    cyl(storage,[x,.70,-1.31],.455,.455,.06,band);
  }
  cyl(exchanger,[.02,.69,.60],.23,.23,1.04,C.light);
  for (const y of [.24,1.17])cyl(exchanger,[.02,y,.60],.25,.25,.07,C.steel);
  const hot=0xba6946, cold=0x47949b;
  flow(ctx,receiver,[[.35,2.71,-.69],[.46,2.71,-.69],[.46,.73,-.69],[.46,.73,-1.31],[1.01,.73,-1.31]],.046,hot);
  flow(ctx,storage,[[1.30,.49,-.88],[1.30,.49,-.32],[.02,.49,-.32],[.02,.49,.39]],.046,hot);
  flow(ctx,exchanger,[[.22,.30,.60],[.52,.30,.60],[.52,.30,-.12],[2.41,.30,-.12],[2.41,.30,-.90]],.044,cold);
  flow(ctx,storage,[[2.41,.70,-1.72],[2.41,.70,-1.91],[.10,.70,-1.91],[.10,.70,-1.02],[.10,2.82,-1.02]],.044,cold);
  flow(ctx,exchanger,[[.02,1.18,.60],[.02,1.40,.60],[.74,1.40,.60],[.74,.99,.60],[.86,.99,.60]],.052,C.steam);
  box(air,[2.12,.36,1.67],[1.06,.24,.61],C.steel);
  for (const sign of [-1,1]) {
    const fins=box(air,[2.12,.58,1.67+sign*.16],[1.03,.07,.40],C.light);
    fins.rotation.x=sign*.57;
  }
  flow(ctx,air,[[1.55,.76,.86],[1.55,.76,1.65],[1.70,.76,1.65],[1.70,.45,1.65]],.068,C.exhaust);
  cyl(air,[.45,.18,1.68],.13,.14,.28,C.return,16);
  flow(ctx,air,[[1.65,.29,1.68],[.45,.22,1.68],[.02,.22,1.68],[.02,.22,.81]],.040,C.return);
  box(gen, [2.81, 0.28, 0.6], [1.23, 0.52, 0.79], C.stone);
  drumX(gen, 2.0, 0.88, 0.6, 0.105, 0.52, C.brass);
  electricMachine(ctx, gen, 2.8, 0.88, 0.6, 1.03, 0.36);
}

// Batch meshes with a shared material within each rigid assembly. Moving arrows
// and separately selectable components keep their own transforms and IDs.
function batch(g, partId) {
  const byMaterial = new Map();
  for (const child of [...g.children]) {
    if (!child.isMesh) {
      batch(child, child.userData.part || partId);
      continue;
    }
    if (partId) child.userData.part = partId;
    if (child.children.length) {
      batch(child, partId);
      continue;
    }
    if (child.userData.moving || child.isInstancedMesh || Array.isArray(child.material)) continue;
    const key = child.material.uuid + Object.keys(child.geometry.attributes).sort().join(',') +
      (child.userData.sectionLayer || '');
    if (!byMaterial.has(key)) byMaterial.set(key, []);
    byMaterial.get(key).push(child);
  }
  for (const group of byMaterial.values()) {
    if (group.length < 2) continue;
    const mat = group[0].material;
    const geometries = group.map((child) => {
      child.updateMatrix();
      const geom = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
      return geom.applyMatrix4(child.matrix);
    });
    const combined = new THREE.Mesh(mergeGeometries(geometries), mat);
    if (partId) combined.userData.part = partId;
    if (group[0].userData.sectionLayer) combined.userData.sectionLayer = group[0].userData.sectionLayer;
    group.forEach((child) => {
      g.remove(child);
      child.geometry.dispose();
    });
    geometries.forEach((geometry) => geometry.dispose());
    g.add(combined);
  }
}
const builders = {
  thermal: (ctx) => steamPlant(ctx, false),
  hydro,
  nuclear,
  wind,
  solar,
  geothermal,
  tidal,
  biomass: (ctx) => steamPlant(ctx, true),
  gas,
  csp,
};
export function createPlant(id) {
  if (!Object.hasOwn(builders, id)) throw new RangeError('未知的发电厂类型');
  const group = new THREE.Group(),
    body = new THREE.Group(),
    anchors = {},
    animations = [];
  group.name = id;
  group.add(body);
  body.position.y = floor;
  builders[id]({ body, anchors, animations });
  batch(body);
  const update = (angle) => animations.forEach((fn) => fn(angle));
  update(0);
  return { group, anchors, update };
}

export function createLandscape(build) {
  const root = new THREE.Group();
  const anchors = {}, animations = [], inks = new Map();
  function part(id, point) {
    const g = new THREE.Group();
    g.userData.part = id;
    anchors[id] = V(point);
    root.add(g);
    return g;
  }
  function line(parent, points, color) {
    if (!inks.has(color)) inks.set(color, new THREE.LineBasicMaterial({ color }));
    const item = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points.map(V)), inks.get(color));
    parent.add(item);
    return item;
  }
  function markLayer(object, layer) {
    object.userData.sectionLayer = layer;
    return object;
  }
  const extra = build({
    THREE, root, part, box, cyl, rod, mesh, line, animate: fn => animations.push(fn),
    shell: object => markLayer(object, 'shell'),
    inside: object => markLayer(object, 'inside'),
  }) || {};
  batch(root);
  const internals = [], shells = [], transparentMaterials = new Map();
  function collect(node, inheritedLayer) {
    const layer = node.userData.sectionLayer || inheritedLayer;
    if (node.userData.sectionLayer === 'inside') internals.push(node);
    if (layer === 'shell' && node.material) {
      const solid = node.material;
      if (!transparentMaterials.has(solid)) {
        const glass = solid.clone();
        glass.transparent = true;
        glass.opacity = node.isLine ? 0.23 : 0.12;
        glass.depthWrite = false;
        glass.side = THREE.FrontSide;
        transparentMaterials.set(solid, glass);
      }
      shells.push({node, solid, glass: transparentMaterials.get(solid)});
    }
    for (const child of node.children) collect(child, layer);
  }
  collect(root);
  let outlines;
  function shellOutlines() {
    const stroke = new THREE.LineBasicMaterial({color:0x577889, transparent:true, opacity:0.38, depthWrite:false});
    const lines = [];
    for (const {node} of shells) {
      if (!node.isMesh || node.isInstancedMesh) continue;
      const geometry = node.geometry;
      if (geometry.attributes.position.count > 3600) continue;
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      const dimensions = geometry.boundingBox.getSize(new THREE.Vector3()).multiply(node.scale)
        .toArray().sort((a,b) => b-a);
      if (dimensions[0] < 0.8 || dimensions[1] < 0.35) continue;
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 38), stroke);
      edges.raycast = () => {};
      edges.userData.excludeFromFit = true;
      edges.renderOrder = 1;
      node.add(edges);
      lines.push(edges);
    }
    if (!lines.length) stroke.dispose();
    return lines;
  }
  function setCutaway(open) {
    if (open && !outlines) outlines = shellOutlines();
    for (const line of outlines || []) line.visible = open;
    for (const node of internals) node.visible = open;
    for (const {node, solid, glass} of shells) {
      node.material = open ? glass : solid;
      node.castShadow = !open && node.isMesh && !solid.transparent;
      node.userData.pickThrough = open;
    }
  }
  function releaseCutaway() {
    setCutaway(false);
    for (const mat of transparentMaterials.values()) mat.dispose();
  }
  function update(angle) { for (const run of animations) run(angle); }
  setCutaway(false);
  update(0);
  return { ...extra, group:root, anchors, update, setCutaway, releaseCutaway };
}

export function disposePlant(model) {
  model.releaseCutaway?.();
  const geometries=new Set(), ownMaterials=new Set(), shared=new Set(materials.values());
  model.group.traverse(node=>{
    if(node.geometry)geometries.add(node.geometry);
    for(const mat of [node.material].flat()) if(mat&&!shared.has(mat))ownMaterials.add(mat);
  });
  geometries.forEach(g=>g.dispose());
  ownMaterials.forEach(m=>{m.map?.dispose();m.dispose();});
}
