import { solveExtra } from './extra-equilibrium.js';
import { solveTextbook } from './textbook-exercises.js';
import { criticalAngle } from './lessons.js';

import { rad, deg, sin, cos, tan, clamp, length, colors, format } from "./vector-math.js";
export { rad, deg, sin, cos, tan, clamp, length, colors, format };

function force(name, symbol, x, y, color) {
  return { name, symbol, x, y, color };
}
const weight = g => force('重力', 'G', 0, -g, colors.weight);
const normal = (x, y, name = '支持力', symbol = 'N') => force(name, symbol, x, y, colors.support);
const pull = (x, y, name = '拉力', symbol = 'T') => force(name, symbol, x, y, colors.pull);
const second = (x, y, name, symbol) => force(name, symbol, x, y, colors.other);
const friction = (x, y) => force('静摩擦力', 'f', x, y, colors.opposing);
const applied = (x, y) => force('手的力', 'F', x, y, colors.other);
const component = (x, y, label, symbol, color) => force(label, symbol, x, y, color);
const data = (name, value, unit = 'N') => ({ name, value, unit });

export function resultant(vectors) {
  return vectors.reduce((s, f) => ({ x: s.x + f.x, y: s.y + f.y }), { x: 0, y: 0 });
}

// Outputs use newtons and a common world frame (+x right, +y up).
// "forces" contains physical forces, "parts" contains equivalent vectors used by the construction.
export function solve(id, v, mode = 0, splitY = 6) {
  const s = { id, v, mode, forces: [], parts: [], graph: 'balance', note: '', readings: [], equilibrium: true };
  const c = cos(v), t = sin(v);
  let g, a, b;
  switch (id) {
    case 'monkey':
      s.forces = [pull(0, v, '树枝拉猴', 'T'), weight(v)];
      s.graph = mode ? 'pair' : 'free';
      if (mode) s.parts = [s.forces[0], second(0, -v, '猴拉树枝', 'T′')];
      s.note = mode ? '两个力分别画在猴子和树枝上，各有自己的受力物体。' : '树枝向上拉，地球向下拉，两根箭头等长。';
      break;
    case 'sofa':
      s.forces = [normal(0, 100), weight(100), applied(v, 0), friction(-v, 0)];
      s.graph = 'free';
      s.note = '竖直方向始终有 N = G = 100 N，图中用固定箭头表示地面的总支持力。'+(v >= 40 ? '推到 40 N 时，静摩擦力恰好达到上限。' : '水平方向的静摩擦力与推力等大反向。');
      break;
    case 'rampBody':
    case 'tiltLimit':
      g = 20;
      s.n = g * c; s.f = g * t;
      s.forces = [normal(-s.n * t, s.n * c), friction(s.f * c, s.f * t), weight(g)];
      s.graph = id === 'rampBody' ? 'free' : 'balance';
      s.readings = [data('静摩擦力 f', s.f), data('支持力 N', s.n), data('摩擦上限', 0.75 * s.n)];
      s.note = v >= criticalAngle - 1e-6 ? '刚要滑动。所需摩擦力恰好达到支持力的 0.75 倍。' : '沿坡 f = G sin θ，垂直坡面 N = G cos θ。';
      break;
    case 'stack':
      if (mode === 0) s.forces = [normal(0, 10, '下块托上块'), weight(10)];
      if (mode === 1) s.forces = [normal(0, 30, '地面支持力'), second(0, -10, '上块压力', 'P'), weight(20), applied(v, 0), friction(-v, 0)];
      if (mode === 2) s.forces = [normal(0, 30, '地面支持力'), weight(30), applied(v, 0), friction(-v, 0)];
      s.graph = mode === 1 ? 'balance' : 'free';
      s.note = ['上块与下块没有相对滑动趋势，块间摩擦力等于零。', '下块的竖直负载包含自己的重力和上块给它的压力。', '整体重 30 N。地面摩擦力与手的水平拉力抵消。'][mode];
      break;
    case 'rubber': {
      const k = v / (2 * cos(30));
      const restoring = force('橡皮条拉环', 'E', 0, -v, colors.opposing);
      s.parts = mode ? [pull(0, v, '单只测力计', 'F')] : [
        pull(-k * sin(30), k * cos(30), '左测力计', 'F₁'), second(k * sin(30), k * cos(30), '右测力计', 'F₂')];
      s.forces = [...s.parts, restoring]; s.graph = mode ? 'free' : 'sum';
      s.note = Math.abs(v - 10) < 0.055 ? '小环对准 O。两种拉法到达同一点时，合力均为 10 N。' : '目标 O 对应伸长 10 cm，当前与 O 相距 ' + format(Math.abs(10 - v)) + ' cm。';
      break;
    }
    case 'resultant':
      s.parts = [pull(10, 0, '固定拉力', 'F₁'), second(2 * c, 2 * t, '可转拉力', 'F₂')];
      s.forces = s.parts; s.equilibrium = false; s.graph = 'sum';
      s.note = '两个力大小固定，合力由平行四边形的对角线给出。';
      break;
    case 'bucket': {
      const T = 10 / cos(v / 2);
      s.forces = [pull(-T * sin(v / 2), 10, '左绳拉力', 'T₁'), second(T * sin(v / 2), 10, '右绳拉力', 'T₂'), weight(20)];
      s.parts = s.forces.slice(0, 2); s.graph = 'sum';
        s.note = '结论法：合力固定且两分力等大时，夹角越大，每个分力越大。这里每绳 T = 10 / cos(夹角的一半)。';
      break;
    }
    case 'split':
      a = mode ? 10 * sin(v) / sin(35 + v) : 0;
      s.left = mode ? { x: -a * sin(35), y: a * cos(35) } : { x: -v, y: splitY };
      s.parts = [pull(s.left.x, s.left.y, '第一分力', 'F₁'), second(-s.left.x, 10 - s.left.y, '第二分力', 'F₂')];
      s.forces = [force('原力', 'F', 0, 10, colors.sum)]; s.graph = 'split'; s.equilibrium = false;
      s.note = mode ? '左侧方向固定为偏离竖直 35°。两个方向都选定后，各分力唯一。' : '原力固定。改变中间点，两段箭头仍首尾相接到同一个终点。';
      break;
    case 'knownPart':
      s.parts = [pull(v, 0, '已知分力', 'F₁'), second(-v, -180, '待补分力', 'F₂')];
      s.forces = [force('原力', 'F', 0, -180, colors.sum)]; s.graph = 'split'; s.equilibrium = false;
      s.note = '另一分力的大小 = √(180² + 水平分力²)。';
      break;
    case 'gravitySplit':
      g = 20;
      s.forces = [weight(g)]; s.equilibrium = false; s.graph = 'split';
      s.parts = [pull(-g * t * c, -g * t * t, '沿坡分力', 'G∥'), second(g * c * t, -g * c * c, '垂直坡面', 'G⊥')];
      s.note = 'G∥ = G sin θ，G⊥ = G cos θ。合成后仍是 20 N 的竖直重力。';
      break;
    case 'tow':
      a = 100 * cos(v - 15); b = 100 * sin(v - 15);
      s.forces = [force('绳拉力', 'F', 100 * c, 100 * t, colors.sum)];
      s.parts = [pull(a * cos(15), a * sin(15), '沿坡分力', 'F∥'), second(-b * sin(15), b * cos(15), '离坡分力', 'F⊥')];
      s.graph = 'split'; s.equilibrium = false;
      s.note = '分解夹角 = ' + format(v) + '° − 15° = ' + format(v - 15) + '°。';
      break;
    case 'concurrent':
      s.graph = 'lines';
      if (mode === 1) s.forces = [second(0, -5, '悬物拉棒', 'F₁'), normal(0, 15, '支点托棒', 'F₂'), weight(10)];
      else if (mode === 2) s.forces = [pull(0, 5, '左绳拉棒', 'F₁'), second(0, 5, '右绳拉棒', 'F₂'), weight(10)];
      else s.forces = [pull(-4, 5, '左绳拉棒', 'F₁'), second(4, 5, '右绳拉棒', 'F₂'), weight(10)];
      s.note = mode === 1 || mode === 2 ? '三条竖直作用线位于不同位置，互相平行。' : '两斜绳和重力的作用线有共同的交点。';
      break;
    case 'uniform': {
      const N=5000*cos(30), f=.3*N, T=2500+f;
      s.forces = [pull(T*cos(30),T*sin(30),'沿坡拉力','F'), normal(-N*sin(30),N*cos(30)),
        force('滑动摩擦力','f',-f*cos(30),-f*sin(30),colors.opposing), weight(5000)];
      s.note='匀速上行，各力保持不变。沿坡拉力约 3.80 kN，向回拖或倒放，可重看上行时各位置的受力。';
      break;
    }
    case 'knot':
    case 'breakKnot': {
      const horizontal = id === 'knot' ? 40 * tan(v) : v;
      s.theta = deg(Math.atan(horizontal / 40));
      s.forces = [pull(-horizontal, 40, '斜绳拉力', 'T'), second(horizontal, 0, '横绳拉力', 'F'), force('下绳拉力', 'T₀', 0, -40, colors.weight)];
      if (mode === 1) {
        s.parts = [second(-horizontal, 0, '斜绳水平分力', 'Tₓ'), normal(0, 40, '斜绳竖直分力', 'Tᵧ')]; s.graph = 'split';
      }
      if(id==='knot'&&mode===2){
        s.note=v===0?'横绳拉力降为零。上下两个力各为 40 N，此时用二力平衡。':'遮住一根力，看另两根力之间的角。T / sin 90° = F / sin '+format(180-v)+'° = 40 N / sin '+format(90+v)+'°。';
        break;
      }
      s.note = id === 'breakKnot' && v >= 30 ? '断绳临界：斜绳 50 N，横绳 30 N，下绳 40 N。' : '斜绳的竖直分力是 40 N，横绳与斜绳的水平分力等大反向。';
      break;
    }
    case 'wallBall':
      g = 40; a = g * tan(v);
      s.forces = [normal(-a, g, '斜面推球', 'N坡'), second(a, 0, '挡板推球', 'N板'), weight(g)];
      if (mode === 0) {
        s.parts = [component(a, -g, '压向斜面的分力', 'G坡', colors.support), component(-a, 0, '压向挡板的分力', 'G板', colors.other)];
        s.graph = 'split';
      }
      s.note = '板给球的支持力与球给对应板的压力等大反向。';
      break;
    case 'wallNet':
      s.forces = [pull(6 * tan(v), 6, '悬绳拉力', 'T'), normal(-6 * tan(v), 0, '墙推球', 'N'), weight(6)];
      s.note = '网兜质量忽略。水平由墙来推，竖直由悬绳托住。';
      break;
    case 'connected':
      s.horizontal = 20 * tan(v);
      s.forces = [pull(-s.horizontal, mode ? 10 : 20, mode ? '中绳拉力' : '上绳拉力', mode ? 'T中' : 'T上'),
        second(s.horizontal, 0, '横绳拉力', 'T横'), weight(mode ? 10 : 20)];
      s.note = mode ? '只圈下球。中绳的竖直分力是一个球重，水平分力抵消横绳。' : '一起圈住两球和中绳，上绳的竖直分力托住两个球的总重。';
      break;
    case 'bracket':
      s.forces = [normal(-100 / tan(v), 100, '斜梁推力', 'R'), second(100 / tan(v), 0, '横梁拉力', 'T'), force('外机对连接点', 'P', 0, -100, colors.weight)];
      s.note = '每架承重 100 N。斜梁推力 R = 100 / sin θ，横梁拉力 T = 100 / tan θ。';
      break;
    case 'spaceLamp': {
      const horizontal = 10 * tan(v);
      s.tension = 10 / c;
      s.vectors3d = [0, 120, 240].map(angle => ({ x: horizontal * cos(angle), y: horizontal * sin(angle), z: 10 }));
      s.forces = mode ? [
        normal(0, 10, '第一绳竖直分力', 'T₁z'), pull(0, 10, '第二绳竖直分力', 'T₂z'),
        second(0, 10, '第三绳竖直分力', 'T₃z'), weight(30)] :
        s.vectors3d.map((f, i) => force(['第一绳','第二绳','第三绳'][i] + '水平分力', ['T₁h','T₂h','T₃h'][i], f.x, f.y, [colors.support, colors.pull, colors.other][i]));
      s.readings = [data('每绳拉力', s.tension), data('每绳水平分力', horizontal), data('每绳竖直分力', 10)];
      s.note = mode ? '三个竖直分力各为 10 N，合起来与 30 N 的重力平衡。' : '俯视时只画水平分力，三个方向相隔 120°，首尾相接后闭合。';
      break;
    }
    case 'movingRamp': {
      const slope = criticalAngle; s.theta = 45 - v;
      const T = 100 * sin(slope) / sin(slope + s.theta);
      const N = 100 * sin(s.theta) / sin(slope + s.theta);
      s.forces = [normal(N * sin(slope), N * cos(slope), '坡面推球', 'N'), pull(-T * sin(s.theta), T * cos(s.theta), '绳拉球', 'T'), weight(100)];
      s.note = v >= 45 ? '绳已竖直。T = 100 N，N = 0，球与坡面恰好无挤压。' : '重力固定。支持力方向固定，绳力方向随绳改变。';
      break;
    }
    case 'pulleyRod': {
      // OB = 1.6 m, OA = 2 m, G = 20 N. Similar triangles give R / OB = T / AB = G / OA.
      const dx = -1.6 * c, dy = 2 - 1.6 * t;
      s.forces = [normal(16 * c, 16 * t, '杆推球', 'R'), pull(10 * dx, 10 * dy, '绳拉球', 'T'), weight(20)];
      s.note = 'OB = 1.6 m，OA = 2 m，杆力恒为 16 N。当前 AB = ' + format(Math.hypot(dx, dy), 2) + ' m。换看拉绳的人：向左走时绳子向上提人的分力变小，地面对人的支持力增大。';
      break;
    }
    case 'vBoards': {
      s.leftAngle = mode ? 120 + Math.max(0, v - 30) : 180 - v;
      s.rightAngle = mode ? v : 60 - v;
      const L = s.leftAngle - 90, R = s.rightAngle + 90, det = sin(R - L);
      const nl = Math.max(0, -30 * cos(R) / det), nr = Math.max(0, 30 * cos(L) / det);
      s.forces = [normal(nl * cos(L), nl * sin(L), '左板推圆柱', 'N左'), second(nr * cos(R), nr * sin(R), '右板推圆柱', 'N右'), weight(30)];
      s.note = mode && v < 30 ? '先只转右板。左板支持力方向固定，右板支持力方向改变。' :
        '两板一起转，支持力夹角固定为 ' + format(R - L) + '°，力三角形的移动顶点沿圆弧变化。';
      break;
    }
    case 'springPair': {
      const tension=10/c;
      s.extension=tension/100;
      s.springLength=0.30+s.extension;
      s.forces=[pull(-tension*t,10,'左弹簧拉力','T左'),second(tension*t,10,'右弹簧拉力','T右'),weight(20)];
      s.readings=[data('单根弹力',tension),data('伸长量',s.extension*100,'cm'),data('当前长度',s.springLength*100,'cm')];
      s.note='弹簧原长 30 cm。尺上读当前长度，再减掉原长，就得到伸长量。';
      break;
    }
    case 'lamiRing': {
      const left=180-v,right=60-v;
      const leftT=10*sin(150-v)/sin(120),rightT=v===90?0:10*cos(v)/sin(120);
      s.forces=[pull(leftT*cos(left),leftT*sin(left),'左绳拉力','T左'),second(rightT*cos(right),rightT*sin(right),'右绳拉力','T右'),
        force('下绳拉力','T下',0,-10,colors.weight)];
      s.note=v===90?'右绳刚好卸载，左绳竖直，独自承担 10 N；此时按二力平衡判断。':
        '把三个力的尾端放在绳结上看夹角。左绳力配“右、下”两力的夹角，右绳力配“左、下”两力的夹角。';
      break;
    }
    case 'rampPush': {
      const slope=30,n=20*cos(slope)+v*sin(slope),f=10-v*cos(slope);
      s.slopeF=f;
      s.forces=mode?[normal(0,60,'地面支持力'),weight(60),applied(v,0),friction(-v,0)]:
        [normal(-n*sin(slope),n*cos(slope),'坡面支持力'),weight(20),applied(v,0),friction(f*cos(slope),f*sin(slope))];
      s.note=mode?'把箱、坡一起圈住，地面一直托住 60 N。手向右推多大，地面就向左抵住多大。':
        Math.abs(f)<0.01?'沿坡的推力分量恰好抵住重力分量，坡面摩擦力为零。':
        (f>0?'箱子有下滑趋势，摩擦沿坡向上。':'箱子有上滑趋势，摩擦沿坡向下。')+' 推力约为 11.55 N 时换向。';
      break;
    }
    case 'spaceSlope': {
      const G=10,c30=cos(30),s30=sin(30),N=G*c30,F=G*s30;
      // x runs across the slope, y is horizontal toward its high edge, z is vertically up.
      // Velocity is along the in-plane diagonal (+across, -upslope).
      s.vectors3d=[
        {symbol:'F',color:colors.other,x:F,y:0,z:0},
        {symbol:'G',color:colors.weight,x:0,y:0,z:-G},
        {symbol:'N',color:colors.support,x:0,y:-N*s30,z:N*c30},
        {symbol:'f',color:colors.opposing,x:-F,y:F*c30,z:F*s30}
      ];
      s.forces=mode?[normal(0,N,'支持力'),force('重力垂直坡面分量','G⊥',0,-N,colors.weight)]:
        [applied(F,0),force('重力沿坡分量','G∥',0,-F,colors.weight),force('滑动摩擦力','f',-F,F,colors.opposing)];
      s.readings=[data('横向拉力',F),data('坡面支持力',N),data('滑动摩擦力',F*Math.SQRT2)];
      s.note=mode?'沿垂直坡面的方向看：支持力与重力的垂直坡面分量等大反向，手的拉力和摩擦力在这个方向的分量为零。':
        '在坡面内看：手横拉、重力分量向坡底，二者的合力沿对角线；滑动摩擦力正好沿相反方向。';
      break;
    }
    case 'minPull': {
      const F = 3 / cos(v - criticalAngle);
      s.forces = [pull(-F * c, 5 - F * t, '悬绳拉力', 'T'), applied(F * c, F * t), weight(5)];
      s.graph = mode ? 'function' : 'balance';
      s.note = Math.abs(v - criticalAngle) < 0.12 ? '找到最小值。手力垂直于绳，F = 3 N。' : '转动手力，绳的方向固定。手力垂直于绳时最省力。';
      break;
    }
    default: if(!solveTextbook(s)&&!solveExtra(s))throw new Error('未知实验 ' + id);
  }
  if (!s.readings.length) {
    const list = s.graph === 'pair' || (!s.equilibrium && s.parts.length) ? s.parts : s.forces;
    s.readings = list.map(f => data(f.name, length(f)));
    if (!s.equilibrium || id === 'rubber' || id === 'bucket') {
      const value = length(resultant(s.parts));
      const label = s.graph === 'split' ? '原力' : id === 'rubber' ? '测力计合力' : id === 'bucket' ? '两绳合力' : '合力';
      s.readings.push(data(label, value));
    }
    if (id === 'stack' && mode === 0) s.readings.push(data('块间摩擦力', 0));
  }
  return s;
}
