import {
  RAD,
  angleDegrees,
  checkAngles,
  clamp,
  exact,
  mirror,
  nice,
  radians,
  timeAtAngle,
  unitPoint,
  wheelHeight,
  wrap,
} from './model.js';
import { lessons } from './lessons.js';
import { cardsByKind, relatedExercises, studySteps } from './study.js';
import { practice } from './practice.js';
import { createDrawing, currentAngle, domain, valueAt } from './view.js';

const $ = (id) => document.getElementById(id);
const drawing = createDrawing($('drawing'));
const defaults = () => ({ radius: 2, period: 8, phase: 0 });
const courses = lessons.map((course, lesson) => ({
  lesson,
  step: 0,
  position: course.steps[0].start,
  kind: 'sin',
  unit: 'deg',
  window: 0,
  trace: 'line',
  direction: 1,
  speed: 1,
  playing: false,
  records: [],
  picks: [],
  ref: null,
  wheel: defaults(),
  feedback: '',
  correct: false,
  hint: false,
  answer: -1,
  card: 0,
  family: 0,
  variant: 0,
  method: -1,
  result: -1,
  solution: false,
  probe: -1,
}));
let s = courses[0],
  frame = 0,
  previousTime = null,
  grip = null;
const steps = () => (s.lesson === 1 ? studySteps[s.kind] : lessons[s.lesson].steps);
const task = () => steps()[s.step];
const cards = () => cardsByKind[s.kind];
const exercise = () => practice[s.kind][s.family].forms[s.variant];
const physical = () => s.lesson === 2;
const angleText = (a) => (s.unit === 'rad' ? radians(a) + ' rad' : angleDegrees(a));
const posText = (p) => (physical() ? nice(p, 2) + ' s' : angleText(p));
const setText = (id, t) => {
  if ($(id).textContent !== t) $(id).textContent = t;
};
const btn = (name, text, extra = '') =>
  `<button type="button" data-action="${name}" ${extra}>${text}</button>`;
const press = (el, on) => el.setAttribute('aria-pressed', String(on));

function renderStage() {
  const p = unitPoint(currentAngle(s)),
    [min, max] = domain(s);
  const range = $('position');
  range.min = min;
  range.max = max;
  range.step = physical() ? '.01' : '.1';
  range.value = s.position;
  range.setAttribute('aria-valuetext', posText(s.position));
  setText('position-text', posText(s.position));
  setText('read-a', posText(s.position));
  if (physical()) {
    setText('read-b', nice(currentAngle(s), 1) + '°');
    setText('read-c', nice(wheelHeight(s.position, s.wheel), 2) + ' m');
  } else {
    const finding = task().activity === 'triangle' && s.answer < 0;
    setText('read-b', finding && s.kind !== 'tan' ? '？' : exact(p.x));
    setText('read-c', finding && s.kind === 'tan' ? '？' : exact(s.kind === 'tan' ? p.tan : p.y));
  }
  setText('play', s.playing ? 'Ⅱ 暂停' : '▶ 播放');
  press($('play'), s.playing);
  press($('reverse'), s.direction === -1);
  setText('speed', nice(s.speed) + '×');
  if ($('probe-reading')) updateProbe();
  drawing.draw(s, task());
}

