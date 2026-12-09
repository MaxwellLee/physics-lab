import {
  RAD,
  TANGENT_LIMIT,
  TIME_END,
  angleDegrees,
  curveSegments,
  exact,
  nice,
  radians,
  tangentAxisOffset,
  tangentBranches,
  trigValue,
  unitPoint,
  wheelAngle,
  wheelHeight,
  wrap,
} from './model.js';

const ink = {
  grid: 'var(--plot-grid)',
  axis: 'var(--plot-axis)',
  quiet: 'var(--plot-guide)',
  mint: 'var(--plot-curve)',
  gold: 'var(--plot-warm)',
  surface: 'var(--plot-surface)',
};
const num = (value) => Number(value.toFixed(2));
const line = (x1, y1, x2, y2, stroke, width = 1, extra = '') =>
  `<line x1="${num(x1)}" y1="${num(y1)}" x2="${num(x2)}" y2="${num(y2)}" stroke="${stroke}" stroke-width="${width}" ${extra}/>`;
const circle = (x, y, r, fill, stroke = 'none', width = 1) =>
  `<circle cx="${num(x)}" cy="${num(y)}" r="${num(r)}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const label = (x, y, value, cls = 'tick', anchor = 'middle') =>
  `<text x="${num(x)}" y="${num(y)}" class="${cls}" text-anchor="${anchor}">${value}</text>`;
const dash = 'stroke-dasharray="4 5"';
const formatAngle = (a, s) => (s.unit === 'rad' ? radians(a) : angleDegrees(a));

export function domain(s) {
  return s.lesson === 2 ? [0, TIME_END] : [s.window, s.window + 360];
}
export function currentAngle(s) {
  return s.lesson === 2 ? wheelAngle(s.position, s.wheel) : s.position;
}
export function valueAt(s, p) {
  return s.lesson === 2 ? wheelHeight(p, s.wheel) : trigValue(s.kind, p);
}

function layout(s, compact) {
  const physical = s.lesson === 2,
    tan = !physical && s.kind === 'tan';
  const w = compact ? 440 : 900,
    h = compact ? 481 : 326;
  const cx = compact ? 205 : 157,
    cy = compact ? 126 : 163,
    maxR = compact ? 77 : 100;
  const gx = compact ? (tan ? 57 : 48) : tan ? 363 : 349,
    right = compact ? 414 : 863,
    gy = compact ? 362 : cy;
  const amp = compact ? (tan ? 72 : 59) : maxR,
    r = physical ? (maxR * s.wheel.radius) / 3 : maxR;
  const [start, end] = domain(s);
  const px = (t) => gx + ((t - start) * (right - gx)) / (end - start);
  const tanAxis = s.tanAxis === 'linear' ? 'linear' : 'compressed';
  const py = tan
    ? (v) => gy - amp * tangentAxisOffset(v, tanAxis)
    : (v) => gy - ((v - (physical ? 3 : 0)) * amp) / (physical ? 3 : 1);
  return {
    w,
    h,
    cx,
    cy,
    maxR,
    r,
    gx,
    right,
    gy,
    amp,
    physical,
    tan,
    tanAxis,
    compact,
    start,
    end,
    px,
    py,
    graphTop: gy - amp - (tan ? 0 : 14),
    graphBottom: gy + amp + (tan ? 0 : 14),
    separator: compact ? 237 : 307,
  };
}

function paper(s, g) {
  const {
    w,
    h,
    cx,
    cy,
    r,
    maxR,
    gx,
    right,
    gy,
    amp,
    physical,
    tan,
    compact,
    px,
    py,
    start,
    end,
    graphTop,
    graphBottom,
  } = g;
  const unitTitle = physical ? '匀速转轮' : '单位圆';
  const chartTitle = physical ? '离地高度记录纸' : '函数记录纸';
  const plotHeader = compact ? 264 : 27;
  let svg = `<defs><clipPath id="plot-clip"><rect x="${gx - 1}" y="${graphTop}" width="${right - gx + 2}" height="${graphBottom - graphTop}"/></clipPath>
    <clipPath id="dial-clip"><rect x="${cx - maxR - 9}" y="${cy - maxR - 10}" width="${2 * maxR + 27}" height="${2 * maxR + 20}"/></clipPath></defs>`;
  svg +=
    label(19, 27, unitTitle, 'plot-title', 'start') +
    label(gx, plotHeader, chartTitle, 'plot-title', 'start');
  svg += label(compact ? w - 16 : g.separator - 15, 27, '拖动小灯', 'tag', 'end');
  svg += label(
    gx,
    plotHeader + 17,
    physical
      ? '纵轴 · 高度 / m'
      : s.kind === 'sin'
        ? '纵轴 · 高低'
        : s.kind === 'cos'
          ? '纵轴 · 左右读数'
          : g.tanAxis === 'linear'
            ? '斜率 · 固定 ±10000，每格 5000'
            : '斜率 · 固定 ±10000，大数段压缩',
    'tag',
    'start'
  );
  svg += label(
    right,
    plotHeader,
    physical ? '横轴 · 时间 / s' : s.unit === 'rad' ? '横轴 · 转角 / rad' : '横轴 · 转角 / °',
    'tag',
    'end'
  );
  svg += compact
    ? line(16, g.separator, w - 16, g.separator, ink.grid)
    : line(g.separator, 18, g.separator, h - 17, ink.grid);
  svg += circle(cx, cy, r, 'url(#disc-glow)', ink.quiet, 1.5);
  if (!physical) {
    for (let a = 0; a < 360; a += 5) {
      const len = a % 30 === 0 ? 7 : a % 15 === 0 ? 5 : 2.5,
        u = unitPoint(a);
      svg += line(
        cx + (r + 2) * u.x,
        cy - (r + 2) * u.y,
        cx + (r + 2 + len) * u.x,
        cy - (r + 2 + len) * u.y,
        a % 30 === 0 ? ink.axis : ink.quiet
      );
    }
    svg +=
      line(cx - maxR - 17, cy, cx + maxR + 17, cy, ink.axis) +
      line(cx, cy - maxR - 16, cx, cy + maxR + 16, ink.axis);
    svg +=
      label(cx + r + 17, cy + 16, '1') + label(cx - r - 14, cy + 16, '−1') + label(cx - 13, cy - r + 3, '1');
    svg += label(cx - 15, cy + r + 5, '−1');
    if (tan) svg += line(cx + r, cy - maxR - 10, cx + r, cy + maxR + 10, ink.gold, 1.5, dash);
  } else {
    svg += line(cx - maxR - 16, cy, cx + maxR + 18, cy, ink.axis, 1, dash);
    svg += line(cx - maxR - 12, cy + maxR, cx + maxR + 12, cy + maxR, ink.axis, 2);
    svg += label(cx - maxR - 9, cy + maxR + 19, '地面 0 m', 'tag', 'start');
    svg += line(cx, cy, cx - 15, cy + maxR, ink.axis, 3) + line(cx, cy, cx + 15, cy + maxR, ink.axis, 3);
  }
  for (let i = 0; i <= 16; i++) {
    const x = px(start + ((end - start) * i) / 16);
    svg += line(
      x,
      graphTop,
      x,
      graphBottom,
      i % 4 === 0 ? 'var(--plot-grid)' : 'var(--plot-grid-minor)',
      1,
      i % 4 === 0 ? '' : 'stroke-dasharray="2 5"'
    );
  }
  const ys = physical
    ? [0, 1, 2, 3, 4, 5, 6]
    : tan
      ? g.tanAxis === 'linear'
        ? [-10000, -5000, 0, 5000, 10000]
        : [-10000, -1000, -100, -10, -1, 0, 1, 10, 100, 1000, 10000]
      : [-1, -0.5, 0, 0.5, 1];
  for (const y of ys) {
    svg += line(
      gx,
      py(y),
      right,
      py(y),
      y === (physical ? 3 : 0) ? ink.axis : ink.grid,
      y === (physical ? 3 : 0) ? 1.4 : 1
    );
    if (physical ? y % 3 === 0 : tan || Number.isInteger(y))
      svg += label(gx - 8, py(y) + 4, nice(y), 'tick', 'end');
  }
  svg += line(gx, graphTop, gx, graphBottom, ink.axis);
  for (let i = 0; i <= 4; i++) {
    const t = start + ((end - start) * i) / 4;
    svg += label(
      px(t),
      graphBottom + 19,
      physical ? nice(t) : formatAngle(t, s),
      'tick',
      i === 4 ? 'end' : i === 0 ? 'start' : 'middle'
    );
  }
  if (tan) {
    // The tangent is independent of the pen position. Reuse one path and reveal it with a moving window.
    const branches = tangentBranches(start, end);
    svg +=
      '<defs><path id="tan-branches" d="' +
      svgPaths(branches, g).join(' ') +
      '"/>' +
      '<clipPath id="tan-trace-clip"><rect id="tan-progress" x="' +
      gx +
      '" y="' +
      graphTop +
      '" width="0" height="' +
      (graphBottom - graphTop) +
      '"/></clipPath></defs>';
    for (const offset of [90, 270])
      svg += line(px(start + offset), graphTop, px(start + offset), graphBottom, 'var(--plot-warm)', 1, dash);
  }
  const dl = compact ? 0 : 5,
    dr = compact ? w : g.separator;
  svg += `<rect class="hot-area" data-grip="dial" x="${dl}" y="34" width="${dr - dl}" height="${compact ? 193 : h - 46}" fill="transparent"/>
        <rect class="hot-area" data-grip="graph" x="${gx - 6}" y="${graphTop - 5}" width="${right - gx + 12}" height="${graphBottom - graphTop + 29}" fill="transparent"/>`;
  return svg;
}

function pathData(s, g, end) {
  const count = Math.max(2, Math.ceil((270 * Math.abs(end - g.start)) / (g.end - g.start)));
  const segments = curveSegments(g.start, end, count, (t) => valueAt(s, t));
  return svgPaths(segments, g);
}

function svgPaths(segments, g) {
  return segments.map((part) =>
    part.map(([x, y], i) => (i ? 'L' : 'M') + num(g.px(x)) + ' ' + num(g.py(y))).join(' ')
  );
}

// A chevron identifies the direction of a finite value beyond a ruler; it is not a sample point.
function outsideRuler(x, edge, value, towardLeft) {
  const inward = value > 0 ? 1 : -1;
  const reading = exact(value);
  const arrow =
    line(x - 4, edge + inward * 7, x, edge, ink.gold, 2) +
    line(x, edge, x + 4, edge + inward * 7, ink.gold, 2);
  return (
    arrow +
    label(
      x + (towardLeft ? -8 : 8),
      edge + (value > 0 ? 14 : -5),
      (value > 0 ? '↑ ' : '↓ ') + reading,
      'hint-label',
      towardLeft ? 'end' : 'start'
    )
  );
}

function wave(s, g) {
  let svg = '';
  const { start, end, px, py, physical, graphTop, graphBottom } = g;
  if (s.trace === 'line' && g.tan) {
    svg +=
      '<use href="#tan-branches" fill="none" stroke="var(--plot-guide)" opacity=".45" stroke-width="1.4"/>' +
      '<use href="#tan-branches" fill="none" stroke="' +
      ink.mint +
      '" stroke-width="3" stroke-linejoin="round" clip-path="url(#tan-trace-clip)"/>';
  } else if (s.trace === 'line') {
    if (physical)
      svg += `<path d="${pathData(s, g, end).join(' ')}" fill="none" stroke="var(--plot-guide)" stroke-width="2"/>`;
    const paths = pathData(s, g, s.position);
    if (!g.tan && paths.length === 1)
      svg += `<path d="${paths[0]} L${num(px(s.position))} ${g.gy} L${num(px(start))} ${g.gy} Z" fill="url(#fill-wave)"/>`;
    svg += `<path d="${paths.join(' ')}" fill="none" stroke="${ink.mint}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  const points = new Set(s.records);
  if (s.trace === 'dots') {
    const step = physical ? s.wheel.period / 12 : 30;
    for (let t = start; t <= s.position + 1e-8; t += step) points.add(t);
  }
  for (const p of [...points, ...s.picks]) {
    if (p < start || p > end) continue;
    const y = valueAt(s, p);
    if (y !== null && py(y) >= graphTop && py(y) <= graphBottom)
      svg += circle(px(p), py(y), 4.7, ink.surface, ink.mint, 2);
  }
  return `<g clip-path="url(#plot-clip)">${svg}</g>`;
}

