import * as THREE from 'three';

// Lofts give the palm, wrist and sleeve independent widths and thicknesses.
function loft(sections, material, parent) {
  const n = 32,
    vertices = [],
    indices = [];
  for (const [x, y, z, ry, rz] of sections) {
    for (let j = 0; j < n; j++) {
      const a = (j * 2 * Math.PI) / n;
      vertices.push(x, y + ry * Math.cos(a), z + rz * Math.sin(a));
    }
  }
  for (let i = 1; i < sections.length; i++) {
    for (let j = 0; j < n; j++) {
      const a = (i - 1) * n + j,
        b = (i - 1) * n + ((j + 1) % n);
      indices.push(a, b, a + n, b, b + n, a + n);
    }
  }
  const end = (sections.length - 1) * n;
  for (let i = 1; i < n - 1; i++) indices.push(0, i + 1, i, end, end + i, end + i + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, material);
  parent.add(m);
  return m;
}

function finger(points, radii, mat, parent) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const segments = 28,
    sides = 12;
  const frames = curve.computeFrenetFrames(segments, false);
  const positions = [],
    faces = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments,
      f = t * (radii.length - 1);
    const radius = THREE.MathUtils.lerp(
      radii[Math.floor(f)],
      radii[Math.min(radii.length - 1, Math.floor(f) + 1)],
      f % 1
    );
    const point = curve.getPointAt(t);
    for (let j = 0; j < sides; j++) {
      const phi = (j * 2 * Math.PI) / sides;
      const v = point
        .clone()
        .addScaledVector(frames.normals[i], radius * Math.cos(phi))
        .addScaledVector(frames.binormals[i], radius * 0.93 * Math.sin(phi));
      positions.push(v.x, v.y, v.z);
    }
  }
  for (let i = 0; i < segments; i++)
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j,
        b = i * sides + ((j + 1) % sides);
      faces.push(a, b, a + sides, b, b + sides, a + sides);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  parent.add(new THREE.Mesh(g, mat));
}

function makeHand(parent, material) {
  const hand = new THREE.Group();
  hand.name = 'operating hand';
  hand.userData.crankGrip = true;
  parent.add(hand);
  const skin = material(0xc48d6e, 0.01, 0.78);
  const nail = material(0xd5a58e, 0, 0.57);
  const cloth = material(0x365e7a, 0, 0.92);
  const cuff = material(0x284a60, 0, 0.98);
  loft(
    [
      [0.07, 0.04, -0.005, 0.15, 0.23],
      [0.13, 0.035, -0.01, 0.183, 0.28],
      [0.22, 0.016, -0.015, 0.199, 0.29],
      [0.34, -0.012, -0.012, 0.175, 0.26],
      [0.46, -0.048, 0.015, 0.14, 0.191],
      [0.56, -0.057, 0.048, 0.129, 0.162],
      [0.71, -0.062, 0.083, 0.143, 0.17],
      [0.84, -0.068, 0.1, 0.161, 0.189],
    ],
    skin,
    hand
  );
  // Four fingers curl around the free-running grip. The thumb crosses them obliquely.
  for (const [z, r, length] of [
    [-0.216, 0.07, 0.82],
    [-0.077, 0.081, 0.99],
    [0.08, 0.084, 1.04],
    [0.23, 0.077, 0.97],
  ]) {
    const points = [
      [0.23, 0.069, z * 0.89],
      [0.103, 0.19, z - 0.012],
      [-0.04, 0.207, z - 0.016],
      [-0.157, 0.133, z - 0.01],
      [-0.202, 0.002, z],
      [-0.165, -0.135 * length, z + 0.006],
      [-0.082, -0.166 * length, z + 0.006],
      [-0.054, -0.164 * length, z + 0.009],
    ];
    finger(points, [r * 0.37, r, r * 0.9, r * 0.88, r * 0.81, r * 0.62, r * 0.04], skin, hand);
  }
  finger(
    [
      [0.46, -0.073, 0.1],
      [0.32, -0.037, 0.19],
      [0.2, 0.029, 0.282],
      [0.072, 0.097, 0.315],
      [-0.047, 0.136, 0.3],
      [-0.143, 0.121, 0.245],
      [-0.176, 0.094, 0.218],
    ],
    [0.115, 0.112, 0.106, 0.094, 0.087, 0.069, 0.005],
    skin,
    hand
  );
  const thumbnail = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), nail);
  thumbnail.position.set(-0.097, 0.168, 0.293);
  thumbnail.scale.set(0.061, 0.016, 0.04);
  thumbnail.rotation.z = 0.24;
  hand.add(thumbnail);
  loft(
    [
      [0.66, -0.065, 0.071, 0.153, 0.182],
      [0.685, -0.066, 0.074, 0.165, 0.195],
      [0.79, -0.069, 0.092, 0.171, 0.203],
      [0.85, -0.066, 0.105, 0.171, 0.21],
    ],
    cuff,
    hand
  );
  for (const x of [0.695, 0.72, 0.745, 0.77]) {
    const f = x - 0.695;
    loft(
      [
        [x, -0.066, 0.078 + f * 0.15, 0.165 + f * 0.05, 0.195 + f * 0.06],
        [x + 0.006, -0.066, 0.078 + f * 0.15, 0.168 + f * 0.05, 0.198 + f * 0.06],
        [x + 0.011, -0.066, 0.078 + f * 0.15, 0.165 + f * 0.05, 0.195 + f * 0.06],
      ],
      cloth,
      hand
    );
  }
  loft(
    [
      [0.8, -0.07, 0.106, 0.183, 0.219],
      [0.844, -0.061, 0.114, 0.206, 0.231],
      [0.904, -0.051, 0.142, 0.215, 0.243],
      [0.97, -0.04, 0.168, 0.197, 0.222],
      [1.03, -0.032, 0.182, 0.205, 0.238],
      [1.25, 0.02, 0.253, 0.235, 0.264],
      [1.41, 0.052, 0.294, 0.254, 0.282],
    ],
    cloth,
    hand
  );
  return hand;
}

