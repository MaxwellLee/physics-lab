// Run with the repository preview running. PLAYWRIGHT_MODULE may point to a shared installation.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const url = process.env.HOME_CIRCUIT_URL || "http://127.0.0.1:8766/experiments/home-circuit/";
const fileURL = new URL("../index.html", import.meta.url).href;
const output = resolve("outputs/home-circuit");
const drawing = "#build-drawing > svg";
const device = "#build-drawing [data-device]";
const palette = type => `#build-palette [data-add="${type}"]`;
const errors = [];
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" });

function watch(page) {
  page.setDefaultTimeout(5000);
  page.on("pageerror", error => errors.push(error.message));
  page.on("requestfailed", request => errors.push(request.url() + " " + request.failure().errorText));
  page.on("response", response => {
    if (response.status() >= 400) errors.push(response.url() + " " + response.status());
  });
}
async function ready(page, address) {
  await page.goto(address);
  await page.locator(drawing).waitFor();
  assert.equal(await page.locator("#build").getAttribute("aria-pressed"), "true");
  assert.ok(await page.locator(palette("lamp")).isVisible());
  for (const kind of ["meter","breaker","rcd","earth","bus","junction","switch","outlet"]) {
    assert.equal(await page.locator(palette(kind)).count(),1,"元件库提供 "+kind);
  }
  assert.equal(await page.locator(device).count(), 5, "家庭示例含两盏并联灯和三台其他电器");
  await watts(page, 3140);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "无横向页面溢出");
}
async function watts(page, expected) {
  const value = Number((await page.locator("#build-watts").innerText()).replace(/[\s,]/g, ""));
  assert.equal(value, expected, "实时工作总功率");
  assert.equal(Number(await page.locator("#build-amps").innerText()), Number((expected / 220).toFixed(2)), "干路电流");
}
async function svgPoint(locator, x, y) {
  return locator.evaluate((el, [x, y]) => {
    const point = new DOMPoint(x, y).matrixTransform(el.getScreenCTM());
    return { x: point.x, y: point.y };
  }, [x, y]);
}
async function center(locator) {
  const box = await locator.boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}
