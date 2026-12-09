import { nice } from './model.js';
import { fivePoints, formatPi, springModel, springSamples, waveValue } from './textbook.js';

const pi = Math.PI;
const curve = 'var(--plot-curve)';
const guide = 'var(--plot-guide)';
const warm = 'var(--plot-warm)';
const axis = 'var(--plot-axis)';
const grid = 'var(--plot-grid)';
const textInk = 'var(--text)';
const n = (value) => Number(value.toFixed(3));
const spring = (step) => step.scene === 'spring';
const modelFor = (s, step) => (spring(step) ? springModel : s.parameters || step.model);
const signed = (value) => (Math.abs(value) < 1e-8 ? '0' : (value > 0 ? '+' : '') + nice(value, 2));

export function textbookDomain(s, step) {
  if (spring(step)) return [0, 0.6];
  if (step.parameter === 'phase') return [-pi / 2, (5 * pi) / 2];
  // With ω=1/2 and φ=−π/6 the fifth point comes at 13π/3.
  if (step.parameter === 'omega') return [0, (9 * pi) / 2];
  return [0, pi];
}

export function textbookValue(s, step, x) {
  return waveValue(x, modelFor(s, step));
}

const text = (x, y, label, anchor = 'start', color = axis, size = 12, bold = false) =>
  '<text x="' +
  n(x) +
  '" y="' +
  n(y) +
  '" text-anchor="' +
  anchor +
  '" fill="' +
  color +
  '" font-size="' +
  size +
  '"' +
  (bold ? ' font-weight="650"' : '') +
  '>' +
  label +
  '</text>';
const line = (x1, y1, x2, y2, color, width = 1, dashes = '') =>
  '<line x1="' +
  n(x1) +
  '" y1="' +
  n(y1) +
  '" x2="' +
  n(x2) +
  '" y2="' +
  n(y2) +
  '" stroke="' +
  color +
  '" stroke-width="' +
  width +
  '"' +
  (dashes ? ' stroke-dasharray="' + dashes + '"' : '') +
  '/>';
const symbol = (x, y, color) =>
  '<path d="M' +
  n(x) +
  ' ' +
  n(y - 4.3) +
  ' l4.3 4.3 -4.3 4.3 -4.3 -4.3 Z" fill="white" stroke="' +
  color +
  '" stroke-width="1.7"/>';

function layout(s, step, compact) {
  const physical = spring(step);
  const [start, end] = textbookDomain(s, step);
  const w = compact ? 440 : 900,
    h = compact ? 360 : 300;
  const gx = compact ? 48 : physical ? 294 : 62,
    right = w - (compact ? 24 : 32);
  const top = physical && compact ? 177 : compact ? 72 : 59;
  const bottom = h - (compact ? 44 : 43);
  const vmax = physical ? 24 : step.parameter === 'A' || step.parameter === 'points' ? 2.4 : 1.25;
  const px = (x) => gx + ((x - start) / (end - start)) * (right - gx);
  const py = (value) => (top + bottom) / 2 - ((value / vmax) * (bottom - top)) / 2;
  return { start, end, gx, right, px, py, top, bottom, vmax, w, h, compact, physical };
}

function xTicks(step, g) {
  if (g.physical) return Array.from({ length: 7 }, (_, i) => i / 10);
  const spacing =
    step.parameter === 'omega' ? (g.compact ? pi : pi / 2) : step.parameter === 'phase' ? pi / 2 : pi / 6;
  const ticks = [];
  for (let i = Math.ceil(g.start / spacing - 1e-8); i <= Math.floor(g.end / spacing + 1e-8); i++)
    ticks.push(i * spacing);
  if (g.end - ticks.at(-1) > spacing * 0.25) ticks.push(g.end);
  return ticks;
}

