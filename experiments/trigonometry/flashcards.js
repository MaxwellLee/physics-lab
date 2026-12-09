import { angleDegrees } from './model.js';
import { relatedExercises } from './study.js';

function button(action, text, attrs = '') {
  return '<button type="button" data-action="' + action + '" ' + attrs + '>' + text + '</button>';
}

function picker(id, title, items, selected) {
  const options = items.map(
    (name, i) => '<option value="' + i + '" ' + (i === selected ? 'selected' : '') + '>' + name + '</option>'
  );
  return (
    '<label class="practice-picker">' +
    title +
    '<select id="' +
    id +
    '">' +
    options.join('') +
    '</select></label>'
  );
}

function face(side, label, content, instruction, hidden) {
  return (
    '<span class="deck-face deck-' +
    side +
    '" aria-hidden="' +
    hidden +
    '"><span class="deck-type">' +
    label +
    '</span>' +
    '<span class="deck-content">' +
    content +
    '</span><span class="deck-cue">⤾ ' +
    instruction +
    '</span></span>'
  );
}

function card(state, label, question, answer) {
  return (
    '<button type="button" id="study-card" class="flashcard" data-action="flip" aria-pressed="' +
    state.flipped +
    '">' +
    '<span class="deck-rotor">' +
    face('front', '题目 · ' + label, question, '点卡片看答案', state.flipped) +
    face('back', '答案', answer, '点卡片回题面', !state.flipped) +
    '</span></button>'
  );
}

function turn(index, count, next = '下一张 →') {
  return (
    '<div class="deck-turn">' +
    button('prev-card', '← 上一张') +
    '<span aria-label="当前卡片">' +
    (index + 1) +
    ' / ' +
    count +
    '</span>' +
    button('next-card', next) +
    '</div>'
  );
}

export function renderFormulaDeck(s, cards) {
  const [title, prompt, hint, answer] = cards[s.card];
  return (
    '<h3 id="task-title">公式卡</h3>' +
    picker(
      'formula-picker',
      '选择公式',
      cards.map((c) => c[0]),
      s.card
    ) +
    card(s, title, prompt, answer) +
    turn(s.card, cards.length) +
    '<details class="deck-note"><summary>想不起来？看提示</summary><p>' +
    hint +
    '</p></details>' +
    (relatedExercises[title] ? button('related-exercise', '用这条公式做题', 'class="deck-link"') : '')
  );
}

export function formOrder(families) {
  return families.flatMap((family, i) => family.forms.map((_, j) => [i, j]));
}

function choices(action, items, selected) {
  return (
    '<div class="practice-choices">' +
    items
      .map(([name], i) =>
        button(action, name, 'data-index="' + i + '" aria-pressed="' + (i === selected) + '"')
      )
      .join('') +
    '</div>'
  );
}

export function renderPracticeDeck(s, families) {
  const family = families[s.family],
    form = family.forms[s.variant];
  const method = form.methods[s.method],
    result = form.answers[s.result];
  const correctAnswer = form.answers.find((option) => option[2])[0],
    correctMethod = form.methods.find((option) => option[2])[0];
  const order = formOrder(families),
    index = order.findIndex(([i, j]) => i === s.family && j === s.variant);
  const graph = form.probes
    ? '<div class="chips">' +
      form.probes
        .map((point, i) => button('probe', point.label, 'data-index="' + i + '" aria-pressed="false"'))
        .join('') +
      '</div><p id="probe-reading" class="method-feedback" role="status" hidden></p>'
    : button('locate-example', '在圆上看 ' + angleDegrees(form.angle));
  return (
    '<h3 id="task-title">题型卡</h3>' +
    picker(
      'practice-family',
      '选择题型',
      families.map((f) => f.title),
      s.family
    ) +
    card(
      s,
      (s.variant ? '变式' : '例题') + ' · ' + family.title,
      form.prompt,
      '<strong>' + correctAnswer + '</strong><span>' + correctMethod + '。</span>'
    ) +
    turn(index, order.length, s.variant ? '下一题型 →' : '下一张 · 变式 →') +
    '<div class="deck-followup" data-face-tools="back" ' +
    (s.flipped ? '' : 'hidden') +
    '>' +
    '<details class="deck-note"><summary>分步解法</summary><ol class="practice-solution">' +
    form.steps.map((t) => '<li>' + t + '</li>').join('') +
    '</ol></details>' +
    graph +
    '</div>' +
    '<div data-face-tools="front" ' +
    (s.flipped ? 'hidden' : '') +
    '>' +
    button(
      'quiz',
      s.quiz ? '收起自测' : '自测：选解法、算结果',
      'class="deck-link" aria-expanded="' + s.quiz + '"'
    ) +
    (s.quiz
      ? choices('method', form.methods, s.method) +
        '<p class="method-feedback" role="status">' +
        (method ? method[1] : '') +
        '</p>' +
        (method?.[2]
          ? choices('result', form.answers, s.result) +
            '<p class="feedback ' +
            (result?.[2] ? 'correct' : '') +
            '" role="status">' +
            (result ? result[1] : '') +
            '</p>'
          : '')
      : '') +
    '</div>'
  );
}

export function showCardSide(root, flipped) {
  const card = root.querySelector('#study-card');
  card.setAttribute('aria-pressed', String(flipped));
  card.querySelector('.deck-front').setAttribute('aria-hidden', String(flipped));
  card.querySelector('.deck-back').setAttribute('aria-hidden', String(!flipped));
  for (const tools of root.querySelectorAll('[data-face-tools]')) {
    tools.hidden = (tools.dataset.faceTools === 'back') !== flipped;
  }
}