async function mouseDrag(page, start, end) {
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 16 });
  await page.mouse.up();
}
async function touchDrag(cdp, start, end) {
  const send = (type, points) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });
  await send("touchStart", [{ ...start, id: 1 }]);
  for (let i = 1; i <= 12; i++) {
    await send("touchMove", [{
      x: start.x + (end.x - start.x) * i / 12,
      y: start.y + (end.y - start.y) * i / 12, id: 1
    }]);
  }
  await send("touchEnd", []);
}
function near(actual, expected, message) {
  assert.ok(Math.hypot(actual.x - expected.x, actual.y - expected.y) < 7, message + " " + JSON.stringify({actual,expected}));
}
async function shot(page, name) {
  await page.screenshot({ path: resolve(output, `builder-${name}.png`), fullPage: true });
}
const pin = (page,side,id,line) => page.locator(`#build-drawing [data-${side}="${id}:${line}"]`);
async function wire(page,source,target,line) {
  await pin(page,"out",source,line).click();
  await pin(page,"in",target,line).click();
}
async function disconnect(page,target,line) {
  await pin(page,"in",target,line).click();
  await page.locator("#build-unwire").click();
}
async function wheelAt(page, svg, x, y) {
  const point = await svgPoint(svg,x,y);
  await page.mouse.move(point.x,point.y);
  const before = await page.locator("#build-scale").innerText();
  const scrollY = await page.evaluate(() => window.scrollY);
  await page.mouse.wheel(0,-100);
  await page.waitForFunction(previous=>document.querySelector("#build-scale").value!==previous,before);
  assert.ok(parseFloat(await page.locator("#build-scale").innerText())>parseFloat(before));
  near(await svgPoint(svg,x,y),point,"滚轮缩放锁定鼠标下的世界坐标");
  assert.equal(await page.evaluate(() => window.scrollY),scrollY);
}
async function desktopFlow(page) {
  const svg = page.locator(drawing);
  await ready(page, url);
  await shot(page, "desktop");
  await page.locator("#build-template").selectOption("empty");
  await watts(page, 0);
  assert.equal(await page.locator(device).count(), 0);
  await mouseDrag(page, await center(page.locator(palette("lamp"))), await center(page.locator("#book")));
  assert.equal(await page.locator(device).count(), 0, "在画布外释放时取消添加");
  await wheelAt(page,svg,470,265);
  await page.locator("#build-fit").click();
  await page.locator("#build-larger").click();
  assert.equal((await page.locator("#build-scale").innerText()).trim(), "120%");
  await page.locator("#build-route").selectOption("none");
  const target = await svgPoint(svg, 400, 250);
  await mouseDrag(page, await center(page.locator(palette("lamp"))), target);
  const lamp = page.locator(device);
  assert.equal(await lamp.count(), 1, "一次拖入仅创建一台电器");
  const id = await lamp.getAttribute("data-device");
  near(await svgPoint(lamp, 0, 0), target, "电器落在释放位置");
  await watts(page, 0);

  await wire(page,"lighting",id,"L");
  await watts(page,0);
  await wire(page,"lighting",id,"N");
  await watts(page, 40);
  const cable = page.locator(`#build-drawing [data-cord="${id}"] path`).first();
  const initialPath = await cable.getAttribute("d");
  assert.equal(await page.locator("#build-connection").inputValue(), "lighting");
  const moved = await svgPoint(svg, 540, 310);
  await mouseDrag(page, await svgPoint(lamp, 0, 0), moved);
  near(await svgPoint(lamp, 0, 0), moved, "自由改变位置后坐标更新");
  assert.notEqual(await cable.getAttribute("d"), initialPath, "电器移动后电缆端点同步");
  await watts(page, 40);
  await page.locator("#build-undo").click();
  const restored = await svgPoint(svg, 400, 250);
  near(await svgPoint(lamp, 0, 0), restored, "撤销一次拖动");
  const moveHandle = page.locator(`#build-drawing [data-move="${id}"]`);
  await moveHandle.focus();
  await page.keyboard.press("ArrowRight");
  const currentPosition = await svgPoint(lamp, 0, 0);
  assert.ok(currentPosition.x > (await svgPoint(svg, 400, 250)).x + 3, "键盘移动所选电器");
  await page.locator("#build-fit").click();
  await disconnect(page,id,"L");
  await watts(page, 0);
  await page.locator("#build-connection").selectOption("socket");
  await watts(page, 40);
  await page.locator("#build-toggle").click();
  await watts(page, 0);
  await page.locator("#build-toggle").click();
  await page.locator("#build-connection").selectOption("lighting");
  await page.locator("#build-route").selectOption("socket");
  await page.locator(palette("kettle")).click();
  await watts(page, 1840);
  await page.locator(palette("kettle")).click();
  await watts(page, 40);
  assert.equal(await page.locator(device).count(), 3, "两个水壶各为独立实例");
  assert.match(await page.locator("#build-status").innerText(), /跳闸/);
  const socket = page.locator('#build-drawing [data-breaker="socket"]');
  const secondKettle = page.locator(device).last();
  await socket.click();
  await watts(page, 40);
  const kettleCenter = await svgPoint(secondKettle, 0, 0);
  await page.mouse.click(kettleCenter.x, kettleCenter.y);
  await page.locator("#build-delete").click();
  await watts(page, 40);
  await socket.click();
  await watts(page, 1840);
  const main = page.locator('#build-drawing [data-breaker="main"]');
  await main.click();
  await watts(page, 0);
  await main.click();
  await watts(page, 1840);
  for (const mode of ["#explore", "#challenge"]) {
    await page.locator(mode).click();
    assert.ok(await page.locator("#textbook-workspace").isVisible());
    await page.locator("#build").click();
    await watts(page, 1840);
  }
  await page.locator("#build-template").selectOption("home");
  await page.locator("#build-template").selectOption("empty");
  assert.equal(await page.locator(device).count(), 2);
  await watts(page, 1840);
  const positions = () => page.locator(device).evaluateAll(items =>
    items.map(item => [item.dataset.device, item.getAttribute("transform")]).sort());
  const wiring = () => page.locator("#build-drawing [data-cord] path").evaluateAll(paths =>
    paths.map(path => path.getAttribute("d")).sort());
  const beforeReset = { positions: await positions(), wiring: await wiring() };
  await page.locator("#build-reset").click();
  assert.equal(await page.locator(device).count(), 0);
  await watts(page, 0);
  await page.locator("#build-undo").click();
  assert.equal(await page.locator(device).count(), 2);
  assert.deepEqual(await positions(), beforeReset.positions, "撤销重置恢复设备实例及坐标");
  assert.deepEqual(await wiring(), beforeReset.wiring, "撤销重置恢复连接到各支路的电缆");
  await watts(page, 1840);
}