function renderControls() {
  const time = physical(),
    dt = time ? '0.5 s' : '15°';
  setText('stage-title', time ? '转轮与离地高度' : '单位圆与函数图像');
  $('functions').hidden = time;
  $('wheel-equation').hidden = !time;
  $('angle-options').hidden = time;
  $('wheel-panel').hidden = !time;
  setText('position-label', time ? '移动时间' : '转动指针');
  $('position').setAttribute('aria-label', time ? '移动时间' : '转动指针');
  setText('read-key-a', time ? '实验时间 t' : '转过的角 θ');
  setText('read-key-b', time ? '轮子转角 θ' : '左右 · cos θ');
  setText('read-key-c', time ? '离地高度 h' : s.kind === 'tan' ? '斜率 · tan θ' : '高低 · sin θ');
  $('functions')
    .querySelectorAll('button')
    .forEach((b) => {
      press(b, b.dataset.kind === s.kind);
    });
  $('lessons')
    .querySelectorAll('button')
    .forEach((b) => press(b, Number(b.dataset.lesson) === s.lesson));
  $('trace').value = s.trace;
  $('trace').options[1].textContent = time ? '一圈十二次取样' : '十二等分描点';
  $('window').value = s.window;
  $('window').disabled = s.lesson === 1;
  setText('unit', s.unit === 'rad' ? '弧度 rad' : '角度 °');
  setText('back-step', '−' + dt);
  setText('next-step', '+' + dt);
  $('back-step').setAttribute('aria-label', '退 ' + dt);
  $('next-step').setAttribute('aria-label', '进 ' + dt);
  if (time) {
    const { radius, period, phase } = s.wheel;
    for (const k of ['radius', 'period', 'phase']) $(k).value = s.wheel[k];
    setText('radius-out', nice(radius) + ' m');
    setText('period-out', period + ' s');
    setText('phase-out', phase + '°');
    const ratio = period % 2 === 0 ? 'πt/' + period / 2 : '2πt/' + period;
    setText('wheel-equation', `h = 3 + ${radius} sin(${ratio}${phase ? ' + ' + radians(phase) : ''})`);
  }
}

function renderRecords() {
  const box = $('record-list');
  box.hidden = !s.records.length;
  box.innerHTML = s.records.length
    ? '点选回看 ' +
      s.records
        .map((p, i) => {
          const value = valueAt(s, p);
          return btn(
            'revisit',
            '(' + posText(p) + ', ' + (physical() ? nice(value) + ' m' : exact(value)) + ')',
            `data-index="${i}"`
          );
        })
        .join('') +
      btn('clear-records', '清空记录')
    : '';
}

function foldFigure() {
  if (Math.abs(s.position - 45) < 0.1)
    return `<svg class="fold" viewBox="0 0 214 84" role="img" aria-label="正方形沿对角线折，两条直角边相等">
    <path d="M23 73V9H87V73Z" fill="var(--plot-surface)" stroke="var(--plot-curve)"/><path d="M23 73L87 9" stroke="var(--plot-warm)" stroke-dasharray="4 3"/>
    <text x="103" y="35" fill="var(--text)">沿对角线折</text><text x="103" y="57" fill="var(--plot-warm)">两条短边一样长</text></svg>`;
  return `<svg class="fold" viewBox="0 0 214 94" role="img" aria-label="边长为二的等边三角形对折，30 度角的对边长一">
    <path d="M22 47L89.55 8V86Z" fill="var(--plot-surface)" stroke="var(--plot-curve)"/><path d="M22 47L89.55 8V47Z" fill="var(--plot-area)"/>
    <path d="M22 47H89.55" stroke="var(--plot-warm)" stroke-dasharray="4 3"/><path d="M82 47V40H89.55" fill="none" stroke="var(--plot-axis)"/>
    <g fill="var(--plot-warm)" font-size="12"><text x="45" y="26">2</text><text x="94" y="32">1</text><text x="47" y="44">30°</text></g>
    <text x="117" y="43" fill="var(--text)">沿虚线对折</text><text x="117" y="66" fill="var(--plot-warm)">短边是斜边的一半</text></svg>`;
}

function extras(step) {
  switch (step.activity) {
    case 'fold':
      return (
        foldFigure() +
        '<div class="chips">' +
        [30, 45, 60].map((a) => btn('jump', a + '°', `data-value="${a}"`)).join('') +
        '</div>'
      );
    case 'mirror':
      return (
        '<div class="chips">' +
        [
          ['vertical', '左右翻'],
          ['horizontal', '上下翻'],
          ['diagonal', '沿斜线翻'],
        ]
          .map(([axis, t]) => btn('mirror', t, `data-axis="${axis}"`))
          .join('') +
        '</div>'
      );
    case 'addition':
      return (
        '<div class="chips">' +
        [
          [45, '先转 45°'],
          [75, '再转 30°'],
          [60, '试试 30° + 30°'],
        ]
          .map(([a, t]) => btn('jump', t, `data-value="${a}"`))
          .join('') +
        '</div>'
      );
    case 'radian':
      return (
        '<div class="chips">' +
        [
          [180 / Math.PI, '贴一次绳'],
          [90, '四分之一圈'],
          [180, '半圈'],
        ]
          .map(([a, t]) => btn('jump', t, `data-value="${a}"`))
          .join('') +
        '</div>'
      );
    default:
      return '';
  }
}

