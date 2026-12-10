(() => {
  "use strict";

  // The tip of the textbook's illustrated tester is the origin. Its metal clip
  // and neon tube retain their positions when the hand is scaled or mirrored.
  const bounds = {x: -8, y: -117, width: 332, height: 208};
  const points = {
    tip: {x: 0, y: 0},
    clip: {x: 154, y: -64},
    neon: {x: 95.5, y: -39}
  };
  function svg(live) {
    const litTube = live === true ? `
      <g transform="translate(95.5 -39) rotate(-22)">
        <ellipse rx="12" ry="4.4" fill="#fc6340" opacity=".55"/>
        <rect x="-9.8" y="-2.85" width="19.6" height="5.7" rx="2.65" fill="#ed442a"/>
        <path d="M-6.7 0h13.4" stroke="#ffcc85" stroke-width="2.4" stroke-linecap="round"/>
      </g>` : "";
    return `<g data-probe-neon="${live === true ? "on" : "off"}" pointer-events="none">
      <image href="assets/probe-grip.webp" x="-8" y="-117" width="332" height="208"/>
      ${litTube}
    </g>`;
  }
  window.HomeProbeArt = {
    bounds, points, svg,
    source: "assets/probe-textbook.webp",
    caption: "图 19.2-4　一种测电笔及其使用方法 · 第 135 页"
  };
})();
