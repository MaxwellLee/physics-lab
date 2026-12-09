import { lessons, recallCards } from './lessons.js';

const extensions = [
  [
    '二倍角与降幂',
    '遇到 sin²x 或 cos²x，怎样换成一个二倍角？',
    '先写 cos 2x 的两种形式，再移项除以 2。',
    'sin²x=(1−cos 2x)/2，cos²x=(1+cos 2x)/2。由 sin 2x=2sin x cos x，还能把乘积 sin x cos x 写成 sin 2x/2。',
  ],
  [
    '辅助角与值域',
    '把 √3 sin x + cos x 合成一支正弦，再求最大值。',
    '展开 R sin(x+φ)，对比 sin x 和 cos x 前面的数。',
    'R=√(3+1)=2，cos φ=√3/2，sin φ=1/2，可取 φ=π/6。原式=2sin(x+π/6)。当 x 取遍实数，最大值为 2；有限区间还要检查能否到达波峰。',
  ],
  [
    '正弦、余弦的和差角公式',
    'sin 和 cos 的和角、差角，哪两处容易写错符号？',
    '先从 cos(α−β) 出发，令 β 变成 −β；cos 是偶函数，sin 是奇函数。',
    'sin(α±β)=sin α cos β ± cos α sin β。cos(α±β)=cos α cos β ∓ sin α sin β。成对的符号要同时取上或同时取下。',
  ],
  [
    '同角和与积',
    '知道 sin x + cos x，怎样得到 sin x cos x？',
    '把和平方，然后用勾股定理消去两个平方项。',
    '(sin x+cos x)²=1+2sin x cos x；(sin x−cos x)²=1−2sin x cos x。若要从平方还原到原式，还要由角的范围确定正负。',
  ],
  [
    '周期与平移',
    '对 y=A sin(ωx+φ)，怎样找到一周期的起点和长度？',
    '用 u=ωx+φ，把括号里的转角从 0 走到 2π。先解 u=0。',
    '取 A>0、ω>0，正弦和余弦的最小正周期是 2π/ω，起始相位为零的位置是 x=−φ/ω。正切的最小正周期是 π/ω。这里的角用弧度。',
  ],
  [
    '正切差角与倍角',
    'tan(α−β) 和 tan 2α 的分母分别怎样写？',
    '差角可把和角里的 β 换成 −β。倍角可把两个角都换成 α。',
    'tan(α−β)=(tan α−tan β)/(1+tan α tan β)。tan 2α=2tan α/(1−tan²α)。这些分式要求用到的正切有定义，且分母不为零。',
  ],
  [
    '正切的定义域与单调性',
    '怎样找 y=tan(2x−π/4) 的断点和递增区间？',
    '先用 u 表示括号内的角。u=π/2+kπ 时指针竖直，斜率没有定义。',
    '断点在 x=3π/8+kπ/2（k 为整数）。在每两个相邻断点之间，函数严格递增。任意跨过断点的区间都不能直接用这一条来比较大小。',
  ],
  [
    '诱导与象限',
    '转半圈，三把尺的读数各怎样变？',
    '把 (x,y) 变为 (−x,−y)。再看横坐标、纵坐标和它们的比。',
    'cos(π+θ)=−cos θ，sin(π+θ)=−sin θ，tan(π+θ)=tan θ（正切有定义时）。判断符号要看新角的终边。',
  ],
];

const bank = [...recallCards, ...extensions];
// Open the example or variant that actually uses this formula.
export const relatedExercises = {
  特殊角: ['sin', 1, 0],
  同角求值: ['sin', 0, 0],
  照镜子: ['cos', 0, 1],
  和差角: ['sin', 1, 1],
  倍角: ['cos', 1, 0],
  正切和角: ['tan', 1, 0],
  二倍角与降幂: ['cos', 1, 1],
  辅助角与值域: ['sin', 2, 0],
  '正弦、余弦的和差角公式': ['sin', 1, 0],
  周期与平移: ['cos', 2, 0],
  正切差角与倍角: ['tan', 1, 1],
  正切的定义域与单调性: ['tan', 2, 0],
  诱导与象限: ['cos', 0, 1],
};
// Lead with the selected ruler while leaving the full formula index accessible.
export const cardsByKind = Object.fromEntries(
  Object.entries({
    sin: [0, 1, 4, 5, 8, 9, 10, 11, 12, 2, 3, 7, 15, 6, 13, 14],
    cos: [2, 3, 10, 5, 8, 9, 11, 12, 1, 0, 4, 7, 15, 6, 13, 14],
    tan: [6, 13, 14, 1, 15, 2, 3, 4, 10, 5, 8, 9, 11, 12, 0, 7],
  }).map(([kind, order]) => [kind, order.map((i) => bank[i])])
);

