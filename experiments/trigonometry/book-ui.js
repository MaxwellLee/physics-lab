import { formatPi, fivePoints, springSamples } from './textbook.js';
import { exact, nice } from './model.js';

const settings = {
  phase: { label: '起始角 φ', values: [-Math.PI / 2, -Math.PI / 6, 0, Math.PI / 6, Math.PI / 2] },
  omega: { label: '转角倍数 ω', values: [0.5, 1, 2, 3] },
  A: { label: '振幅 A', values: [0.5, 1, 2] },
};
const pointNames = ['起点', '波峰', '过零', '波谷', '终点'];
function chip(label, attribute, value) {
  return '<button type="button" ' + attribute + '="' + value + '">' + label + '</button>';
}
export function bookControls(step, parameters) {
  if (step.scene === 'spring') {
    return (
      '<label>对照表 5.7-1 <select id="sample-time" aria-label="选择课本测量时刻"><option value="">选测量时刻</option>' +
      springSamples.map(({ t }) => '<option value="' + t + '">' + t.toFixed(2) + ' s</option>').join('') +
      '</select></label>'
    );
  }
  if (step.parameter === 'points') {
    return (
      '<span>五个关键点</span>' +
      fivePoints(parameters)
        .map(({ x }, i) => chip(pointNames[i], 'data-x', x))
        .join('')
    );
  }
  const setting = settings[step.parameter];
  return (
    '<span>' +
    setting.label +
    '</span>' +
    setting.values
      .map((v) => chip(step.parameter === 'phase' ? formatPi(v) : exact(v), 'data-param-value', v))
      .join('')
  );
}
export function bookEquation(step, model) {
  if (step.scene === 'spring') return 'y = 20 sin((10π/3)t − π/2) mm';
  const { A, omega, phase } = model,
    factor = (n) => (n === 1 ? '' : String(n));
  return (
    'y = ' +
    factor(A) +
    'sin(' +
    factor(omega) +
    'x' +
    (phase === 0 ? '' : phase > 0 ? ' + ' + formatPi(phase) : ' − ' + formatPi(-phase)) +
    ')'
  );
}
export function sampleAt(t) {
  return springSamples.find((p) => Math.abs(t - p.t) < 1e-7);
}
export function bookReadings(step, parameters, x, y) {
  if (step.scene === 'spring') {
    const sample = sampleAt(x);
    return [
      x.toFixed(3).replace(/0$/, '') + ' s',
      sample ? nice(sample.observed, 1) + ' mm' : '两次测量之间',
      nice(y, 2) + ' mm',
    ];
  }
  return [formatPi(x), formatPi(parameters.omega * x + parameters.phase), exact(y)];
}