function live(s, g, step) {
  const { cx, cy, r, maxR, gx, right, px, py, physical, tan, graphTop, graphBottom, compact } = g;
  const angle = currentAngle(s),
    u = unitPoint(angle),
    x = cx + r * u.x,
    y = cy - r * u.y;
  const val = valueAt(s, s.position),
    graphX = px(s.position),
    graphY = val === null ? null : py(val);
  let svg = '';
  if (physical) {
    for (let i = 0; i < 8; i++) {
      const spoke = unitPoint(angle + i * 45);
      svg += line(cx, cy, cx + r * spoke.x, cy - r * spoke.y, 'var(--plot-axis)', 1.4);
    }
  } else {
    const sweep = wrap(Math.abs(angle)),
      arcR = r * 0.26;
    if (sweep > 0.05 && sweep < 359.95)
      svg += `<path d="M${cx} ${cy} h${arcR} A${arcR} ${arcR} 0 ${sweep > 180 ? 1 : 0} ${angle < 0 ? 1 : 0} ${num(cx + arcR * u.x)} ${num(cy - arcR * u.y)} Z" fill="var(--plot-area)"/>`;
    if (step.activity === 'radian') {
      svg += `<path d="M${cx + r} ${cy} A${r} ${r} 0 0 0 ${num(cx + r * Math.cos(1))} ${num(cy - r * Math.sin(1))}" fill="none" stroke="${ink.gold}" stroke-width="3.5"/>`;
    }
    if (tan) {
      const dx = u.x * maxR * 30,
        dy = u.y * maxR * 30;
      svg += line(
        cx - dx,
        cy + dy,
        cx + dx,
        cy - dy,
        'var(--plot-guide)',
        1.5,
        'clip-path="url(#dial-clip)"'
      );
      if (u.tan !== null && Math.abs(u.tan) * r <= maxR + 10) {
        svg +=
          line(cx + r, cy, cx + r, cy - r * u.tan, ink.gold, 3) + circle(cx + r, cy - r * u.tan, 4, ink.gold);
      } else if (u.tan !== null) {
        const edge = cy - Math.sign(u.tan) * (maxR + 10);
        svg += line(cx + r, cy, cx + r, edge, ink.gold, 2) + outsideRuler(cx + r, edge, u.tan, true);
      } else {
        svg += label(cx + r - 6, cy - maxR + 6, '平行 · 无交点', 'hint-label', 'end');
      }
    } else {
      svg += `<path d="M${cx} ${cy} H${num(x)} V${num(y)} Z" fill="var(--plot-area)"/>`;
      svg += line(cx, cy, x, cy, s.kind === 'cos' ? ink.mint : ink.quiet, s.kind === 'cos' ? 3 : 1.4);
      svg += line(
        x,
        cy,
        x,
        y,
        s.kind === 'sin' ? ink.mint : ink.quiet,
        s.kind === 'sin' ? 2.5 : 1.4,
        s.kind === 'sin' ? '' : dash
      );
    }
  }
  if (step.activity === 'hunt') {
    const lev = step.target;
    if (s.kind === 'cos') {
      svg += line(cx + r * lev, cy - r - 8, cx + r * lev, cy + r + 8, ink.gold, 1.4, dash);
    } else if (s.kind === 'tan') {
      const dx = (r + 8) / Math.hypot(1, lev),
        dy = dx * lev;
      svg += line(cx - dx, cy + dy, cx + dx, cy - dy, ink.gold, 1.8, dash);
    } else {
      svg += line(cx - r - 8, cy - r * lev, cx + r + 8, cy - r * lev, ink.gold, 1.4, dash);
    }
    svg += line(gx, py(lev), right, py(lev), ink.gold, 1.4, dash);
    svg += label(right - 5, py(lev) - 6, '目标 ' + exact(lev), 'hint-label', 'end');
    for (const a of s.picks) {
      const p = unitPoint(a);
      svg += circle(cx + r * p.x, cy - r * p.y, 5, ink.surface, ink.mint, 2);
    }
  }
  if (s.ref) {
    const p = unitPoint(s.ref.angle);
    if (s.ref.axis === 'diagonal')
      svg += line(cx - r * 0.8, cy + r * 0.8, cx + r * 0.8, cy - r * 0.8, ink.gold, 1, dash);
    else if (s.ref.axis === 'vertical') svg += line(cx, cy - r - 6, cx, cy + r + 6, ink.gold, 1, dash);
    else svg += line(cx - r - 6, cy, cx + r + 6, cy, ink.gold, 1, dash);
    svg +=
      line(cx, cy, cx + r * p.x, cy - r * p.y, ink.quiet, 1.2, dash) +
      circle(cx + r * p.x, cy - r * p.y, 6, ink.surface, ink.gold, 2);
  }
  if (
    graphY !== null &&
    (!tan || Math.abs(val) <= TANGENT_LIMIT) &&
    graphY >= graphTop &&
    graphY <= graphBottom
  ) {
    if (!compact && (physical || s.kind === 'sin')) {
      svg += line(x, y, graphX, graphY, 'var(--plot-guide)', 1, dash);
    } else {
      svg += line(gx, graphY, graphX, graphY, 'var(--plot-guide)', 1, dash);
    }
    svg += line(graphX, g.gy, graphX, graphY, ink.mint, 1.5, dash);
    svg += circle(graphX, graphY, 9, 'var(--plot-halo)') + circle(graphX, graphY, 4.8, ink.mint, '#fff', 1.3);
    const tag =
      '(' +
      (physical ? nice(s.position, 2) + ' s' : formatAngle(s.position, s)) +
      ', ' +
      (physical ? nice(val, 2) + ' m' : exact(val)) +
      ')';
    const nearRight = graphX > right - 110,
      tagX = graphX + (nearRight ? -8 : 8),
      tagY = graphY < graphTop + 23 ? graphY + 18 : graphY - 10;
    svg += label(tagX, tagY, tag, 'pen-value', nearRight ? 'end' : 'start');
  } else if (tan && val === null) {
    svg += line(graphX, graphTop, graphX, graphBottom, 'var(--plot-warm)', 1, dash);
    svg += label(Math.min(Math.max(graphX, gx + 44), right - 45), graphTop + 14, '无定义', 'hint-label');
  } else if (tan) {
    svg += outsideRuler(graphX, val > 0 ? graphTop : graphBottom, val, graphX > right - 110);
  }
  svg += line(cx, cy, x, y, ink.mint, 2.8) + circle(cx, cy, 4.5, 'var(--plot-axis)', '#fff', 1.4);
  svg +=
    circle(x, y, 13, 'var(--plot-warm-halo)') +
    circle(x, y, 9, 'var(--plot-warm-halo)') +
    circle(x, y, 5.6, ink.gold, '#fff', 1.5);
  svg += label(cx - 9, cy + 16, 'O', 'tick', 'end');
  if (!physical) svg += label(cx, compact ? 225 : 309, 'θ = ' + formatAngle(angle, s), 'hint-label');
  else svg += label(cx, compact ? 226 : 309, '轮心 3 m', 'tag');
  return svg;
}