const cosHunts = [
  { target: 0.5, expected: [60, 300], question: '0° ≤ θ < 360°，哪些角满足 cos θ = 1/2？' },
  { target: -0.5, expected: [120, 240], question: '0° ≤ θ < 360°，哪些角满足 cos θ = −1/2？' },
];
const tanHunts = [
  { target: 1, expected: [45, 225], question: '0° ≤ θ < 360°，哪些角满足 tan θ = 1？' },
  { target: -1, expected: [135, 315], question: '0° ≤ θ < 360°，哪些角满足 tan θ = −1？' },
];
const variants = {
  cos: [
    {
      title: '从折纸读出左右',
      question: '单位圆上，cos 30° 的读数是多少？',
      choices: [
        ['√3/2', '对。竖直边是 1/2，水平边由勾股定理得到 √3/2。', true],
        ['1/2', '这次要读水平边；1/2 是 30° 的竖直边。'],
      ],
    },
    {
      ...cosHunts[0],
      title: '同一横坐标，找全角',
      body: '在圆心右边半格处竖起一把尺，选出圆和这条竖线的两个交点。',
      hint: '沿竖线上下找。两个点的高低相反，但左右读数一样。',
    },
    {
      question: '关于竖直轴对折，余弦怎样变化？',
      choices: [
        ['变成相反数', '对，左右换了方向，cos(180°−θ)=−cos θ。', true],
        ['保持原值', '保留的是高度。这一次读的是左右。'],
      ],
    },
    {},
    {
      title: '用和角算余弦',
      body: '75° 可以拆成 45°+30°。先在纸上展开余弦和角公式，然后用圆上的读数核对结果。',
      question: 'cos 75° 的准确值是多少？',
      choices: [
        ['(√6−√2)/4', '对，cos45°cos30°−sin45°sin30°=(√6−√2)/4。', true],
        ['(√6+√2)/4', '余弦的和角公式中间取减号。观察 75° 的灯，它已经很靠近竖轴。'],
      ],
      hint: '先确定大小。cos 75° 比 cos 60° 更小。',
    },
    {
      ...cosHunts[1],
      title: '换到左边再找一次',
      body: '画出左半圆的负半格竖线。选中所有满足条件的位置，再检查。',
      hint: '横坐标为负，两个角的终边都在左半圆。',
    },
  ],
  tan: [
    {
      title: '折纸读斜率',
      question: '斜边长 1，30° 的灯高 1/2、向右 √3/2。tan 30° 等于多少？',
      choices: [
        ['√3/3', '对。(1/2) ÷ (√3/2)=√3/3。', true],
        ['√3', '分子放高度，分母放左右读数。'],
      ],
    },
    {
      ...tanHunts[0],
      title: '同一斜率，找全角',
      body: '从圆心画一条向右走一格、向上也走一格的直线。找出它与圆相交的两个方向。',
      hint: '直线有两头。指针转过半圈，所在直线不变。',
    },
    {
      question: '关于横轴翻折，原本向右上方的直线会怎样？',
      choices: [
        ['斜率变号', '对。横坐标保留，高度变号，正切也变号。', true],
        ['斜率相同', '看沿直线向右走时，原本往上爬，现在往哪里走？'],
      ],
    },
    {
      title: '知道两条边，读出斜率',
      question: '灯在左上，横坐标 −4/5，纵坐标 3/5。正切是多少？',
      choices: [
        ['−3/4', '对。正切是纵坐标除以横坐标。', true],
        ['−4/3', '这是横坐标除以纵坐标，把次序倒过来了。'],
      ],
      hint: '沿直线向右走一格，会向下走，所以先确定结果是负数。',
    },
    {
      title: '两次转动，合成斜率',
      body: '先转 45°，再转 30°。正切和角式中，分子是两个斜率的和，分母是 1 减去它们的积。',
      question: 'tan 75° 应该大于 1 还是小于 1？',
      choices: [
        ['大于 1', '对。tan 75°=(1+√3/3)/(1−√3/3)=2+√3。', true],
        ['小于 1', '在第一象限，75° 的直线比 45° 的更陡。'],
      ],
      hint: '把两次转角的正切值分别代入分子和分母，并检查分母是否等于 0。',
    },
    {
      ...tanHunts[1],
      title: '沿下降的直线找角',
      body: '沿目标直线向右走一格，高度降低一格。找出圆边上全部两个位置。',
      hint: '负斜率的直线穿过左上和右下两个象限。',
    },
  ],
};
const baseSteps = lessons[1].steps;
export const studySteps = Object.fromEntries(
  ['sin', 'cos', 'tan'].map((kind) => [
    kind,
    [
      ...baseSteps.map((step, i) => ({ ...step, ...variants[kind]?.[i], kind })),
      { title: '按题型练公式', activity: 'practice', start: 30, kind },
    ],
  ])
);
