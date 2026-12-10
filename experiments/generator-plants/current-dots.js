import * as THREE from 'three';

export const DOT_SPACING = 0.46;

// Sample the very same centerlines used for the copper and insulated wire meshes.
export function conductorTrack(points) {
  const ends = [0];
  for (let i = 1; i < points.length; i++) {
    ends.push(ends[i - 1] + points[i - 1].distanceTo(points[i]));
  }
  const length = ends.at(-1);
  return {
    length,
    maxLength: length,
    sample(distance, out) {
      let low = 0, high = ends.length - 1;
      while (low + 1 < high) {
        const mid = (low + high) >>> 1;
        if (ends[mid] <= distance) low = mid;
        else high = mid;
      }
      const interval = ends[high] - ends[low];
      return out.lerpVectors(points[low], points[high], interval ? (distance - ends[low]) / interval : 0);
    },
  };
}

// One representative conducting arc between the rotating lead and the fixed
// carbon contact. The ring stays a single conductor as those contacts slide.
export function slipRingTrack(axisY, z, outbound) {
  const radius = .336;
  let start = 0, sweep = 0;
  return {
    maxLength: Math.PI * radius,
    get length() { return Math.abs(sweep) * radius; },
    get startAt() { return outbound ? -this.length : 0; },
    setAngle(angle) {
      start = outbound ? angle + Math.PI / 2 : 0;
      const end = outbound ? Math.PI : angle - Math.PI / 2;
      sweep = Math.atan2(Math.sin(end - start), Math.cos(end - start));
    },
    sample(distance, out) {
      const a = start + Math.sign(sweep) * distance / radius;
      return out.set(radius * Math.cos(a), axisY + radius * Math.sin(a), z);
    },
  };
}

export function createCurrentDots(sections) {
  const material = new THREE.ShaderMaterial({
    uniforms: { screenHeight: { value: 1 }, pixelRatio: { value: 1 } },
    vertexShader: `
      attribute float bead;
      uniform float screenHeight;
      uniform float pixelRatio;
      varying float sizeClass;
      void main() {
        sizeClass = bead;
        vec4 center = modelViewMatrix * vec4(position, 1.);
        // Bring the sign overlay just above the wire jacket while still letting
        // nearby magnets, the shaft, supports and lamp socket occlude it.
        center.z += .155;
        gl_Position = projectionMatrix * center;
        float worldSize = .132 * bead * projectionMatrix[1][1] * screenHeight * .5;
        gl_PointSize = max(worldSize, (2.3 + bead * 2.2) * pixelRatio);
      }`,
    fragmentShader: `
      varying float sizeClass;
      void main() {
        float r = length(gl_PointCoord * 2. - 1.);
        float aa = max(fwidth(r), .035);
        float alpha = 1. - smoothstep(1. - aa, 1., r);
        if (alpha < .02) discard;
        vec3 fill = mix(vec3(.05, .78, .88), vec3(.72, 1., .98), sizeClass);
        vec3 color = mix(fill, vec3(.025, .24, .32), smoothstep(.65 - aa, .70 + aa, r));
        gl_FragColor = vec4(color, alpha);
      }`,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const groups = sections.map(({ parent, track, start = 0 }) => {
    const limit = 3 * (Math.ceil(track.maxLength / DOT_SPACING) + 1);
    const geometry = new THREE.BufferGeometry();
    const positions = new THREE.Float32BufferAttribute(new Float32Array(limit * 3), 3);
    const sizes = new THREE.Float32BufferAttribute(new Float32Array(limit), 1);
    geometry.setAttribute('position', positions.setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('bead', sizes.setUsage(THREE.DynamicDrawUsage));
    const dots = new THREE.Points(geometry, material);
    dots.name = '约定电流点列';
    dots.frustumCulled = false;
    dots.raycast = () => {};
    dots.renderOrder = 4;
    dots.onBeforeRender = renderer => {
      material.uniforms.screenHeight.value = renderer.domElement.height;
      material.uniforms.pixelRatio.value = renderer.getPixelRatio();
    };
    parent.add(dots);
    return { track, geometry, positions, sizes, dots, start };
  });
  const at = new THREE.Vector3();
  const trail = [[0, 1], [.12, .64], [.23, .43]];
  return {
    update(angle, current, travel) {
      for (const { track, geometry, positions, sizes, dots, start } of groups) {
        dots.visible = Math.abs(current) > 1e-10;
        if (!dots.visible) continue;
        track.setAngle?.(angle);
        const origin = start + (track.startAt ?? 0);
        let count = 0;
        for (const [lag, size] of trail) {
          const first = THREE.MathUtils.euclideanModulo(travel - origin - Math.sign(current) * lag, DOT_SPACING);
          for (let d = first; d < track.length; d += DOT_SPACING) {
            track.sample(d, at);
            positions.setXYZ(count, at.x, at.y, at.z);
            sizes.setX(count++, size);
          }
        }
        geometry.setDrawRange(0, count);
        positions.needsUpdate = sizes.needsUpdate = true;
      }
    },
  };
}
