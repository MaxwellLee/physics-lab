// Start the repository preview before running. Set PLAYWRIGHT_MODULE when
// Playwright is provided by an external runtime instead of local node_modules.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const base = process.env.HOME_CIRCUIT_URL || "http://127.0.0.1:8766/experiments/home-circuit/";
const file = new URL("../index.html", import.meta.url).href;
const output = resolve("outputs/home-circuit");
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" });
const errors = [];
function watch(page) {
  page.on("pageerror", error => errors.push(error.message));
  page.on("response", response => {
    if (response.status() >= 400) errors.push(response.url() + " " + response.status());
  });
  page.setDefaultTimeout(5000);
}
async function power(page, expected) {
  const actual = await page.locator("#watts").innerText();
  assert.equal(Number(actual.replace(/[\s,]/g, "")), expected, "工作总功率");
}
async function layout(page) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "视窗无溢出");
}
async function ready(page, url) {
  await page.goto(url);
  await page.locator("#explore").click();
  await page.locator("#drawing > svg").waitFor();
  await power(page, 3140);
  await layout(page);
}
async function shot(page, name) {
  await page.screenshot({ path: resolve(output, name + ".png"), fullPage: true });
}
async function textbooks(page) {
  await page.locator("#book").click();
  const tabs = page.locator(".ref-tabs button");
  const files = new Set();
  for (let i = 0; i < await tabs.count(); i++) {
    await tabs.nth(i).click();
    for (const img of await page.locator("#reference-body img").all()) {
      await img.evaluate(element => element.decode());
      files.add(await img.getAttribute("src"));
    }
  }
  assert.equal(files.size, 6, "全部教材图片可查看");
  await page.locator("#close-dialog").click();
  await page.locator("#assumptions").click();
  assert.ok(await page.locator("#reference").isVisible());
  await page.keyboard.press("Escape");
}
async function zoom(page) {
  const initial = await page.locator("#zoom").innerText();
  await page.locator("#larger").click();
  assert.ok(parseInt(await page.locator("#zoom").innerText()) > parseInt(initial));
  await page.locator("#smaller").click();
  assert.equal(await page.locator("#zoom").innerText(), initial);
  await page.locator("#fit").click();
  assert.ok(await page.locator("#drawing-scroll").evaluate(e => e.scrollWidth <= e.clientWidth + 1));
}
async function protectionGuide(page) {
  await page.locator("#build").click();
  const before = await page.locator("#build-watts").innerText();
  for (const [scene, branch] of [["overload", "socket"], ["leak", "socket"], ["short", "lighting"]]) {
    await page.locator("[data-protection-guide]:visible").click();
    const guide = page.getByRole("dialog", { name: "空气开关与漏电保护器" });
    assert.match(await guide.innerText(), /空调.*专用插座/);
    assert.equal(await guide.locator("tbody tr").count(), 3);
    assert.ok(await guide.evaluate(e => e.scrollWidth <= e.clientWidth + 1));
    await guide.locator(`[data-protection-scene="${scene}"]`).click();
    assert.equal(await page.locator("#scenario").inputValue(), scene);
    assert.match(await page.locator(`#switches [data-branch="${branch}"]`).innerText(), /跳闸/);
  }
  await page.locator("#build").click();
  assert.equal(await page.locator("#build-watts").innerText(), before);
  await page.locator("#explore").click();
  await page.locator("#scenario").selectOption("normal");
}
async function control(page) {
  const part = id => page.locator(`#drawing [data-part="${id}"]`);
  await part("switch1").click();
  await power(page, 3100);
  await part("fan").click();
  await power(page, 3040);
  await part("main").click();
  await power(page, 0);
  assert.equal(await page.locator("#volts").innerText(), "220");
  await part("main").click();
  await power(page, 3040);
  await page.locator("#reset").click();
  await power(page, 3140);
}
async function faults(page) {
  const scenes = [
    ["lamp-open", 3100, null],
    ["neutral-open", 3060, null],
    ["short", 3060, "lighting"],
    ["leak", 1280, "socket"],
    ["overload", 1280, "socket"],
  ];
  for (const [id, beforeRepair, tripped] of scenes) {
    await page.locator("#scenario").selectOption(id);
    await power(page, beforeRepair);
    if (id === "neutral-open") {
      await page.locator("#probe").click();
      for (const [point, live] of [["lighting-N", true], ["supply-N", false], ["supply-L", true]]) {
        await page.locator(`[data-probe="${point}"]`).click();
        const observed = await page.locator("#board-note, #detail-title, #detail-text").allTextContents();
        assert.match(observed.join(" "), live ? /氖管发光/ : /氖管不发光/);
      }
      await page.locator("#operate").click();
    }
    if (tripped) {
      await page.locator(`[data-part="${tripped}"]`).click();
      await power(page, beforeRepair);
    } else {
      await page.locator("#repair").click();
      assert.match(await page.locator("#feedback").innerText(), /先.*断开/);
      await page.locator('[data-part="lighting"]').click();
    }
    await page.locator("#repair").click();
    await power(page, tripped ? beforeRepair : 3060);
    await page.locator(`[data-part="${tripped || "lighting"}"]`).click();
    await power(page, 3140);
  }
}
async function probeGrip(page, capture = false) {
  await page.locator("#explore").click();
  await page.locator("#scenario").selectOption("neutral-open");
  await page.locator("#probe").click();
  await page.locator("#fit").click();
  await page.locator("#drawing svg").first().scrollIntoViewIfNeeded();
  // Touch actual stretches of conductor away from the preset round targets.
  for (const [x, y, live] of [[35,169,true], [35,189,false], [944,150,false], [944,230,true]]) {
    const pos = await page.locator("#drawing > svg").evaluate((svg, [x,y]) => {
      const screen = new DOMPoint(x,y).matrixTransform(svg.getScreenCTM());
      const hit = document.elementFromPoint(screen.x,screen.y);
      return {x:screen.x,y:screen.y,wire:hit?.dataset.testWire};
    }, [x,y]);
    assert.ok(pos.wire, `可直接点导线 ${x},${y}`);
    await page.mouse.click(pos.x,pos.y);
    const pen = page.locator("#drawing [data-held-probe]");
    assert.equal(await pen.getAttribute("data-held-probe"),live ? "lit" : "unlit");
    assert.equal(await pen.locator("[data-probe-neon]").getAttribute("data-probe-neon"),live ? "on" : "off");
    const tip = await pen.evaluate(el => {
      const at = new DOMPoint(0,0).matrixTransform(el.getScreenCTM());
      return {x:at.x,y:at.y};
    });
    assert.ok(Math.hypot(tip.x-pos.x,tip.y-pos.y) < 2, "教材电笔的金属尖落在导线上");
  }
  await page.locator('#drawing [data-probe="supply-L"]').focus();
  await page.keyboard.press("Enter");
  assert.match(await page.locator("#detail-title").innerText(), /进户相线/);
  if (capture) await page.locator("#drawing-scroll").screenshot({path:resolve(output,"probe-on-wire.png")});
  await page.locator("#probe-guide").click();
  const guide = page.getByRole("dialog",{name:"测电笔的握法与读数"});
  await guide.locator("img").evaluate(img => img.decode());
  assert.equal(await guide.locator("[data-probe-neon]").getAttribute("data-probe-neon"),"on");
  assert.match(await guide.innerText(), /手指按住金属笔卡/);
  if (capture) await guide.screenshot({path:resolve(output,"probe-grip-guide.png")});
  await page.keyboard.press("Escape");
  await page.locator("#lift-probe").click();
  assert.equal(await page.locator("#drawing [data-held-probe]").count(),0);
  await page.locator("#operate").click();
  await page.locator("#scenario").selectOption("normal");
}
async function challenges(page) {
  await page.locator("#challenge").click();
  const task = await page.locator("#task").boundingBox();
  const readings = await page.locator("#textbook-workspace .readings").boundingBox();
  assert.ok(task.y + task.height <= readings.y + 1, "桌面挑战位于实时读数上方");
  await shot(page, "challenge");
  const solved = new Set();
  for (let round = 0; round < 5; round++) {
    assert.equal(await page.locator("#repair").isVisible(), false);
    assert.equal(await page.locator("#scenario").isVisible(), false);
    const lighting = await page.locator('#switches [data-branch="lighting"]').innerText();
    const socket = await page.locator('#switches [data-branch="socket"]').innerText();
    const evidence = await page.locator("#task-text").innerText();
    const watts = Number((await page.locator("#watts").innerText()).replace(/,/g, ""));
    const id = lighting.includes("跳闸") ? "short" : socket.includes("跳闸")
      ? (/60\s*mA/.test(evidence) ? "leak" : "overload") : watts === 3100 ? "lamp-open" : "neutral-open";
    await page.locator("#answer").selectOption(id === "short" ? "leak" : "short");
    await page.locator("#check").click();
    assert.match(await page.locator("#feedback").innerText(), /不符/);
    await page.locator("#answer").selectOption(id);
    await page.locator("#check").click();
    assert.match(await page.locator("#task-title").innerText(), /判断正确/);
    solved.add(id);
    if (round < 4) await page.locator("#next").click();
  }
  assert.equal(solved.size, 5);
  await page.locator("#explore").click();
}
try {
  const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  watch(desktop);
  await ready(desktop, base);
  await shot(desktop, "desktop");
  const library = await desktop.locator("a.brand").getAttribute("href");
  const libraryResponse = await desktop.request.get(new URL(library, base).href);
  assert.ok(libraryResponse.ok(), "返回实验库的链接可访问");
  assert.match(await libraryResponse.text(), /href="[^"]*experiments\/home-circuit\/(?:index\.html)?"/, "实验库包含家庭电路入口");
  await control(desktop);
  await faults(desktop);
  await probeGrip(desktop,true);
  await challenges(desktop);
  await protectionGuide(desktop);
  await textbooks(desktop);
  await zoom(desktop);
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true
  });
  watch(mobile);
  const cdp = await mobile.context().newCDPSession(mobile);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false, latency: 160, downloadThroughput: 180000, uploadThroughput: 75000
  });
  await ready(mobile, base);
  await protectionGuide(mobile);
  await shot(mobile, "mobile");
  await control(mobile);
  await zoom(mobile);
  await probeGrip(mobile);
  await textbooks(mobile);
  await ready(desktop, file);
  await probeGrip(desktop);
  await textbooks(desktop);
  assert.deepEqual(errors, [], "页面无脚本或资源错误");
  console.log("通过画布操作、六种情境、排故保护、测电笔、五道挑战、教材图、缩放、桌面和手机启动、本地文件与实验库链接验证");
} finally {
  await browser.close();
}
