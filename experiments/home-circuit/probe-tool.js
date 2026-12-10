(() => {
  "use strict";

  const ns = "http://www.w3.org/2000/svg";
  let observer;
  let stopScroll;

  function disconnect() {
    observer?.disconnect();
    observer = null;
    stopScroll?.();
    stopScroll = null;
  }

  // Project a click in the enlarged hit area back onto the center of the wire.
  function contactOnWire(svg, path, event) {
    const local = new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse());
    const length = path.getTotalLength();
    if (!length) return path.getPointAtLength(0);
    const step = length / Math.max(1,Math.ceil(length / 8));
    function distance(s) {
      const p = path.getPointAtLength(s);
      return Math.hypot(p.x-local.x,p.y-local.y);
    }
    let best = 0, min = distance(0);
    for (let s = step; s < length + step / 2; s += step) {
      const d = distance(Math.min(s,length));
      if (d < min) { min = d; best = s; }
    }
    let a = Math.max(0,best-step), b = Math.min(length,best+step);
    for (let i=0;i<16;i++) {
      const left = a+(b-a)/3, right = b-(b-a)/3;
      if (distance(left) < distance(right)) b = right;
      else a = left;
    }
    return path.getPointAtLength((a+b)/2);
  }

  function mountPen(svg, contact, live) {
    const art = window.HomeProbeArt;
    const layer = document.createElementNS(ns,"g");
    layer.dataset.heldProbe = live ? "lit" : "unlit";
    layer.setAttribute("aria-hidden","true");
    layer.setAttribute("pointer-events","none");
    layer.innerHTML = art.svg(live);
    svg.append(layer);
    const scroller = svg.closest(".drawing-scroll");
    function position() {
      const matrix = svg.getScreenCTM();
      if (!matrix || !matrix.a) return;
      const tip = new DOMPoint(contact.x,contact.y).matrixTransform(matrix);
      const view = scroller.getBoundingClientRect();
      const box = art.bounds;
      const size = Math.min(204,view.width*0.36);
      const pixels = size/box.width;
      const place = (origin,low,high,start,span) => {
        const overflow = sign => {
          const p = origin + sign * pixels * start;
          const q = origin + sign * pixels * (start + span);
          return Math.max(0,low-Math.min(p,q)) + Math.max(0,Math.max(p,q)-high);
        };
        return overflow(1) <= overflow(-1) ? 1 : -1;
      };
      const sx = place(tip.x, view.left, view.right, box.x, box.width);
      const sy = place(tip.y, view.top, view.bottom, box.y, box.height);
      const scale = pixels/matrix.a;
      layer.setAttribute("transform",`translate(${contact.x} ${contact.y}) scale(${sx*scale} ${sy*scale})`);
    }
    position();
    observer = new MutationObserver(position);
    observer.observe(svg,{attributes:true,attributeFilter:["viewBox"]});
    scroller.addEventListener("scroll",position,{passive:true});
    stopScroll = () => scroller.removeEventListener("scroll",position);
  }

  function bind(svg, options, points) {
    disconnect();
    if (options.contact) mountPen(svg,options.contact,options.contact.live);
    function activate(event) {
      const dot = event.target.closest("[data-probe]");
      const wire = event.target.closest("[data-test-wire]");
      if (!dot && !wire) return;
      if (event.type === "keydown" && (!dot || !["Enter"," "].includes(event.key))) return;
      event.preventDefault();
      const id = dot ? dot.dataset.probe : wire.dataset.testWire;
      const point = dot && points.find(entry => entry[0] === id);
      const loc = point ? {x:point[1],y:point[2]} : contactOnWire(svg,wire,event);
      const container = svg.parentElement;
      options.onProbe(id,{x:loc.x,y:loc.y});
      if (event.type === "keydown") container.querySelector(`[data-probe="${id}"]`)?.focus({preventScroll:true});
    }
    svg.addEventListener("click",activate);
    svg.addEventListener("keydown",activate);
  }

  function closeup(live) {
    const art = window.HomeProbeArt;
    const b = art.bounds;
    return `<svg role="img" aria-label="手指接触笔卡、握住绝缘笔身的测电笔模型" viewBox="${b.x-3} ${b.y-3} ${b.width+6} ${b.height+6}">${art.svg(live)}</svg>`;
  }

  function gripGuide(live) {
    const art = window.HomeProbeArt;
    const {tip,neon,clip} = art.points;
    const label = (point, x, y, name) =>
      `<path d="M${point.x} ${point.y} L${x} ${y}" fill="none" stroke="#436076" stroke-width="1"/>
       <text x="${x}" y="${y + (y > point.y ? 15 : -6)}" text-anchor="middle" fill="#193448" font-size="13">${name}</text>`;
    return `<svg role="img" aria-label="正确握法，标出了金属笔卡、氖管和金属笔尖" viewBox="-24 -124 357 223">
      ${art.svg(live)}${label(tip,11,24,"金属笔尖")}${label(neon,93,5,"氖管")}${label(clip,103,-96,"金属笔卡")}
    </svg>`;
  }

  window.HomeProbeTool = {bind,disconnect,closeup,gripGuide};
})();