function options(items, current, getLabel) {
  return items
    .map((item, i) => `<option value="${i}" ${i === current ? 'selected' : ''}>${getLabel(item)}</option>`)
    .join('');
}

function renderPractice() {
  const families = practice[s.kind],
    forms = families[s.family].forms,
    form = exercise();
  const method = form.methods[s.method],
    answer = form.answers[s.result];
  const choices = (action, items, selected) =>
    '<div class="practice-choices">' +
    items
      .map(([name], i) => btn(action, name, `data-index="${i}" aria-pressed="${i === selected}"`))
      .join('') +
    '</div>';
  const cue = form.probes
    ? '<h4>把内角放回单位圆</h4><div class="chips">' +
      form.probes
        .map((point, i) => btn('probe', point.label, `data-index="${i}" aria-pressed="false"`))
        .join('') +
      '</div><p id="probe-reading" class="method-feedback" role="status" hidden></p>'
    : btn('locate-example', '在圆上看 ' + angleDegrees(form.angle));
  return `<h3 id="task-title">按题型练公式</h3>
    <label class="practice-picker">自编题型<select id="practice-family">${options(families, s.family, (f) => f.title)}</select></label>
    <div class="question">${s.variant ? '变式' : '例题'} · ${form.prompt}</div>
    <h4>第一步，选解法</h4>${choices('method', form.methods, s.method)}
    <p class="method-feedback" role="status">${method ? method[1] : ''}</p>
    ${method?.[2] ? '<h4>接下来，算结果</h4>' + choices('result', form.answers, s.result) : ''}
    <p class="feedback ${answer?.[2] ? 'correct' : ''}" role="status">${answer ? answer[1] : ''}</p>
    <div class="action-row">${btn('solution', s.solution ? '收起解法' : '看分步解法', `aria-expanded="${s.solution}"`)}
    ${btn('variant', s.variant === forms.length - 1 ? '回到例题' : '做同类变式')}</div>
    ${s.solution ? '<ol class="practice-solution">' + form.steps.map((t) => '<li>' + t + '</li>').join('') + '</ol>' : ''}
    ${cue}`;
}

function updateProbe() {
  const point = exercise().probes?.[s.probe];
  if (point && Math.abs(s.position - point.angle) > 0.00001) s.probe = -1;
  const selected = s.probe >= 0;
  const reading = $('probe-reading');
  reading.hidden = !selected;
  setText('probe-reading', selected ? point.reading : '');
  setText('mobile-reading', selected ? point.reading : '');
  $('lesson-body')
    .querySelectorAll('[data-action="probe"]')
    .forEach((button) => press(button, Number(button.dataset.index) === s.probe));
}

