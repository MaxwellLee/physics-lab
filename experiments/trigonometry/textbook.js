import { nice } from './model.js';

const pi = Math.PI;
const original = { A: 1, omega: 1, phase: 0 };
const shifted = { ...original, phase: -pi / 6 };
const compressed = { ...shifted, omega: 3 };
const example = { ...compressed, A: 2 };

// Phase and x are in radians in section 5.6. For the spring, x is time in seconds.
export function waveValue(x, { A, omega, phase }) {
  const inner = omega * x + phase;
  const quarter = Math.round(inner / (pi / 2));
  // A selected landmark can differ from its exact multiple of π/2 by one rounding step.
  if (Math.abs(inner - quarter * (pi / 2)) <= 4 * Number.EPSILON * Math.max(1, Math.abs(inner))) {
    return [0, A, 0, -A][((quarter % 4) + 4) % 4];
  }
  return A * Math.sin(inner);
}

export function fivePoints({ A, omega, phase }) {
  return [0, A, 0, -A, 0].map((y, index) => {
    const inner = (index * pi) / 2;
    return { inner, x: (inner - phase) / omega, y };
  });
}

export function formatPi(x) {
  if (x === 0) return '0';
  for (let denominator = 1; denominator <= 72; denominator++) {
    const numerator = Math.round((Math.abs(x) / pi) * denominator);
    const fraction = (numerator * pi) / denominator;
    if (numerator && Math.abs(Math.abs(x) - fraction) < 1e-12) {
      const sign = x < 0 ? '−' : '';
      return sign + (numerator === 1 ? '' : numerator) + 'π' + (denominator === 1 ? '' : '/' + denominator);
    }
  }
  return nice(x, 3);
}

// Printed p. 242, table 5.7-1. Keep observations separate from the continuous model.
export const springSamples = [
  -20.0, -17.8, -10.1, 0.1, 10.3, 17.7, 20.0, 17.7, 10.3, 0.1, -10.1, -17.8, -20.0,
].map((observed, index) => ({ t: index / 20, observed }));
export const springModel = { A: 20, omega: (10 * pi) / 3, phase: -pi / 2 };