function axes(step, g) {
  const ys = g.physical ? [-20, -10, 0, 10, 20] : g.vmax > 2 ? [-2, -1, 0, 1, 2] : [-1, -0.5, 0, 0.5, 1];
  let out =
    '<defs><clipPath id="textbook-plot-clip"><rect x="' +
    g.gx +
    '" y="' +
    g.top +
    '" width="' +
    (g.right - g.gx) +
    '" height="' +
    (g.bottom - g.top) +
    '"/></clipPath></defs>';
  for (const value of ys) {
    out += line(g.gx, g.py(value), g.right, g.py(value), value === 0 ? axis : grid, value === 0 ? 1.5 : 1);
    out += text(g.gx - 8, g.py(value) + 4, nice(value), 'end');
  }
  for (const x of xTicks(step, g)) {
    const v = g.px(x);
    out += line(v, g.top, v, g.bottom, x === 0 ? axis : grid, x === 0 ? 1.5 : 1);
    out += text(
      v,
      g.bottom + 18,
      g.physical ? nice(x, 1) : formatPi(x),
      x === g.end ? 'end' : x === g.start ? 'start' : 'middle'
    );
  }
  out += text(g.gx, g.top - 9, g.physical ? '位移 y / mm' : '函数值 y');
  out += text(g.right, g.h - 6, g.physical ? '时间 t / s' : '横坐标 x / rad', 'end');
  return out;
}

function polyline(g, fn) {
  const commands = [];
  const samples = Math.ceil((g.right - g.gx) / 3);
  for (let i = 0; i <= samples; i++) {
    const x = g.start + ((g.end - g.start) * i) / samples;
    commands.push((i ? 'L' : 'M') + n(g.px(x)) + ' ' + n(g.py(fn(x))));
  }
  return commands.join(' ');
}

function legend(g, trace, hasReference) {
  const y = g.physical && g.compact ? 149 : 28;
  const left = g.physical && !g.compact ? g.gx : 18;
  const title = g.physical ? '弹簧的位移' : '正弦函数图像';
  let out = text(left, y, title, 'start', textInk, 16, true);
  const models = g.physical ? '模型' : '当前函数';
  const sx = g.right - (g.compact ? 160 : 177);
  if (trace === 'line') {
    out += line(sx, y - 4, sx + 20, y - 4, curve, 2.8) + text(sx + 25, y, models);
    const bx = g.right - 77;
    if (g.physical) out += symbol(bx + 5, y - 4, warm) + text(bx + 16, y, '教材观测');
    else if (hasReference)
      out += line(bx - 10, y - 4, bx + 10, y - 4, guide, 1.6, '5 4') + text(bx + 15, y, '改变前');
  } else {
    out += text(
      g.right,
      y,
      g.physical ? '◇ 教材观测' : trace === 'dots' ? '五个关键点' : '自己记下的点',
      'end',
      g.physical ? warm : curve
    );
  }
  return out;
}

function clickPoint(g, x, y, description, mark) {
  return (
    '<g role="button" tabindex="0" aria-label="' +
    description +
    '" data-grip="graph" data-textbook-x="' +
    x +
    '" style="cursor:pointer"><title>' +
    description +
    '</title>' +
    '<circle cx="' +
    n(g.px(x)) +
    '" cy="' +
    n(g.py(y)) +
    '" r="10" fill="transparent"/>' +
    mark +
    '</g>'
  );
}

function marks(s, step, g, model) {
  let out = '';
  if (g.physical) {
    for (const { t, observed } of springSamples) {
      out += clickPoint(
        g,
        t,
        observed,
        '教材观测，' + nice(t, 2) + ' 秒，' + signed(observed) + ' 毫米',
        symbol(g.px(t), g.py(observed), warm)
      );
    }
  } else if (s.trace === 'dots') {
    fivePoints(model).forEach(({ x, y }, i) => {
      out += clickPoint(
        g,
        x,
        y,
        '第 ' + (i + 1) + ' 点，x=' + formatPi(x) + '，y=' + nice(y, 2),
        '<circle cx="' +
          n(g.px(x)) +
          '" cy="' +
          n(g.py(y)) +
          '" r="5" fill="white" stroke="' +
          curve +
          '" stroke-width="2"/>'
      );
    });
  }
  if (!g.physical && s.trace === 'dots') return out;
  for (const x of s.records || []) {
    if (x < g.start || x > g.end) continue;
    const y = waveValue(x, model);
    out += clickPoint(
      g,
      x,
      y,
      '已记点，' + (g.physical ? nice(x, 2) + ' 秒' : 'x=' + formatPi(x)) + '，y=' + nice(y, 2),
      '<circle cx="' +
        n(g.px(x)) +
        '" cy="' +
        n(g.py(y)) +
        '" r="4" fill="white" stroke="' +
        curve +
        '" stroke-width="2"/>'
    );
  }
  return out;
}