export function createDrawing(element) {
  let geometry,
    lastKey = '',
    lastTanTrace = '',
    progress;
  const base = element.querySelector('#paper'),
    plot = element.querySelector('#path-layer'),
    overlay = element.querySelector('#live-layer');
  function draw(s, step) {
    const compact = element.getBoundingClientRect().width < 580;
    const key = [compact, s.lesson, s.kind, s.unit, s.window, s.wheel?.radius, s.tanAxis].join(':');
    if (key !== lastKey) {
      geometry = layout(s, compact);
      element.setAttribute('viewBox', `0 0 ${geometry.w} ${geometry.h}`);
      base.innerHTML = paper(s, geometry);
      progress = geometry.tan ? element.querySelector('#tan-progress') : null;
      lastTanTrace = '';
      lastKey = key;
    }
    if (geometry.tan) {
      const sample = s.trace === 'dots' ? Math.floor((s.position - geometry.start + 1e-8) / 30) : '';
      const traceKey = [s.trace, sample, s.records.join(','), s.picks.join(',')].join(':');
      if (s.trace === 'line') progress.setAttribute('width', num(geometry.px(s.position) - geometry.gx));
      if (traceKey !== lastTanTrace) {
        plot.innerHTML = wave(s, geometry);
        lastTanTrace = traceKey;
      }
    } else {
      plot.innerHTML = wave(s, geometry);
    }
    overlay.innerHTML = live(s, geometry, step);
  }
  function point(event) {
    const p = element.createSVGPoint();
    p.x = event.clientX;
    p.y = event.clientY;
    return p.matrixTransform(element.getScreenCTM().inverse());
  }
  return { draw, point, geometry: () => geometry };
}
