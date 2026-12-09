import {
  RAD,
  angleDegrees,
  checkAngles,
  clamp,
  exact,
  mirror,
  nice,
  radians,
  unitPoint,
  wrap,
} from './model.js';
import { lessons } from './lessons.js';
import { cardsByKind, relatedExercises, studySteps } from './study.js';
import { practice } from './practice.js';
import { formOrder, renderFormulaDeck, renderPracticeDeck, showCardSide } from './flashcards.js';
import { createDrawing, domain as circleDomain, valueAt as circleValue } from './view.js';
import { formatPi } from './textbook.js';
import { bookControls, bookEquation, bookReadings, sampleAt } from './book-ui.js';
import { createTextbookDrawing, textbookDomain, textbookValue } from './textbook-view.js';

const $ = (id) => document.getElementById(id);
const drawing = createDrawing($('drawing'));
const bookDrawing = createTextbookDrawing($('textbook-drawing'));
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
  parameters: { ...course.steps[0].model },
  feedback: '',
  correct: false,
  hint: false,
  answer: -1,
  card: 0,
  family: 0,
  variant: 0,
  method: -1,
  result: -1,
  flipped: false,
  quiz: false,
  tanAxis: 'compressed',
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
const textbook = () => s.lesson === 2;
const spring = () => textbook() && task().scene === 'spring';
const domain = (state) => (textbook() ? textbookDomain(state, task()) : circleDomain(state));
const valueAt = (state, x) => (textbook() ? textbookValue(state, task(), x) : circleValue(state, x));
const increment = () => (spring() ? 0.05 : textbook() ? Math.PI / 18 : 15);
const angleText = (a) => (s.unit === 'rad' ? radians(a) + ' rad' : angleDegrees(a));
const posText = (p) => (spring() ? nice(p, 3) + ' s' : textbook() ? formatPi(p) : angleText(p));
const setText = (id, t) => {
  if ($(id).textContent !== t) $(id).textContent = t;
};
const btn = (name, text, extra = '') =>
  `<button type="button" data-action="${name}" ${extra}>${text}</button>`;
const press = (el, on) => el.setAttribute('aria-pressed', String(on));

function renderStage() {
  const [min, max] = domain(s);
  const range = $('position');
  range.min = min;
  range.max = max;
  range.step = spring() ? '.001' : textbook() ? 'any' : '.1';
  range.value = s.position;
  range.setAttribute('aria-valuetext', posText(s.position));
  setText('position-text', posText(s.position));
  setText('read-a', posText(s.position));
  if (textbook()) {
    const readings = bookReadings(task(), s.parameters, s.position, valueAt(s, s.position));
    ['read-a', 'read-b', 'read-c'].forEach((id, i) => setText(id, readings[i]));
    const select = $('sample-time');
    if (select) select.value = sampleAt(s.position)?.t.toString() ?? '';
    for (const chip of $('book-controls').querySelectorAll('[data-x]'))
      press(chip, Math.abs(Number(chip.dataset.x) - s.position) < 1e-8);
  } else {
    const p = unitPoint(s.position);
    const finding = task().activity === 'triangle' && s.answer < 0;
    setText('read-b', finding && s.kind !== 'tan' ? '？' : exact(p.x));
    setText('read-c', finding && s.kind === 'tan' ? '？' : exact(s.kind === 'tan' ? p.tan : p.y));
  }
  setText('play', s.playing ? 'Ⅱ 暂停' : '▶ 播放');
  press($('play'), s.playing);
  press($('reverse'), s.direction === -1);
  setText('speed', nice(s.speed) + '×');
  if ($('probe-reading')) updateProbe();
  (textbook() ? bookDrawing : drawing).draw(s, task());
}