function renderLesson() {
  const course = lessons[s.lesson],
    topics = steps(),
    step = task(),
    last = s.step === topics.length - 1;
  const card = step.activity === 'recall' ? cards()[s.card] : null;
  $('study-modes').hidden = s.lesson !== 1;
  $('study-modes')
    .querySelectorAll('button')
    .forEach((b) => press(b, b.dataset.study === step.activity));
  setText('progress', s.step + 1 + ' / ' + topics.length);
  $('task-picker').innerHTML = topics
    .map((v, i) => `<option value="${i}">${i + 1}. ${v.title}</option>`)
    .join('');
  $('task-picker').value = s.step;
  $('step-nav').innerHTML = topics
    .map(
      (v, i) =>
        `<button data-step="${i}" aria-label="第 ${i + 1} 步，${v.title}" title="${v.title}" ${i === s.step ? 'aria-current="step"' : ''}></button>`
    )
    .join('');
  const answers = step.choices
    ? '<div class="action-row">' +
      step.choices
        .map(([title], i) =>
          btn(
            'answer',
            title,
            `class="answer${s.answer === i ? ' selected' : ''}" data-index="${i}" aria-pressed="${s.answer === i}"`
          )
        )
        .join('') +
      '</div>'
    : '';
  const hunt =
    step.activity === 'hunt'
      ? '<div class="action-row">' +
        btn('pick', '＋ 选这个角', 'class="accent-button"') +
        btn('check', '检查选点') +
        btn('clear-picks', '重选') +
        '</div><p id="picks-text">已选 ' +
        (s.picks.map((a) => nice(a, 1) + '°').join('、') || '0 个位置') +
        '</p>'
      : '';
  $('lesson-body').innerHTML =
    step.activity === 'practice'
      ? renderPractice()
      : `<h3 id="task-title">${step.title}</h3><p>${step.body}</p>${extras(step)}
    ${card ? '<label class="practice-picker">按公式查找<select id="formula-picker">' + options(cards(), s.card, (c) => c[0]) + '</select></label>' : ''}
    <div class="question">${card ? card[1] : step.question}</div>${answers}${hunt}
    ${
      card
        ? '<div class="action-row">' +
          btn('reveal-card', '翻开核对', 'class="accent-button"') +
          btn('next-card', '换一张 →') +
          (relatedExercises[card[0]] ? btn('related-exercise', '用这条公式做题') : '') +
          '</div>'
        : ''
    }
    <button class="hint-button" data-action="hint" aria-expanded="${s.hint}">${s.hint ? '收起提示 ↑' : '给我一点提示 ↓'}</button>
    <p id="task-hint" ${s.hint ? '' : 'hidden'}>${card ? card[2] : step.hint}</p><p class="feedback ${s.correct ? 'correct' : ''}" id="feedback" role="status"></p>`;
  if ($('feedback')) $('feedback').textContent = s.feedback;
  $('mobile-practice').hidden = step.activity !== 'practice';
  setText('mobile-reading', '');
  if ($('probe-reading')) updateProbe();
  $('previous').disabled = s.step === 0 && s.lesson === 0;
  $('next').disabled = last && s.lesson === lessons.length - 1;
  setText('next', last ? (s.lesson === 2 ? '最后一步' : '进入下一课 →') : '下一步 →');
  $('notes-body').innerHTML = course.notes
    .map(([heading, body]) => `<article><h3>${heading}</h3><p>${body}</p></article>`)
    .join('');
}