// Both pulleys have the same pitch radius, so the open belt transmits the crank angle 1:1.
export function makeHandDrive(group, rotor, helpers) {
  const { assembly, material, ring, cylinder, mesh, rod, box, bolt, steel, brass, rubber, slate, edge } =
    helpers;
  const x = 3.86,
    y = 0.42,
    z = -2.35,
    r = 0.53,
    gripRadius = 0.76;
  const crank = {
    center: new THREE.Vector3(x, y, 2.05),
    axis: new THREE.Vector3(0, 0, 1),
    handle: new THREE.Vector3(),
  };
  const transmission = assembly('belt');
  const sideRotor = assembly('belt', transmission);
  sideRotor.position.set(x, y, 0);
  const rotorPulley = assembly('belt', rotor);
  function pulley(parent) {
    cylinder(parent, 0, 0, z, 0.14, 0.21, brass, 'z');
    for (const dz of [-0.086, 0.086]) ring(parent, 0, 0, z + dz, r, 0.03, steel);
    ring(parent, 0, 0, z, r - 0.025, 0.058, slate);
    for (let j = 0; j < 5; j++) {
      const a = (j * 2 * Math.PI) / 5;
      rod(parent, [0, 0, z], [Math.cos(a) * r, Math.sin(a) * r, z], 0.038, edge, 10);
    }
  }
  pulley(rotorPulley);
  pulley(sideRotor);
  cylinder(sideRotor, 0, 0, -0.47, 0.084, 4.18, steel, 'z');
  const beltRadius = r + 0.038,
    beltPath = new THREE.CurvePath();
  const v = (dx, dy) => new THREE.Vector3(dx, y + dy, z);
  // Positive (+z) rotation moves the top of each pulley toward the left.
  beltPath.add(new THREE.LineCurve3(v(x, beltRadius), v(0, beltRadius)));
  const arcAt = (cx, first) => {
    const arc = new THREE.Curve();
    arc.getPoint = (t, target = new THREE.Vector3()) =>
      target.set(
        cx + beltRadius * Math.cos(first + t * Math.PI),
        y + beltRadius * Math.sin(first + t * Math.PI),
        z
      );
    return arc;
  };
  beltPath.add(arcAt(0, Math.PI / 2));
  beltPath.add(new THREE.LineCurve3(v(0, -beltRadius), v(x, -beltRadius)));
  beltPath.add(arcAt(x, -Math.PI / 2));
  mesh(transmission, new THREE.TubeGeometry(beltPath, 100, 0.035, 9, true), rubber, 0, 0, 0);
  const stripeMaterial = material(0xdfbd71, 0.12);
  const markers = [];
  for (let j = 0; j < 7; j++) {
    const mark = mesh(transmission, new THREE.SphereGeometry(0.047, 10, 6), stripeMaterial, 0, 0, 0);
    mark.scale.z = 1.11;
    markers.push(mark);
  }
  const pitchLength = beltPath.getLength();
  const drive = assembly('drive');
  for (const mountZ of [-1.78, 1.27]) {
    box(drive, x, -1.095, mountZ, 0.71, 0.2, 0.55, slate, 0.045);
    box(drive, x, -0.4, mountZ, 0.26, 1.28, 0.29, edge, 0.04);
    cylinder(drive, x, y, mountZ, 0.227, 0.38, slate, 'z');
    ring(drive, x, y, mountZ + 0.196, 0.146, 0.029, brass);
    for (const side of [-1, 1]) bolt(drive, x + side * 0.26, -0.973, mountZ, 0.056);
  }
  const crankRotor = assembly('drive', drive);
  const dialZ = 1.46;
  const face = material(0xdde2dc, 0.3, 0.4);
  face.side = THREE.DoubleSide;
  mesh(drive, new THREE.RingGeometry(0.7, 0.91, 64), face, x, y, dialZ);
  ring(drive, x, y, dialZ, 0.903, 0.015, slate);
  for (const a of [0, Math.PI * 0.67, Math.PI * 1.33]) {
    rod(
      drive,
      [x + 0.13 * Math.cos(a), y + 0.13 * Math.sin(a), dialZ - 0.085],
      [x + 0.79 * Math.cos(a), y + 0.79 * Math.sin(a), dialZ - 0.02],
      0.03,
      edge
    );
  }
  const ticks = [];
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI) / 18;
    const inner = i % 9 === 0 ? 0.739 : 0.832;
    ticks.push(
      x + inner * Math.cos(a),
      y + inner * Math.sin(a),
      dialZ + 0.008,
      x + 0.883 * Math.cos(a),
      y + 0.883 * Math.sin(a),
      dialZ + 0.008
    );
  }
  const tickGeom = new THREE.BufferGeometry();
  tickGeom.setAttribute('position', new THREE.Float32BufferAttribute(ticks, 3));
  drive.add(new THREE.LineSegments(tickGeom, new THREE.LineBasicMaterial({ color: 0x253d4d })));
  crankRotor.userData.crankGrip = true;
  crankRotor.position.set(x, y, 0);
  cylinder(crankRotor, 0, 0, 1.56, 0.168, 0.18, brass, 'z');
  box(
    crankRotor,
    gripRadius / 2,
    0,
    1.6,
    gripRadius + 0.06,
    0.152,
    0.123,
    material(0x226a8b, 0.32, 0.34),
    0.052
  );
  cylinder(crankRotor, 0, 0, 1.683, 0.099, 0.07, steel, 'z', 6);
  cylinder(crankRotor, gripRadius, 0, 1.61, 0.104, 0.16, brass, 'z');
  const pointer = mesh(
    crankRotor,
    new THREE.ConeGeometry(0.049, 0.133, 12),
    material(0xbe5824, 0.16),
    0.84,
    0,
    1.55
  );
  pointer.rotation.z = -Math.PI / 2;
  cylinder(crankRotor, gripRadius, 0, 2.02, 0.07, 0.91, steel, 'z');
  cylinder(crankRotor, gripRadius, 0, 2.05, 0.14, 0.73, rubber, 'z');
  for (const dz of [-0.335, -0.29, 0.29, 0.335])
    ring(crankRotor, gripRadius, 0, 2.05 + dz, 0.141, 0.014, slate);
  cylinder(crankRotor, gripRadius, 0, 2.435, 0.1, 0.056, steel, 'z');
  const hand = makeHand(drive, material);
  // The moving hand translates around the shaft while keeping its orientation.
  crank.motionBounds = new THREE.Box3().setFromObject(hand, true);
  crank.motionBounds.expandByPoint(new THREE.Vector3(-0.15, -0.15, -0.52));
  crank.motionBounds.expandByPoint(new THREE.Vector3(0.15, 0.15, 0.42));
  crank.motionBounds.expandByVector(new THREE.Vector3(gripRadius, gripRadius, 0)).translate(crank.center);
  let lastAngle = 0,
    travel = 0;
  return {
    crank,
    update(angle, manual) {
      sideRotor.rotation.z = crankRotor.rotation.z = angle;
      const delta = Math.atan2(Math.sin(angle - lastAngle), Math.cos(angle - lastAngle));
      travel = THREE.MathUtils.euclideanModulo(travel + delta * beltRadius, pitchLength);
      lastAngle = angle;
      crank.handle.set(x + gripRadius * Math.cos(angle), y + gripRadius * Math.sin(angle), crank.center.z);
      hand.visible = manual;
      hand.position.copy(crank.handle);
      for (let j = 0; j < markers.length; j++) {
        const t = THREE.MathUtils.euclideanModulo(travel / pitchLength + j / markers.length, 1);
        beltPath.getPointAt(t, markers[j].position);
      }
    },
  };
}