export const textbookCourse = {
  title: '正弦图像与应用',
  notes: [
    [
      '5.6　读懂三个字母',
      '教材第 236 页从 y=sin x 出发。先改 φ（初相），看曲线的起点。再改 ω，看一段波有多宽。最后改 A（振幅），看波峰离中线有多高。这里 A、ω 都取正数。',
    ],
    [
      '5.6　用五点法画简图',
      '第 237 页例 1 画 y=2 sin(3x−π/6)。把括号里的角记成 u。让 u 依次走过 0、π/2、π、3π/2、2π，每次先由 x=(u+π/6)/3 找横坐标，再由 y=2 sin u 找纵坐标。',
    ],
    [
      '5.7　用数据检验模型',
      '第 242 页表 5.7-1 每隔 0.05 秒记一次弹簧振子的位移。球在中线时位移为零。本实验规定向上为正。第 243 页的模型适用于 t≥0，实验图显示表中有观测的一次完整振动。',
    ],
  ],
  steps: [
    {
      scene: 'wave',
      parameter: 'phase',
      activity: 'textbook',
      start: 0,
      model: original,
      targetModel: shifted,
      title: '第一步　给起点挪个位',
      body: '翻到第 236–237 页。先找 y=sin x 从下往上穿过零线的点。它在 x=0。保持 A=1、ω=1，只把 φ 从 0 调成 −π/6。再找刚才那个过零点。',
      question: '变成 y=sin(x−π/6) 后，这个过零点移到了哪里？',
      choices: [
        ['右边的 x=π/6', '对。在 x=π/6 时，括号里才刚好是 0，所以整条波向右移了 π/6。', true],
        ['左边的 x=−π/6', '把 −π/6 填进 x−π/6，结果是 −π/3。想让括号等于 0，x 要取多少？'],
      ],
      hint: '遮住 sin，只看括号。解 x−π/6=0。',
    },
    {
      scene: 'wave',
      parameter: 'omega',
      activity: 'textbook',
      start: 0,
      model: shifted,
      targetModel: compressed,
      title: '第二步　把一段波压短',
      body: '保留 φ=−π/6 和 A=1，只把 ω 从 1 调到 3。眼睛盯住相邻的两个波峰。它们在横轴上相距多远？沿着曲线从一个峰看到下一个峰，波形就完整重复了一次。',
      question: '对于 y=sin(3x−π/6)，横坐标 x 增加多少就能完整重复一次？',
      choices: [
        ['6π', 'x 多走一小步，括号里的角就走三倍。一个来回所需的横向距离变短了。'],
        ['2π/3', '对。x 增加 2π/3，括号里的角恰好增加 2π。这个最短的重复长度叫周期 T。', true],
      ],
      hint: '让括号里的角走一圈。3×多少=2π？把每个横坐标都除以 3，第一个向上过零点也从 π/6 移到了 π/18。',
    },
    {
      scene: 'wave',
      parameter: 'A',
      activity: 'textbook',
      start: 0,
      model: compressed,
      targetModel: example,
      title: '第三步　把波峰拉高',
      body: '保持括号里的 3x−π/6，只把外面的 A 从 1 调到 2。找原先高度为 1 的波峰。它还在原来的横坐标上吗？再看看零线下面的波谷。',
      question: '调整后，波峰和波谷的纵坐标分别是多少？',
      choices: [
        ['2 和 −2', '对。圆上读到的最高和最低分别是 1 和 −1，乘 2 后就是 2 和 −2。', true],
        ['2 和 0', '看零线下面。负读数也会乘 2，例如 (−1)×2=−2。'],
      ],
      hint: '从中线量到波峰，距离是 2。从波谷量到波峰，距离是 4。前一个距离叫振幅。',
    },
    {
      scene: 'wave',
      parameter: 'points',
      activity: 'textbook',
      start: pi / 18,
      model: example,
      targetModel: example,
      title: '第四步　用五个点画一段波',
      body: '对照第 237 页表 5.6-1，画 y=2 sin(3x−π/6)。依次点“起点、波峰、过零、波谷、终点”，在纸上描出五个点，再用光滑曲线连起来。沿屏幕上的蓝线拖一拖，看看两个关键点之间的高度怎样变化。',
      question: '灯第一次到顶时，括号里的角是 π/2。你在纸上应描哪个点？',
      choices: [
        ['(π/2, 2)', 'π/2 是灯转到的角，也就是整个括号的值。图上横轴记的是 x。'],
        ['(2π/9, 2)', '对。3x−π/6=π/2，得到 3x=2π/3，x=2π/9。顶端的高度乘 2 得到 y=2。', true],
      ],
      hint: '先把 3x−π/6 写成 u。给 u 填五个熟悉的角，再逐个算 x=(u+π/6)/3。每两个相邻点的横坐标相差 π/6，恰好是周期的四分之一。',
    },
    {
      scene: 'spring',
      parameter: 'sample',
      activity: 'textbook',
      start: 0,
      model: springModel,
      targetModel: springModel,
      title: '第五步　用弹簧的读数验一验',
      body: '打开第 242 页表 5.7-1。先看 0、0.30、0.60 秒，球从 −20 mm 到 +20 mm 又回到 −20 mm。用振幅 20 mm、周期 0.60 s 建模。再选 0.20 秒，把公式算出的位移与教材读数比较。',
      question: '0.20 秒时模型预测 +10.0 mm。教材记录的球比预测位置高多少？',
      choices: [
        [
          '0.3 mm',
          '对。教材记了 +10.3 mm，比预测值高 10.3−10.0=0.3 mm。曲线给出预测，散点保留每次记录。',
          true,
        ],
        ['10.3 mm', '10.3 mm 是球相对中线的位移。要比较两个位置，还要减去预测的 10.0 mm。'],
      ],
      hint: '一圈 2π 用 0.60 秒，所以 ω=10π/3。开始时球在最低处，可取 φ=−π/2。把 t=0.20 代进 u=(10π/3)t−π/2，得到 π/6，位移就是 20 sin(π/6)。',
    },
  ],
};