function springDiagram(g) {
  const cx = g.compact ? 89 : 113,
    roof = g.compact ? 18 : 58,
    mid = g.compact ? 79 : 163;
  const travel = g.compact ? 26 : 47,
    right = g.compact ? 166 : 231;
  let out = line(cx - 31, roof, cx + 31, roof, axis, 3);
  for (let i = -25; i <= 25; i += 10) out += line(cx + i, roof, cx + i + 5, roof - 6, guide);
  out += line(cx - 44, mid, right - 32, mid, guide, 1, '3 4');
  out += text(right - 26, mid + 4, '平衡位置');
  const ruler = cx - 44;
  out += line(ruler, mid + travel + 4, ruler, mid - travel - 5, axis);
  out +=
    line(ruler - 3, mid - travel, ruler, mid - travel - 5, axis) +
    line(ruler + 3, mid - travel, ruler, mid - travel - 5, axis);
  for (const v of [-20, 0, 20]) {
    const y = mid - (v / 20) * travel;
    out += line(ruler - 3, y, ruler + 3, y, axis);
    out += text(ruler - 7, y + 4, signed(v), 'end');
  }
  const labelX = g.compact ? 221 : 18,
    labelY = g.compact ? 39 : 27;
  out += text(labelX, labelY, '弹簧振子', 'start', textInk, 16, true);
  out += text(g.compact ? labelX : right, g.compact ? 61 : labelY, '向上为正', g.compact ? 'start' : 'end');
  out +=
    '<path id="textbook-coil" fill="none" stroke="' +
    axis +
    '" stroke-width="2.5" stroke-linejoin="round"/>' +
    '<g id="textbook-mass"><rect x="' +
    (cx - 13) +
    '" y="-7" width="26" height="14" rx="3" fill="' +
    curve +
    '"/>' +
    line(cx - 6, 0, cx + 6, 0, 'white', 1.5) +
    '</g>';
  return { svg: out, cx, roof, mid, travel };
}

function springPath(rig, y) {
  const { cx, roof } = rig;
  const first = roof + 4,
    last = y - 12,
    points = ['M' + cx + ' ' + roof, 'V' + first];
  for (let i = 1; i <= 10; i++)
    points.push('L' + (cx + (i % 2 ? -8 : 8)) + ' ' + n(first + ((last - first) * i) / 11));
  points.push('L' + cx + ' ' + n(last), 'V' + n(y - 7));
  return points.join(' ');
}

