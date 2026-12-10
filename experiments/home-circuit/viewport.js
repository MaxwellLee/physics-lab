(() => {
  "use strict";

  // Keep the camera separate from the circuit SVG, which is redrawn after a switch or wire changes.
  function attach({scroll, drawing, smaller, larger, fit, scale, hint}) {
    let svg, world, grid, pan, width = 0, zoom = 1, fitWidth = false;
    let x = 0, y = 0;
    let minimum = 0.35;
    const maximum = 4;

    function paint() {
      if (!svg || !width) return;
      const base = Math.max(width, 620);
      const paper = fitWidth ? width : base;
      const factor = paper / (base * zoom);
      drawing.style.minWidth = "0";
      drawing.style.width = paper + "px";
      const w = world.width * factor, h = world.height * factor;
      svg.setAttribute("viewBox", [x, y, w, h].join(" "));
      if (grid) {
        grid.setAttribute("x",x);
        grid.setAttribute("y",y);
        grid.setAttribute("width",w);
        grid.setAttribute("height",h);
      }
      scale.value = Math.round(zoom * 100) + "%";
      smaller.disabled = zoom <= minimum;
      larger.disabled = zoom >= maximum;
      if (hint) hint.hidden = scroll.scrollWidth <= width + 1;
    }

    function refresh() {
      const next = drawing.querySelector("svg");
      if (!next || !scroll.clientWidth) return;
      if (next !== svg) {
        svg = next;
        const box = svg.viewBox.baseVal;
        world = {width: box.width, height: box.height};
        grid = svg.querySelector("[data-workspace-grid]");
      }
      width = scroll.clientWidth;
      paint();
    }

    function worldPoint(clientX, clientY) {
      return new DOMPoint(clientX, clientY).matrixTransform(svg.getScreenCTM().inverse());
    }

    function zoomAt(value, clientX, clientY) {
      if (!svg) return;
      const rect = scroll.getBoundingClientRect();
      const next = Math.max(minimum, Math.min(maximum, value));
      const anchor = worldPoint(clientX ?? rect.left + rect.width/2, clientY ?? rect.top + rect.height/2);
      x = anchor.x - (anchor.x - x) * zoom/next;
      y = anchor.y - (anchor.y - y) * zoom/next;
      zoom = next;
      paint();
    }

    scroll.addEventListener("wheel", e => {
      if (!svg || !e.deltaY) return;
      e.preventDefault();
      const units = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? scroll.clientHeight : 1;
      const delta = Math.max(-240, Math.min(240, e.deltaY * units));
      zoomAt(zoom * Math.exp(-delta * 0.0016), e.clientX, e.clientY);
    }, {passive:false});
    smaller.onclick = () => zoomAt(zoom - 0.2);
    larger.onclick = () => zoomAt(zoom + 0.2);
    fit.onclick = () => {
      if (!svg || !width) return;
      fitWidth = true;
      const bounds = svg.querySelector("[data-workspace-content]")?.getBBox();
      // Retain the example framing and include new parts and their wires outside it.
      const left = bounds && bounds.x < 0 ? bounds.x-20 : 0;
      const top = bounds && bounds.y < 0 ? bounds.y-20 : 0;
      const right = bounds && bounds.x + bounds.width > world.width ? bounds.x + bounds.width+20 : world.width;
      const bottom = bounds && bounds.y + bounds.height > world.height ? bounds.y + bounds.height+20 : world.height;
      const factor = Math.max((right-left)/world.width,(bottom-top)/world.height);
      zoom = width / Math.max(width,620) / factor;
      minimum = Math.min(0.35,zoom);
      x = (left + right - world.width*factor)/2;
      y = (top + bottom - world.height*factor)/2;
      scroll.scrollLeft = scroll.scrollTop = 0;
      paint();
    };
    const onControl = el => el.closest('[role="button"],[data-part],[data-probe],[data-wire]');
    function nativeTouchScroll() {
      return !fitWidth && zoom === 1 && width < 620 && !x && !y;
    }
    scroll.addEventListener("pointerdown", e => {
      if (!svg || e.button !== 0 || !e.isPrimary || onControl(e.target)) return;
      if (e.pointerType === "touch" && nativeTouchScroll()) return;
      pan = {id:e.pointerId, cx:e.clientX, cy:e.clientY, x, y, units:1/svg.getScreenCTM().a};
      scroll.setPointerCapture(e.pointerId);
    });
    scroll.addEventListener("touchstart", e => {
      if (e.cancelable && !nativeTouchScroll() && !onControl(e.target)) e.preventDefault();
    }, {passive:false});
    scroll.addEventListener("pointermove", e => {
      if (!pan || pan.id !== e.pointerId) return;
      x = pan.x - (e.clientX-pan.cx) * pan.units;
      y = pan.y - (e.clientY-pan.cy) * pan.units;
      paint();
    });
    scroll.addEventListener("lostpointercapture", e => {
      if (pan?.id === e.pointerId) pan = null;
    });
    new ResizeObserver(() => { if (scroll.clientWidth !== width) refresh(); }).observe(scroll);
    function revealPoint(point) {
      if (!svg) return;
      const rect = scroll.getBoundingClientRect();
      const location = new DOMPoint(point.x,point.y);
      let position = location.matrixTransform(svg.getScreenCTM());
      if ((position.x < rect.left+24 || position.x > rect.right-24) && scroll.scrollWidth > scroll.clientWidth) {
        scroll.scrollLeft += position.x - rect.left - rect.width/2;
        position = location.matrixTransform(svg.getScreenCTM());
      }
      const center = worldPoint(rect.left+rect.width/2,rect.top+rect.height/2);
      if (position.x < rect.left+24 || position.x > rect.right-24) x += point.x-center.x;
      if (position.y < rect.top+24 || position.y > rect.bottom-24) y += point.y-center.y;
      paint();
    }
    function visibleBounds() {
      const rect = scroll.getBoundingClientRect();
      const start = worldPoint(rect.left,rect.top), end = worldPoint(rect.right,rect.bottom);
      return {left:start.x,top:start.y,right:end.x,bottom:end.y};
    }
    return {refresh,revealPoint,visibleBounds};
  }
  window.HomeViewport = {attach};
})();