function refresh() {
  renderControls();
  renderRecords();
  renderLesson();
  renderStage();
}
function pause() {
  s.playing = false;
  cancelAnimationFrame(frame);
  previousTime = null;
}
function message(text, correct = false) {
  s.feedback = text;
  s.correct = correct;
  const output = $('feedback');
  output.textContent = text;
  output.classList.toggle('correct', correct);
}
function go(position) {
  pause();
  const [low, high] = domain(s);
  s.position = clamp(position, low, high);
  s.ref = null;
  renderStage();
}
function resetExercise() {
  s.method = -1;
  s.result = -1;
  s.solution = false;
  s.probe = -1;
}
function changeStep(index, keepPosition = false) {
  pause();
  s.step = index;
  const step = task();
  if (!keepPosition) s.position = step.start;
  if (s.lesson !== 1) s.kind = step.kind || 'sin';
  if (!keepPosition) s.unit = step.unit || 'deg';
  s.trace = step.trace || (step.activity === 'hunt' ? 'manual' : 'line');
  s.window = 0;
  s.direction = 1;
  s.records = [];
  s.picks = [];
  s.ref = null;
  s.answer = -1;
  s.feedback = '';
  s.correct = false;
  s.hint = false;
  resetExercise();
  if (physical()) s.wheel = defaults();
  refresh();
}
function switchCourse(index) {
  pause();
  s = courses[index];
  refresh();
}
function stepBy(delta) {
  const n = s.step + delta;
  if (n >= 0 && n < steps().length) {
    changeStep(n);
    return;
  }
  const other = s.lesson + delta;
  if (other < 0 || other >= lessons.length) return;
  switchCourse(other);
  changeStep(delta > 0 ? 0 : steps().length - 1);
}
function animate(time) {
  if (!s.playing) return;
  const dt = previousTime === null ? 0 : Math.min(0.16, (time - previousTime) / 1000);
  previousTime = time;
  const [low, high] = domain(s);
  s.position = clamp(s.position + s.direction * dt * s.speed * (physical() ? 1 : 45), low, high);
  if ((s.direction > 0 && s.position >= high) || (s.direction < 0 && s.position <= low)) pause();
  renderStage();
  if (s.playing) frame = requestAnimationFrame(animate);
}
$('play').onclick = () => {
  if (s.playing) {
    pause();
    renderStage();
    return;
  }
  const [low, high] = domain(s);
  if (s.direction === 1 && s.position >= high) s.position = low;
  if (s.direction === -1 && s.position <= low) s.position = high;
  s.playing = true;
  s.ref = null;
  previousTime = null;
  renderStage();
  frame = requestAnimationFrame(animate);
};
$('reverse').onclick = () => {
  s.direction *= -1;
  renderStage();
};
$('speed').onclick = () => {
  const rates = [0.5, 1, 2];
  s.speed = rates[(rates.indexOf(s.speed) + 1) % rates.length];
  renderStage();
};
$('reset').onclick = () => {
  pause();
  s.position = s.lesson === 1 ? task().start : domain(s)[0];
  s.records = [];
  s.picks = [];
  s.ref = null;
  s.feedback = '';
  s.correct = false;
  s.hint = false;
  s.answer = -1;
  s.direction = 1;
  s.speed = 1;
  resetExercise();
  if (physical()) s.wheel = defaults();
  refresh();
};
$('back-step').onclick = () => go(s.position - (physical() ? 0.5 : 15));
$('next-step').onclick = () => go(s.position + (physical() ? 0.5 : 15));
$('position').oninput = (e) => go(Number(e.target.value));
$('trace').onchange = (e) => {
  s.trace = e.target.value;
  renderStage();
};
$('unit').onclick = () => {
  s.unit = s.unit === 'rad' ? 'deg' : 'rad';
  renderControls();
  renderRecords();
  renderStage();
};
$('window').onchange = (e) => {
  const relative = s.position - s.window;
  s.window = Number(e.target.value);
  go(s.window + relative);
  renderRecords();
};
$('functions').onclick = (e) => {
  const b = e.target.closest('[data-kind]');
  if (!b || b.disabled || b.dataset.kind === s.kind) return;
  pause();
  s.kind = b.dataset.kind;
  s.ref = null;
  if (s.lesson === 1) {
    s.card = 0;
    s.family = 0;
    s.variant = 0;
    changeStep(s.step, true);
    return;
  }
  if (s.lesson === 0) {
    s.step = { sin: 0, cos: 3, tan: 5 }[s.kind];
    s.feedback = '';
    s.correct = false;
    s.answer = -1;
    s.hint = false;
  }
  refresh();
};
$('lessons').onclick = (e) => {
  const b = e.target.closest('[data-lesson]');
  if (b) switchCourse(+b.dataset.lesson);
};
$('step-nav').onclick = (e) => {
  const b = e.target.closest('[data-step]');
  if (b) changeStep(+b.dataset.step);
};
$('task-picker').onchange = (e) => changeStep(Number(e.target.value));
$('study-modes').onclick = (e) => {
  const b = e.target.closest('[data-study]');
  if (b) changeStep(steps().findIndex((t) => t.activity === b.dataset.study));
};
$('lesson-body').onchange = (e) => {
  if (e.target.id === 'practice-family') {
    s.family = Number(e.target.value);
    s.variant = 0;
    resetExercise();
    renderLesson();
    $('practice-family').focus({ preventScroll: true });
  }
  if (e.target.id === 'formula-picker') {
    s.card = Number(e.target.value);
    s.hint = false;
    s.feedback = '';
    s.correct = false;
    renderLesson();
    $('formula-picker').focus({ preventScroll: true });
  }
};
$('previous').onclick = () => stepBy(-1);
$('next').onclick = () => stepBy(1);
$('plot-return').onclick = () => {
  const target = $('lesson-body').querySelector('[data-action="probe"][aria-pressed="true"], [data-action="locate-example"]') || $('practice-family');
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: 'center' });
};
function locatePracticeAngle(angle) {
  go(angle);
  if (window.matchMedia('(max-width: 860px)').matches) {
    $('plot-return').focus({ preventScroll: true });
    $('drawing').scrollIntoView({ block: 'start' });
  }
}
$('record').onclick = () => {
  pause();
  const value = valueOrTime(s.position);
  if (!s.records.some((p) => Math.abs(p - value) < 0.001)) {
    s.records.push(value);
    s.records.sort((a, b) => a - b);
  }
  renderRecords();
  renderStage();
};
function valueOrTime(p) {
  return Number(p.toFixed(4));
}
$('record-list').onclick = (e) => {
  const b = e.target.closest('[data-action]');
  if (!b) return;
  if (b.dataset.action === 'revisit') {
    const p = s.records[+b.dataset.index];
    if (!physical() && (p < domain(s)[0] || p > domain(s)[1])) {
      s.window = p < 0 ? -360 : p > 360 ? 360 : 0;
      renderControls();
    }
    go(p);
  } else {
    s.records = [];
    renderRecords();
    renderStage();
  }
};