async function componentFlow(page) {
  await page.locator("#build-reset").click();
  await page.locator("#build-fit").click();
  const addAt = async (kind,branch,x,y) => {
    await page.locator("#build-route").selectOption(branch);
    const source = page.locator(palette(kind));
    await source.scrollIntoViewIfNeeded();
    const end = await svgPoint(page.locator(drawing),x,y);
    await mouseDrag(page,await center(source),end);
    return page.locator(device).last().getAttribute("data-device");
  };
  const select = async id => {
    await page.locator(`#build-drawing [data-move="${id}"]`).focus();
    await page.keyboard.press("Enter");
  };
  const sw = await addAt("switch","lighting",130,240);
  const lamp = await addAt("lamp","lighting",130,436);
  await wire(page,sw,lamp,"L");
  await watts(page,40);
  await select(sw);
  await page.locator("#build-toggle").click();
  await watts(page,0);
  await page.locator("#build-toggle").click();
  await watts(page,40);
  const outlet = await addAt("outlet","socket",400,238);
  const kettle = await addAt("kettle","none",400,436);
  for (const line of ["L","N","PE"]) await wire(page,outlet,kettle,line);
  await watts(page,1840);
  await disconnect(page,outlet,"PE");
  await watts(page,1840);
  await select(kettle);
  assert.match(await page.locator("#build-selection-state").innerText(), /保护|PE/);
  await disconnect(page,outlet,"N");
  await watts(page,40);
  await wire(page,"socket",outlet,"N");
  await watts(page,1840);
  const meter = await addAt("meter","socket",690,236);
  await wire(page,meter,outlet,"L");
  await wire(page,meter,outlet,"N");
  await select(meter);
  await page.locator("#build-test").click();
  assert.match(await page.locator("#build-selection-state").innerText(), /0\.030?/);
  const rcd = await addAt("rcd","ac",850,430);
  await select(rcd);
  await page.locator("#build-test").click();
  assert.match(await page.locator("#build-note").innerText(), /试验|跳闸/);
}
async function expandedWorkspace(page) {
  await page.locator("#build-reset").click();
  await page.locator("#build-fit").click();
  for (let i=0; i<3; i++) await page.locator("#build-smaller").click();
  await page.locator("#build-route").selectOption("lighting");
  const svg = page.locator(drawing);
  const lamp = page.locator(palette("lamp"));
  await lamp.scrollIntoViewIfNeeded();
  const corner = await svgPoint(svg,-460,-210);
  await mouseDrag(page,await center(lamp),corner);
  const first = page.locator(device).first();
  near(await svgPoint(first,0,0),corner,"原图左上方可以落下新元件");
  const below = await svgPoint(svg,1350,730);
  await mouseDrag(page,corner,below);
  near(await svgPoint(first,0,0),below,"元件在原图右下方仍跟随鼠标");
  await mouseDrag(page,await center(lamp),corner);
  await watts(page,80);
  const blank = await svgPoint(svg,-250,650);
  await mouseDrag(page,blank,{x:blank.x+65,y:blank.y+30});
  near(await svgPoint(svg,-250,650),{x:blank.x+65,y:blank.y+30},"拖动空白区域平移扩展画布");
  const afterPan = await svgPoint(svg,-600,500);
  await mouseDrag(page,await center(lamp),afterPan);
  near(await svgPoint(page.locator(device).last(),0,0),afterPan,"平移后仍按释放位置放置");
  await watts(page,120);
  await page.locator("#build-fit").click();
  const containsCircuit = await svg.evaluate(el => {
    const frame = el.viewBox.baseVal, content = el.querySelector("[data-workspace-content]").getBBox();
    const grid = el.querySelector("[data-workspace-grid]").getBBox();
    return content.x >= frame.x && content.y >= frame.y &&
      content.x+content.width <= frame.x+frame.width && content.y+content.height <= frame.y+frame.height &&
      Math.abs(grid.x-frame.x)<0.1 && Math.abs(grid.y-frame.y)<0.1 &&
      Math.abs(grid.width-frame.width)<0.1 && Math.abs(grid.height-frame.height)<0.1;
  });
  assert.ok(containsCircuit,"适配显示固定配电板、远处元件、导线及完整画布网格");
}

