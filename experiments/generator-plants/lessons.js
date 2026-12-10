// The presets reproduce a comparison at the same angle, speed or circuit state.
const lessons = [
  {
    name: '感应条件',
    question: '摇柄在转，灯泡一定会亮吗？',
    body: '先闭合外电路摇一圈，再断开外电路，用接近的速度再摇一圈。分别看电压曲线、电流读数和灯丝。',
    answer:
      '闭合电路的一部分导体在磁场中做切割磁感线运动时，电路中会产生感应电流。断开外电路后，线圈转动仍能产生感应电压，外电路电流为零。停止转动后，感应电压也降为零。',
    cases: [
      ['闭路手摇', { drive: 'manual', closed: true }],
      ['开路手摇', { drive: 'manual', closed: false }],
    ],
  },
  {
    name: '一周四位置',
    question: '线圈转到哪里时电流最大？什么时候换向？',
    body: '在同一转速下，依次定格四个位置。观察 ab、cd 两条边相对磁场的运动方向，再看前方导线的电流点列。点击播放可以观察点列的移动方向。',
    answer:
      '从线圈平面垂直磁场的位置计角。0°、180° 时，两边瞬时运动方向平行于磁感线，感应电流为零；越过这两个位置，电流换向。90°、270° 时，两边垂直切割磁感线，电流大小最大、方向相反。一周内电流方向改变两次。',
    cases: [0, 90, 180, 270].map((angle) => [angle + '°', { angle, field: true }]),
  },
  {
    name: '快摇与反摇',
    question: '同在 90° 位置，改变转速或转向会怎样？',
    body: '保持磁极位置、线圈和外电路相同。比较慢转与快转的峰值，再比较同样快的正转与反转。',
    answer:
      '同一位置转得越快，切割磁感线越快，感应电压的绝对值越大。外电阻相同时，电流的绝对值也越大。转向改变，同一位置的电流方向相反。正反转都能使灯丝发热。',
    cases: [
      ['慢转 0.5×', { angle: 90, speed: 0.5 }],
      ['快转 2×', { angle: 90, speed: 2 }],
      ['反转 2×', { angle: 90, speed: 2, sign: -1 }],
    ],
  },
  {
    name: '磁场与转向',
    question: '只换磁极、只换转向、两者同时换，哪种情况下电流同向？',
    body: '固定在 90°，保持转速大小和外电路相同。观察 N、S 的位置、磁场箭头和电流点列的朝向。每次从“原来状态”出发比较。',
    answer:
      '只改变磁场方向，感应电流方向改变。只改变导体相对磁场的运动方向，感应电流方向也改变。两个方向都反过来时，同一位置的电流方向与原来相同。这里比较磁极放好之后的两种静态磁场。',
    cases: [
      ['原来状态', { angle: 90, field: true }],
      ['只换磁极', { angle: 90, field: true, flipped: true }],
      ['只换转向', { angle: 90, field: true, sign: -1 }],
      ['两者都换', { angle: 90, field: true, flipped: true, sign: -1 }],
    ],
  },
  {
    name: '能量与结构',
    question: '线圈一直旋转，为什么导线不会缠起来？',
    body: '沿线圈的一端找到一个滑环和一个固定电刷，再追踪另一端。比较发电机与电动机的能量输入、输出。',
    answer:
      '两个完整滑环彼此绝缘，各连线圈一端，各自与一个固定电刷接触。线圈每过半周，感应电压自行换向，滑环保持各端的连接。手向摇柄输入机械能，发电机将部分机械能转化为电能，灯泡再将电能转化为内能和光能。电动机则利用通电导体在磁场中受力，把电能转化为机械能。',
    cases: [
      ['看双滑环', { part: 'rings' }],
      ['看固定电刷', { part: 'brushes' }],
      ['看灯丝', { part: 'lamp' }],
    ],
  },
];

export function mountLessons(apply) {
  const tabs = document.getElementById('lesson-tabs'),
    actions = document.getElementById('lesson-actions'),
    answer = document.getElementById('lesson-answer');
  function show(index) {
    const lesson = lessons[index];
    for (const [i, b] of Array.from(tabs.children).entries())
      b.setAttribute('aria-pressed', String(i === index));
    document.getElementById('lesson-question').textContent = lesson.question;
    document.getElementById('lesson-body').textContent = lesson.body;
    answer.open = false;
    answer.querySelector('p').textContent = lesson.answer;
    actions.replaceChildren();
    for (const [name, preset] of lesson.cases) {
      const b = document.createElement('button');
      b.textContent = name;
      b.onclick = () => apply(preset);
      actions.append(b);
    }
  }
  lessons.forEach((lesson, index) => {
    const button = document.createElement('button');
    button.textContent = lesson.name;
    button.onclick = () => show(index);
    tabs.append(button);
  });
  show(0);
}