$('lesson-body').onclick = (e) => {
  const b = e.target.closest('button[data-action]');
  if (!b) return;
  const step = task();
  switch (b.dataset.action) {
    case 'method':
    case 'result': {
      const action = b.dataset.action;
      s[action] = Number(b.dataset.index);
      if (action === 'method') {
        s.result = -1;
        s.solution = false;
      }
      renderLesson();
      $('lesson-body')
        .querySelector(`[data-action="${action}"][data-index="${s[action]}"]`)
        .focus({ preventScroll: true });
      break;
    }
    case 'solution':
      s.solution = !s.solution;
      renderLesson();
      $('lesson-body').querySelector('[data-action="solution"]').focus({ preventScroll: true });
      break;
    case 'variant':
      s.variant = (s.variant + 1) % practice[s.kind][s.family].forms.length;
      resetExercise();
      renderLesson();
      $('lesson-body').querySelector('[data-action="variant"]').focus({ preventScroll: true });
      break;
    case 'probe':
      s.probe = Number(b.dataset.index);
      locatePracticeAngle(exercise().probes[s.probe].angle);
      break;
    case 'locate-example':
      locatePracticeAngle(exercise().angle);
      break;
    case 'answer': {
      const idx = +b.dataset.index,
        choice = step.choices[idx];
      s.answer = idx;
      $('lesson-body')
        .querySelectorAll('[data-action="answer"]')
        .forEach((button, i) => {
          press(button, i === idx);
          button.classList.toggle('selected', i === idx);
        });
      message(choice[1], Boolean(choice[2]));
      renderStage();
      break;
    }
    case 'hint':
      s.hint = !s.hint;
      $('task-hint').hidden = !s.hint;
      b.setAttribute('aria-expanded', String(s.hint));
      b.textContent = s.hint ? '收起提示 ↑' : '给我一点提示 ↓';
      break;
    case 'reveal-card':
      message(cards()[s.card][3], true);
      break;
    case 'related-exercise': {
      const [kind, family, variant] = relatedExercises[cards()[s.card][0]];
      s.kind = kind;
      s.card = 0;
      s.family = family;
      s.variant = variant;
      changeStep(steps().findIndex((item) => item.activity === 'practice'));
      $('practice-family').focus({ preventScroll: true });
      break;
    }
    case 'next-card':
      s.card = (s.card + 1) % cards().length;
      s.hint = false;
      s.feedback = '';
      s.correct = false;
      renderLesson();
      $('lesson-body').querySelector('[data-action="next-card"]').focus({ preventScroll: true });
      break;
    case 'jump':
      go(Number(b.dataset.value));
      if (step.activity === 'fold') {
        renderLesson();
        message(
          '这个角的高低是 ' +
            exact(unitPoint(s.position).y) +
            '，左右是 ' +
            exact(unitPoint(s.position).x) +
            '。'
        );
      }
      break;
    case 'mirror': {
      const source = s.position,
        axis = b.dataset.axis;
      go(mirror(source, axis));
      s.ref = { angle: source, axis };
      const rules = {
        sin: {
          vertical: '高度保留，左右变号。sin(180°−θ) = sin θ。',
          horizontal: '左右保留，高度变号。sin(−θ) = −sin θ。',
          diagonal: '左右和高低互换。sin(90°−θ) = cos θ。',
        },
        cos: {
          vertical: '左右交换方向，cos(180°−θ)=−cos θ。',
          horizontal: '左右读数相同，cos(−θ)=cos θ。',
          diagonal: '横纵交换，cos(90°−θ)=sin θ。',
        },
        tan: {
          vertical: '横坐标变号，正切有定义时斜率变号。',
          horizontal: '纵坐标变号，正切有定义时斜率变号。',
          diagonal: '横纵互换。若原正切有定义且非零，新的斜率是原来的倒数。',
        },
      };
      const rule = rules[s.kind][axis];
      message(nice(source, 1) + '° → ' + nice(s.position, 1) + '°。' + rule);
      renderStage();
      break;
    }
    case 'pick': {
      pause();
      const tick = Math.round(s.position / 15) * 15;
      const a = Math.abs(s.position - tick) <= 0.51 ? tick : valueOrTime(s.position);
      s.position = a;
      if (a >= 360) {
        message('题目只取 0° 到 360° 之前。最右端请记作 0°。');
        renderStage();
        break;
      }
      if (!s.picks.some((p) => Math.abs(p - a) < 0.51)) s.picks.push(a);
      s.picks.sort((a, b) => a - b);
      s.feedback = '';
      s.correct = false;
      renderLesson();
      renderStage();
      break;
    }
    case 'clear-picks':
      s.picks = [];
      s.feedback = '';
      s.correct = false;
      renderLesson();
      renderStage();
      break;
    case 'check': {
      const result = checkAngles(s.picks, step.expected);
      const text = {
        empty: '先把灯拖到你选的位置，再按“选这个角”。',
        wrong: '有一个位置没有落在圆上的目标直线上。沿虚线检查，再选一次。',
        missing: '这个点找对了。沿这条直线继续找，它还在哪里碰到圆？',
        complete:
          '找全了！' +
          step.expected.join('° 和 ') +
          '° 的' +
          { sin: '高度', cos: '横坐标', tan: '斜率' }[s.kind] +
          '相同，对应右图上的两个点。',
      };
      message(text[result], result === 'complete');
      break;
    }
  }
};
for (const key of ['radius', 'period', 'phase'])
  $(key).oninput = (e) => {
    pause();
    s.wheel[key] = Number(e.target.value);
    s.records = [];
    renderControls();
    renderRecords();
    renderStage();
  };