async function mobileFlow() {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  watch(page);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false, latency: 120, downloadThroughput: 160000, uploadThroughput: 80000
  });
  await ready(page, url);
  await shot(page, "mobile");
  await page.locator("#build-template").selectOption("empty");
  const svg = page.locator(drawing);
  const scroll = page.locator("#build-scroll");
  await scroll.scrollIntoViewIfNeeded();
  const board = await scroll.boundingBox();
  const swipeY = board.y + board.height - 16;
  await touchDrag(cdp, {x: board.x + board.width - 42, y: swipeY}, {x: board.x + 46, y: swipeY});
  await page.waitForFunction(() => document.getElementById("build-scroll").scrollLeft > 10);
  assert.equal((await page.locator("#build-scale").innerText()).trim(), "100%");
  await page.locator(palette("fan")).tap();
  const first = page.locator(device);
  await first.scrollIntoViewIfNeeded();
  const start = await svgPoint(first, 0, 0);
  const bounds = await scroll.boundingBox();
  const shift = start.x < bounds.x + bounds.width / 2 ? 42 : -42;
  const defaultZoomEnd = {x: start.x + shift, y: start.y - 12};
  await touchDrag(cdp, start, defaultZoomEnd);
  near(await svgPoint(first, 0, 0), defaultZoomEnd, "100% 缩放的手机内拖");
  await page.locator("#build-delete").tap();
  assert.equal(await page.locator(device).count(), 0);
  await page.locator("#build-fit").tap();
  await page.locator(palette("fan")).scrollIntoViewIfNeeded();
  // After using the inspector the page can still be scrolled below the workbench.
  // Bring the fitted board and the palette underneath it into the same viewport.
  await scroll.evaluate(el => el.scrollIntoView({block:"start"}));
  const destination = await svgPoint(svg, 370, 270);
  const from = await center(page.locator(palette("fan")));
  for (const [label,point] of [["元件库",from],["放置位置",destination]]) {
    assert.ok(point.x >= 0 && point.x < 390 && point.y >= 0 && point.y < 844,
      label + " 位于手机视口内 " + JSON.stringify(point));
  }
  await touchDrag(cdp, from, destination);
  const fan = page.locator(device);
  assert.equal(await fan.count(), 1, "触摸从库拖入");
  near(await svgPoint(fan, 0, 0), await svgPoint(svg,370,270), "手机拖放定位");
  near(await svgPoint(fan, 0, 0), destination, "放置后画布保持在手指松开时的位置");
  await watts(page, 60);
  const end = await svgPoint(svg, 650, 375);
  await touchDrag(cdp, await svgPoint(fan, 0, 0), end);
  near(await svgPoint(fan, 0, 0), end, "手指在画布内自由移动");
  await page.locator(palette("fan")).tap();
  assert.equal(await page.locator(device).count(), 2);
  await watts(page, 120);
  await page.locator("#build-smaller").tap();
  const outside = await svgPoint(svg,1050,550);
  const last = page.locator(device).last();
  await touchDrag(cdp,await svgPoint(last,0,0),outside);
  near(await svgPoint(last,0,0),outside,"手机在原画布范围外拖动");
}
try {
  const desktop = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  watch(desktop);
  await desktopFlow(desktop);
  await componentFlow(desktop);
  await expandedWorkspace(desktop);
  await mobileFlow();
  await ready(desktop, fileURL);
  await desktop.locator("#build-template").selectOption("empty");
  await desktop.locator(palette("lamp")).click();
  await watts(desktop, 40);
  assert.deepEqual(errors, [], "打开、拖动与模式切换期间无脚本或资源错误");
  console.log("桌面和触摸拖放、接线、重复添加、开关、保护、删除、撤销、模板及模式保留、离线入口已通过。");
} finally {
  await browser.close();
}