function renderControls() {
  const book = textbook(),
    sample = spring(),
    dt = sample ? '0.05 s' : book ? 'π/18' : '15°';
  setText('stage-title', sample ? '弹簧振子的位移' : book ? '正弦图像的变换' : '单位圆与函数图像');
  $('drawing').toggleAttribute('hidden', book);
  $('textbook-drawing').toggleAttribute('hidden', !book);
  $('functions').hidden = book;
  $('tan-axis-control').hidden = book || s.kind !== 'tan';
  $('tan-axis').value = s.tanAxis;
  $('book-equation').hidden = !book;
  $('angle-options').hidden = book;
  $('book-controls').hidden = !book;
  const positionLabel = sample ? '观察时刻' : book ? '移动横坐标 x' : '转动指针';
  setText('position-label', positionLabel);
  $('position').setAttribute('aria-label', positionLabel);
  setText('read-key-a', sample ? '时刻 t' : book ? '横坐标 x' : '转过的角 θ');
  setText('read-key-b', sample ? '课本实测' : book ? '内角 ωx+φ' : '左右 · cos θ');
  setText(
    'read-key-c',
    sample ? '模型位移 y' : book ? '函数值 y' : s.kind === 'tan' ? '斜率 · tan θ' : '高低 · sin θ'
  );
  $('functions')
    .querySelectorAll('button')
    .forEach((b) => {
      press(b, b.dataset.kind === s.kind);
    });
  $('lessons')
    .querySelectorAll('button')
    .forEach((b) => press(b, Number(b.dataset.lesson) === s.lesson));
  $('trace').value = s.trace;
  $('trace').options[1].textContent = sample ? '教材采样点' : book ? '五点作图' : '十二等分描点';
  $('window').value = s.window;
  $('window').disabled = s.lesson === 1;
  setText('unit', s.unit === 'rad' ? '弧度 rad' : '角度 °');
  setText('back-step', '−' + dt);
  setText('next-step', '+' + dt);
  $('back-step').setAttribute('aria-label', '退 ' + dt);
  $('next-step').setAttribute('aria-label', '进 ' + dt);
  if (book) {
    setText('book-equation', bookEquation(task(), s.parameters));
    $('book-controls').innerHTML = bookControls(task(), s.parameters);
    for (const chip of $('book-controls').querySelectorAll('[data-param-value]'))
      press(chip, Number(chip.dataset.paramValue) === s.parameters[task().parameter]);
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
            '(' + posText(p) + ', ' + (spring() ? nice(value) + ' mm' : exact(value)) + ')',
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
      ? renderPracticeDeck(s, practice[s.kind])
      : card
        ? renderFormulaDeck(s, cards())
        : `<h3 id="task-title">${step.title}</h3><p>${step.body}</p>${extras(step)}
      <div class="question">${step.question}</div>${answers}${hunt}
      <button class="hint-button" data-action="hint" aria-expanded="${s.hint}">${s.hint ? '收起提示 ↑' : '给我一点提示 ↓'}</button>
      <p id="task-hint" ${s.hint ? '' : 'hidden'}>${step.hint}</p><p class="feedback ${s.correct ? 'correct' : ''}" id="feedback" role="status"></p>`;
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
  s.flipped = false;
  s.quiz = false;
  s.probe = -1;
}
function changeStep(index, keepPosition = false) {
  pause();
  s.step = index;
  const step = task();
  if (!keepPosition) s.position = step.start;
  if (s.lesson !== 1) s.kind = step.kind || 'sin';
  if (!keepPosition) s.unit = step.unit || 'deg';
  s.trace =
    step.trace || (step.activity === 'hunt' ? 'manual' : step.parameter === 'points' ? 'dots' : 'line');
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
  if (textbook()) {
    s.parameters = { ...step.model };
    s.speed = spring() ? 0.25 : 1;
  }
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
  s.position = clamp(
    s.position + s.direction * dt * s.speed * (spring() ? 1 : textbook() ? Math.PI / 2 : 45),
    low,
    high
  );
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
  const rates = spring() ? [0.25, 0.5, 1, 2] : [0.5, 1, 2];
  s.speed = rates[(rates.indexOf(s.speed) + 1) % rates.length];
  renderStage();
};
$('reset').onclick = () => {
  pause();
  s.position = s.lesson === 0 ? domain(s)[0] : task().start;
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
  if (textbook()) {
    s.parameters = { ...task().model };
    s.speed = spring() ? 0.25 : 1;
  }
  refresh();
};
$('back-step').onclick = () => go(s.position - increment());
$('next-step').onclick = () => go(s.position + increment());
$('position').oninput = (e) => go(Number(e.target.value));
$('trace').onchange = (e) => {
  s.trace = e.target.value;
  renderStage();
};
$('tan-axis').onchange = (event) => {
  s.tanAxis = event.target.value;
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
    resetExercise();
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
  const target =
    $('lesson-body').querySelector(
      '[data-action="probe"][aria-pressed="true"], [data-action="locate-example"]'
    ) || $('practice-family');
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
  const value = textbook() ? s.position : valueOrTime(s.position);
  if (!s.records.some((p) => Math.abs(p - value) < (textbook() ? 1e-8 : 0.001))) {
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
    if (!textbook() && (p < domain(s)[0] || p > domain(s)[1])) {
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
      }
      renderLesson();
      $('lesson-body')
        .querySelector(`[data-action="${action}"][data-index="${s[action]}"]`)
        .focus({ preventScroll: true });
      break;
    }
    case 'flip':
      s.flipped = !s.flipped;
      showCardSide($('lesson-body'), s.flipped);
      break;
    case 'quiz':
      s.quiz = !s.quiz;
      renderLesson();
      $('lesson-body').querySelector('[data-action="quiz"]').focus({ preventScroll: true });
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
    case 'prev-card':
    case 'next-card': {
      const delta = b.dataset.action === 'next-card' ? 1 : -1;
      if (step.activity === 'practice') {
        const order = formOrder(practice[s.kind]);
        const index = order.findIndex(([i, j]) => s.family === i && s.variant === j);
        [s.family, s.variant] = order[(index + delta + order.length) % order.length];
      } else {
        s.card = (s.card + delta + cards().length) % cards().length;
      }
      resetExercise();
      renderLesson();
      $('study-card').focus({ preventScroll: true });
      break;
    }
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
$('book-controls').onclick = (e) => {
  const chip = e.target.closest('button');
  if (!chip) return;
  if (chip.dataset.x !== undefined) {
    go(Number(chip.dataset.x));
    return;
  }
  if (chip.dataset.paramValue !== undefined) {
    pause();
    s.parameters[task().parameter] = Number(chip.dataset.paramValue);
    s.records = [];
    renderControls();
    renderRecords();
    renderStage();
    $('book-controls')
      .querySelector('[data-param-value="' + chip.dataset.paramValue + '"]')
      .focus({ preventScroll: true });
  }
};
$('book-controls').onchange = (e) => {
  if (e.target.id === 'sample-time' && e.target.value !== '') go(Number(e.target.value));
};

function pointerPosition(e) {
  const activeDrawing = textbook() ? bookDrawing : drawing;
  const p = activeDrawing.point(e),
    g = activeDrawing.geometry();
  let pos;
  if (grip === 'dial') {
    if (Math.hypot(p.x - g.cx, p.y - g.cy) < g.r * 0.17) return;
    let deg = wrap(Math.atan2(g.cy - p.y, p.x - g.cx) / RAD);
    const snap = Math.round(deg / 15) * 15;
    if (Math.abs(deg - snap) < 1.8) deg = snap;
    if (deg === 0 || deg === 360) deg = s.position - g.start > 180 ? 360 : 0;
    pos = g.start + deg;
  } else {
    pos = g.start + ((p.x - g.gx) / (g.right - g.gx)) * (g.end - g.start);
    // A saved dot can be selected even with a fingertip slightly off centre.
    const near = [...s.records, ...s.picks]
      .filter((t) => t >= g.start && t <= g.end)
      .sort((a, b) => Math.abs(a - pos) - Math.abs(b - pos))[0];
    if (near !== undefined && Math.abs(g.px(near) - p.x) < 7) pos = near;
    else if (!textbook() && Math.abs(pos - Math.round(pos / 15) * 15) < 1.6) pos = Math.round(pos / 15) * 15;
  }
  go(pos);
}
for (const svg of [$('drawing'), $('textbook-drawing')]) {
  svg.addEventListener('pointerdown', (e) => {
    if (grip || e.button !== 0) return;
    const target = e.target.closest('[data-textbook-x]');
    if (target) {
      go(Number(target.dataset.textbookX));
      e.preventDefault();
      return;
    }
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
  new ResizeObserver(() => {
    if (!svg.hasAttribute('hidden')) renderStage();
  }).observe(svg);
}
$('textbook-drawing').onkeydown = (e) => {
  const target = e.target.closest('[data-textbook-x]');
  if (target && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    go(Number(target.dataset.textbookX));
  }
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pause();
    renderStage();
  }
});
refresh();