function pointerPosition(e) {
  const p = drawing.point(e),
    g = drawing.geometry();
  let pos;
  if (grip === 'dial') {
    if (Math.hypot(p.x - g.cx, p.y - g.cy) < g.r * 0.17) return;
    let deg = wrap(Math.atan2(g.cy - p.y, p.x - g.cx) / RAD);
    const snap = Math.round(deg / 15) * 15;
    if (Math.abs(deg - snap) < 1.8) deg = snap;
    if (physical()) pos = timeAtAngle(deg, s.position, s.wheel);
    else {
      if (deg === 0 || deg === 360) deg = s.position - g.start > 180 ? 360 : 0;
      pos = g.start + deg;
    }
  } else {
    pos = g.start + ((p.x - g.gx) / (g.right - g.gx)) * (g.end - g.start);
    // A saved dot can be selected even with a fingertip slightly off centre.
    const near = [...s.records, ...s.picks]
      .filter((t) => t >= g.start && t <= g.end)
      .sort((a, b) => Math.abs(a - pos) - Math.abs(b - pos))[0];
    if (near !== undefined && Math.abs(g.px(near) - p.x) < 7) pos = near;
    else if (!physical() && Math.abs(pos - Math.round(pos / 15) * 15) < 1.6) pos = Math.round(pos / 15) * 15;
  }
  go(pos);
}
const svg = $('drawing');
svg.addEventListener('pointerdown', (e) => {
  if (grip || e.button !== 0) return;
  const area = e.target.closest('[data-grip]');
  if (!area) return;
  grip = area.dataset.grip;
  svg.setPointerCapture(e.pointerId);
  pointerPosition(e);
  e.preventDefault();
});
svg.addEventListener('pointermove', (e) => {
  if (grip && svg.hasPointerCapture(e.pointerId)) pointerPosition(e);
});
svg.addEventListener('lostpointercapture', () => {
  grip = null;
});
svg.addEventListener('pointerup', (e) => {
  if (svg.hasPointerCapture(e.pointerId)) svg.releasePointerCapture(e.pointerId);
  grip = null;
});
svg.addEventListener('pointercancel', () => {
  grip = null;
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pause();
    renderStage();
  }
});
new ResizeObserver(() => renderStage()).observe(svg);
refresh();
