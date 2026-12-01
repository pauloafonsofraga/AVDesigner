import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { cableTypeSelectionFixture } from "../fixtures/cable-type-selection.mjs";

const { chromium } = createRequire(import.meta.url)(process.env.AVDESIGNER_PLAYWRIGHT_PATH || "playwright");
const base = new URL(process.env.AVDESIGNER_BASE_URL || "http://127.0.0.1:8960");
assert.ok(["127.0.0.1", "localhost"].includes(base.hostname));
const browser = await chromium.launch({ headless: true, executablePath: process.env.AVDESIGNER_CHROME_PATH ||
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" });

try {
  const ctx = await browser.newContext({ viewport: { width: 2200, height: 1500 } });
  await ctx.route("**/*", route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
  await ctx.route("**/account-config.json", route => route.fulfill({ json: { configured: false } }));
  const page = await ctx.newPage(), errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(base.href);
  await page.waitForFunction(() => typeof activeEngineBridge === "function" && activeEngineBridge()?.ready && localUserSettingsLoaded);
  const toggle = page.locator("#objectSnappingToggle");
  if (await toggle.getAttribute("aria-pressed") !== "true") await toggle.click();

  const mouseAt = async (x, y) => page.mouse.move(...await page.evaluate(({ x, y }) => {
    const bridge = activeEngineBridge(), rect = bridge.canvas.getBoundingClientRect();
    const screen = bridge.worldToScreenPoint({ x, y });
    return [rect.x + screen.x, rect.y + screen.y];
  }, { x, y }));
  const preview = () => page.evaluate(() => {
    const bridge = activeEngineBridge(), drag = bridge.dragSession, device = bridge.scene.getDevice("source");
    const position = { x: device.x, y: device.y };
    return { position, offset: drag ? { x: drag.dx, y: drag.dy } : null, guides: drag?.snapGuides || null };
  });
  const near = (actual, expected) => assert.ok(Math.abs(actual - expected) <= 1, `expected ${actual} near ${expected}`);

  for (const { axis, source, target, center, acquire, far, fresh } of [
    { axis: "y", source: [0, 340], target: [420, 180], center: [-250, 400],
      acquire: [-185, -157], far: [-1140, 140], fresh: [10, 80] },
    { axis: "x", source: [10, 60], target: [330, -390], center: [340, 550],
      acquire: [317, 350], far: [540, 1080], fresh: [-90, 14] }
  ]) {
    const project = cableTypeSelectionFixture();
    project.connections = [];
    project.devices.forEach((device, i) => { [device.x, device.y] = [source, target][i]; });
    await page.locator("#fileInput").setInputFiles({
      name: "snap-rail.avd", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(project))
    });
    await page.waitForFunction(([x, y]) => {
      const bridge = activeEngineBridge(), device = bridge?.scene.getDevice("source");
      return bridge?.ready && device?.x === x && device.y === y;
    }, source);
    await page.evaluate(([x, y]) => activeEngineBridge().centerCameraAtWorldPoint({ x, y }, "snap-rail-smoke", { zoom: 0.65 }), center);
    const fixed = axis === "x" ? 0 : 1, free = 1 - fixed, freeAxis = fixed ? "x" : "y";
    const grab = [source[0] + 130, source[1] + 32];
    await mouseAt(...grab);
    await page.mouse.down();
    await mouseAt(grab[0] + acquire[0], grab[1] + acquire[1]);
    const acquired = await preview();
    assert.equal(acquired.guides?.[axis], target[fixed], JSON.stringify(acquired));
    await mouseAt(grab[0] + far[0], grab[1] + far[1]);
    const held = await preview();
    assert.deepEqual(held.position, { x: source[0], y: source[1] }, "drag preview is transient");
    assert.equal(held.offset[axis], target[fixed] - source[fixed]);
    assert.equal(held.guides?.[axis], target[fixed], "the guide survives outside the reference's snap range");
    near(held.offset[freeAxis], far[free]);
    await page.waitForFunction(() => activeEngineBridge().renderer.frameStats().snapGuides > 0);
    await page.mouse.up();
    const dropped = await preview();
    assert.equal(dropped.offset, null);
    assert.equal(dropped.guides, null);
    assert.equal(dropped.position[axis], target[fixed]);
    near(dropped.position[freeAxis], source[free] + far[free]);
    await page.waitForFunction(() => activeEngineBridge().renderer.frameStats().snapGuides === 0);

    const newGrab = [dropped.position.x + 130, dropped.position.y + 32];
    await mouseAt(...newGrab);
    await page.mouse.down();
    await mouseAt(newGrab[0] + fresh[0], newGrab[1] + fresh[1]);
    const next = await preview();
    assert.equal(next.guides, null);
    near(next.offset[axis], fresh[fixed]);
    await page.mouse.up();
    console.log(`PASS: ${axis === "y" ? "horizontal" : "vertical"} rail holds past the reference until mouse-up; next drag is free`);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