export function createTextbookDrawing(element) {
  let lastKey = '',
    geometry,
    rig,
    nodes;
  function draw(s, step) {
    const model = modelFor(s, step);
    const compact = element.getBoundingClientRect().width < 580;
    const key = [
      compact,
      step.scene,
      step.parameter,
      model.A,
      model.omega,
      model.phase,
      s.trace,
      (s.records || []).join(','),
    ].join(':');
    if (key !== lastKey) {
      geometry = layout(s, step, compact);
      const g = geometry;
      element.setAttribute('viewBox', '0 0 ' + g.w + ' ' + g.h);
      element.setAttribute(
        'aria-label',
        g.physical ? '弹簧的运动、模型曲线和教材观测点' : '可选点的正弦函数图像'
      );
      const hasReference = !g.physical && step.parameter !== 'points';
      let out = legend(g, s.trace, hasReference) + axes(step, g);
      rig = g.physical ? springDiagram(g) : null;
      if (rig) out += rig.svg;
      if (s.trace === 'line') {
        out += '<g fill="none" clip-path="url(#textbook-plot-clip)">';
        if (hasReference)
          out +=
            '<path d="' +
            polyline(g, (x) => waveValue(x, step.model)) +
            '" stroke="' +
            guide +
            '" stroke-width="2" stroke-dasharray="5 4"/>';
        out +=
          '<path d="' +
          polyline(g, (x) => waveValue(x, model)) +
          '" stroke="' +
          curve +
          '" stroke-width="2.8" stroke-linejoin="round"/></g>';
      }
      out +=
        '<rect data-grip="graph" x="' +
        (g.gx - 5) +
        '" y="' +
        (g.top - 4) +
        '" width="' +
        (g.right - g.gx + 10) +
        '" height="' +
        (g.bottom - g.top + 10) +
        '" fill="transparent" style="cursor:crosshair"/>';
      out += marks(s, step, g, model);
      out +=
        '<g pointer-events="none"><line id="textbook-guide" stroke="' +
        guide +
        '" stroke-dasharray="3 4"/>' +
        '<circle id="textbook-pen" r="' +
        (g.physical ? 3.2 : 5) +
        '" fill="' +
        curve +
        '" stroke="white" stroke-width="1.4"/>' +
        '<text id="textbook-reading" font-size="12" fill="' +
        textInk +
        '" stroke="var(--plot-surface)" stroke-width="4" paint-order="stroke"></text></g>';
      element.innerHTML = out;
      nodes = Object.fromEntries(
        ['guide', 'pen', 'reading', 'coil', 'mass'].map((id) => [
          id,
          element.querySelector('#textbook-' + id),
        ])
      );
      lastKey = key;
    }
    const g = geometry,
      x = s.position,
      y = waveValue(x, model),
      px = g.px(x),
      py = g.py(y);
    nodes.pen.setAttribute('cx', n(px));
    nodes.pen.setAttribute('cy', n(py));
    const isKeyPoint =
      g.physical || s.trace !== 'dots' || fivePoints(model).some((point) => Math.abs(point.x - x) < 1e-8);
    nodes.pen.setAttribute('visibility', isKeyPoint ? 'visible' : 'hidden');
    for (const [key, value] of [
      ['x1', px],
      ['x2', px],
      ['y1', g.py(0)],
      ['y2', py],
    ])
      nodes.guide.setAttribute(key, n(value));
    const anchorRight = px > (g.gx + g.right) / 2;
    nodes.reading.setAttribute('text-anchor', anchorRight ? 'end' : 'start');
    nodes.reading.setAttribute('x', n(px + (anchorRight ? -9 : 9)));
    nodes.reading.setAttribute('y', n(py < g.top + 24 ? py + 18 : py - 11));
    let reading;
    if (g.physical) {
      const obs = springSamples.find((p) => Math.abs(p.t - x) < 1e-8);
      reading =
        nice(x, 3) +
        ' s · 模型 ' +
        signed(y) +
        ' mm' +
        (obs ? ' · 观测 ' + signed(obs.observed) + ' mm' : '');
      const massY = rig.mid - (rig.travel * y) / 20;
      nodes.coil.setAttribute('d', springPath(rig, massY));
      nodes.mass.setAttribute('transform', 'translate(0 ' + n(massY) + ')');
    } else {
      reading = 'x=' + formatPi(x) + '，y=' + nice(y, 3);
      if (s.trace === 'dots')
        reading = 'x=' + formatPi(x) + '，u=' + formatPi(model.omega * x + model.phase) + '，y=' + nice(y, 3);
    }
    nodes.reading.textContent = reading;
  }
  function point(event) {
    const p = element.createSVGPoint();
    p.x = event.clientX;
    p.y = event.clientY;
    return p.matrixTransform(element.getScreenCTM().inverse());
  }
  return { draw, point, geometry: () => geometry };
}
