import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cableCaptionFixture } from "../fixtures/cable-captions.mjs";

const { chromium } = createRequire(import.meta.url)(process.env.AVDESIGNER_PLAYWRIGHT_PATH || "playwright");
const browser = await chromium.launch({ headless: true,
  ...(process.env.AVDESIGNER_CHROME_PATH ? { executablePath: process.env.AVDESIGNER_CHROME_PATH } : {}) });
const base = process.env.AVDESIGNER_BASE_URL || "http://127.0.0.1:8768";
const directory = mkdtempSync(join(tmpdir(), "avd-cable-captions-")), checks = [], errors = [];
const normal = "E2 Main to Projector Left - 25 m";
const highlighted = "E2 Main - HDMI OUT 1 to Projector Left - HDMI IN - 25 m";
function observe(page) {
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
}
async function record(page, output = false) {
  await page.evaluate(output => {
    window.captionHost = output ? outputViewer : activeEngineBridge();
    const ctx = captionHost.renderer.labelContext, fill = ctx.fillText, clear = ctx.clearRect;
    window.cableCaptions = [];
    ctx.fillText = function(text, ...args) {
      if (this.strokeStyle.replaceAll(" ", "") === "rgba(0,0,0,0.82)") cableCaptions.push(text);
      return fill.call(this, text, ...args);
    };
    ctx.clearRect = function(...args) { cableCaptions = []; return clear.apply(this, args); };
    if (output) captionHost.fit(); else captionHost.fitToView();
  }, output);
}
async function rendered(page, text, present = true) {
  try { await page.waitForFunction(({ text, present }) => cableCaptions.includes(text) === present, { text, present }); }
  catch (error) {
    console.error(JSON.stringify({ text, present, errors, state: await page.evaluate(() => ({ captions: cableCaptions,
      hover: captionHost.hoveredWireId, selected: [...captionHost.scene.selectedIds], camera: captionHost.camera })) }));
    throw error;
  }
}
async function point(page, id, node = false) {
  return page.evaluate(({ id, node }) => {
    const h = captionHost, rect = h.canvas.getBoundingClientRect(), d = h.scene.getDevice(id);
    const points = node ? [] : h.scene.wireRenderPolyline(h.scene.getWire(id));
    const p = node ? { x: d.x + d.width / 2, y: d.y + d.height / 2 } : points[Math.floor(points.length / 2)];
    return { x: rect.x + (p.x - h.camera.x) * h.camera.zoom, y: rect.y + (p.y - h.camera.y) * h.camera.zoom };
  }, { id, node });
}
async function leaveCable(page, output) {
  // The editor retains its last hover outside the canvas; leave the item via
  // empty canvas. The read-only viewer explicitly clears on pointerleave.
  if (!output) {
    const rect = await page.evaluate(() => { const r = captionHost.canvas.getBoundingClientRect(); return { x: r.x, y: r.y }; });
    await page.mouse.move(rect.x + 10, rect.y + 10);
  }
  await page.mouse.move(5, 5);
}
async function interactions(page, output = false, renamed = false, portal = "Camera Main - SDI OUT 1 to Stage Screen - SDI IN") {
  const plain = renamed ? normal.replace("E2 Main", "E2 Backup") : normal;
  const full = renamed ? highlighted.replace("E2 Main", "E2 Backup").replace("HDMI OUT 1", "Program Out") : highlighted;
  await record(page, output); await leaveCable(page, output); await rendered(page, plain);
  const p = await point(page, "direct");
  await page.mouse.move(p.x, p.y); await rendered(page, full); await rendered(page, plain, false);
  await page.screenshot({ path: join(directory, `${output ? "offline" : "live"}-hover.png`) });
  await page.mouse.click(p.x, p.y); await leaveCable(page, output); await rendered(page, full);
  await page.keyboard.press("Escape"); await rendered(page, plain); await rendered(page, full, false);
  checks.push(`${output ? "offline HTML" : "live Engine"}: native hover, select, leave and Escape produce exact captions`);
  const jump = await point(page, "strict-a", true);
  await rendered(page, portal, false);
  await page.mouse.move(jump.x, jump.y); await rendered(page, portal);
  await page.screenshot({ path: join(directory, `${output ? "offline" : "live"}-jump.png`) });
  await leaveCable(page, output); await rendered(page, portal, false);
  await rendered(page, "Camera Main to Stage Screen - 10 m", false);
  await rendered(page, "Camera Main to Stage Screen - 15 ft", false);
  checks.push(`${output ? "offline HTML" : "live Engine"}: Jump portal caption is transient and physical legs have no captions`);
}
try {
  const context = await browser.newContext({ viewport: { width: 1800, height: 1250 } });
  await context.addInitScript(() => { window.showSaveFilePicker = undefined; window.print = () => {}; });
  const page = await context.newPage(); observe(page); await page.goto(base);
  await page.waitForFunction(() => activeEngineBridge()?.ready && localUserSettingsLoaded);
  await page.evaluate(project => restoreSnapshot(project), cableCaptionFixture());
  await page.waitForFunction(() => engineOutputSceneModule && reportCableScheduleModule);
  const report = await page.evaluate(() => buildCanonicalOutputSnapshot().reportData);
  assert.equal(report.summary.find(row => row.label === "Cables")?.value, 3);
  assert.equal(report.cableRows.reduce((count, row) => count + row.quantity, 0), 3);
  checks.push("project report and output snapshot count two paired Jump paths plus one direct wire as three logical cables");
  await interactions(page);

  const coveredProject = cableCaptionFixture();
  const cableCenter = await page.evaluate(() => {
    const scene = activeEngineBridge().scene, points = scene.wireRenderPolyline(scene.getWire("direct"));
    return points[Math.floor(points.length / 2)];
  });
  const blocker = structuredClone(coveredProject.devices.find(device => device.instanceId === "direct-source"));
  Object.assign(blocker, { instanceId: "caption-blocker", name: "Caption Blocker", x: cableCenter.x - 80, y: cableCenter.y - 380 });
  coveredProject.devices.push(blocker);
  await page.evaluate(project => restoreSnapshot(project), coveredProject);
  await page.evaluate(center => activeEngineBridge().centerCameraAtWorldPoint(center, "covered-cable-caption", { zoom: 0.75 }), cableCenter);
  await leaveCable(page, false);
  await rendered(page, normal);
  const start = await point(page, "caption-blocker", true);
  const covered = await point(page, "direct");
  const grabOffset = 30; // Grab within the body, away from the cable hit target.
  await page.mouse.move(start.x, start.y - grabOffset);
  await page.mouse.down();
  await page.mouse.move(covered.x, covered.y - grabOffset, { steps: 12 });
  await page.waitForFunction(() => captionHost.dragSession?.selectedIds.includes("caption-blocker"));
  await rendered(page, normal, false);
  await page.mouse.up();
  await rendered(page, normal, false);
  const dropped = await point(page, "caption-blocker", true);
  await page.mouse.move(dropped.x, dropped.y - grabOffset);
  await page.mouse.down();
  await page.mouse.move(start.x, start.y - grabOffset, { steps: 12 });
  await page.waitForFunction(() => captionHost.dragSession?.selectedIds.includes("caption-blocker"));
  await page.mouse.up();
  await rendered(page, normal);
  checks.push("dragging a device over the cable hides its caption and moving it away restores it");
  await page.evaluate(project => restoreSnapshot(project), cableCaptionFixture());
  await page.evaluate(() => activeEngineBridge().fitToView());

  await page.evaluate(() => {
    const bridge = activeEngineBridge();
    bridge.scene.selectWireOnly("physical-1");
    bridge.updateSelectionHud();
  });
  await page.locator("#wireLabel").fill("Camera feed");
  await page.locator("#wireLabel").press("Tab");
  assert.deepEqual(await page.evaluate(() => state.connections.slice(0, 2).map(wire => wire.label)), ["Camera feed", "Camera feed"]);
  assert.equal(await page.evaluate(() => activeEngineBridge().scene.selectedWireIds.has("physical-1")), true);
  await page.evaluate(() => {
    const bridge = activeEngineBridge();
    bridge.scene.selectOnly("strict-a");
    bridge.updateSelectionHud();
    bridge.scheduleRender();
  });
  const portalPoint = await page.evaluate(() => {
    const bridge = activeEngineBridge(), overlay = bridge.visibleJumpLinkOverlays().find(item => item.id === "strict-pair");
    const world = overlay.points[Math.floor(overlay.points.length / 2)];
    const rect = bridge.canvas.getBoundingClientRect();
    return { x: rect.x + (world.x - bridge.camera.x) * bridge.camera.zoom,
      y: rect.y + (world.y - bridge.camera.y) * bridge.camera.zoom };
  });
  await page.mouse.click(portalPoint.x, portalPoint.y);
  assert.equal(await page.evaluate(() => activeEngineBridge().scene.selectedJumpLinkId), "strict-pair");
  assert.equal(await page.locator("#jumpLinkLabel").inputValue(), "Camera feed");
  await rendered(page, "Camera feed");
  await page.locator("#jumpLinkLabel").fill("Program return");
  await page.locator("#jumpLinkLabel").press("Tab");
  assert.deepEqual(await page.evaluate(() => state.connections.slice(0, 2).map(wire => wire.label)), ["Program return", "Program return"]);
  assert.equal(await page.evaluate(() => activeEngineBridge().scene.selectedJumpLinkId), "strict-pair");
  await rendered(page, "Program return");
  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.press("Control+z");
  assert.deepEqual(await page.evaluate(() => state.connections.slice(0, 2).map(wire => wire.label)), ["Camera feed", "Camera feed"]);
  await page.keyboard.press("Control+Shift+z");
  assert.deepEqual(await page.evaluate(() => state.connections.slice(0, 2).map(wire => wire.label)), ["Program return", "Program return"]);
  await page.evaluate(() => restoreSnapshot(projectSnapshot()));
  assert.deepEqual(await page.evaluate(() => state.connections.slice(0, 2).map(wire => wire.label)), ["Program return", "Program return"]);
  checks.push("physical-leg and portal inspectors edit one saved Jump cable label; selection, undo, redo and reload preserve it");

  await page.evaluate(() => { const b = activeEngineBridge(); b.scene.selectOnly("direct-source"); b.updateSelectionHud(); });
  const rebuildsBeforeRename = await page.evaluate(() => activeEngineBridge().renderer.fullRebuildCount);
  const nameInput = page.locator("#deviceNameInput");
  await nameInput.fill("E2 Bkup");
  await rendered(page, normal.replace("E2 Main", "E2 Bkup"));
  await nameInput.evaluate(input => input.setSelectionRange(4, 4));
  await nameInput.pressSequentially("ac", { delay: 40 });
  assert.deepEqual(await nameInput.evaluate(input => ({ value: input.value, focused: document.activeElement === input, caret: input.selectionStart })),
    { value: "E2 Backup", focused: true, caret: 6 });
  assert.equal(await page.evaluate(() => projectSnapshot().devices.find(d => d.instanceId === "direct-source").name), "E2 Backup");
  assert.equal(await page.evaluate(() => activeEngineBridge().scene.getDevice("direct-source").label), "E2 Backup");
  assert.equal(await page.evaluate(() => activeEngineBridge().renderer.fullRebuildCount), rebuildsBeforeRename);
  await rendered(page, normal.replace("E2 Main", "E2 Backup"));
  await page.screenshot({ path: join(directory, "live-name-while-typing.png") });
  checks.push("name is stored and rendered while typing without Enter/blur, focus loss, caret jumps or full scene rebuilds");
  await nameInput.press("Tab");
  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.press("Control+z"); await rendered(page, normal);
  assert.equal(await page.evaluate(() => instanceById("direct-source").name), "E2 Main");
  await page.keyboard.press("Control+Shift+z"); await rendered(page, normal.replace("E2 Main", "E2 Backup"));
  checks.push("one undo restores the name before typing; redo restores the whole rename");
  await page.evaluate(() => { const b = activeEngineBridge(); b.scene.selectConnectorOnly("direct-source", "signal"); b.updateSelectionHud(); });
  await page.locator('[data-canvas-connector-field="nameText"]').fill("Program Out");
  await page.locator('[data-canvas-connector-field="nameText"]').press("Tab");
  const p = await point(page, "direct"); await page.mouse.move(p.x, p.y);
  const renamed = "E2 Backup - Program Out to Projector Left - HDMI IN - 25 m";
  await rendered(page, renamed); await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.press("Control+z");
  await page.mouse.move(p.x + 1, p.y); await rendered(page, highlighted.replace("E2 Main", "E2 Backup"));
  await page.keyboard.press("Control+Shift+z"); await page.mouse.move(p.x, p.y); await rendered(page, renamed);
  checks.push("real device/node inspector renames plus native undo/redo refresh the actual Engine label layer");
  await leaveCable(page, false);
  await page.evaluate(() => restoreSnapshot(projectSnapshot()));
  await page.evaluate(() => activeEngineBridge().fitToView());
  await rendered(page, normal.replace("E2 Main", "E2 Backup"));
  checks.push("saved-project snapshot reload retains renamed caption identities");

  const download = page.waitForEvent("download"); await page.locator("#exportHtml").click();
  await (await download).saveAs(join(directory, "captions.html"));
  const offlineContext = await browser.newContext({ viewport: { width: 1800, height: 1250 }, offline: true });
  const viewer = await offlineContext.newPage(); observe(viewer); await viewer.goto(`file://${directory}/captions.html`);
  await viewer.waitForFunction(() => window.outputViewer?.model);
  await interactions(viewer, true, true, "Program return");
  const rebuilds = await viewer.evaluate(() => outputViewer.renderer.fullRebuildCount);
  const hover = await point(viewer, "direct"); await viewer.mouse.move(hover.x, hover.y); await rendered(viewer, renamed);
  await viewer.evaluate(() => { outputViewer.camera.y += 5000; outputViewer.requestRender(); });
  await rendered(viewer, renamed, false);
  assert.equal(await viewer.evaluate(() => outputViewer.hoveredWireId), null);
  await viewer.locator('[data-action="fit"]').click(); await viewer.mouse.move(5, 5);
  await viewer.locator('[data-action="theme"]').click();
  await viewer.screenshot({ path: join(directory, "offline-light.png") });
  assert.equal(await viewer.evaluate(() => outputViewer.renderer.fullRebuildCount), rebuilds);
  checks.push("offline camera changes clear stale hover; Fit/light mode do not rebuild the scene");
  await viewer.setViewportSize({ width: 390, height: 844 }); await viewer.locator('[data-action="fit"]').click();
  await viewer.screenshot({ path: join(directory, "offline-mobile.png") });

  const popup = page.waitForEvent("popup"); await page.evaluate(() => exportChromiumPdfReport());
  const print = await popup; observe(print); await print.waitForSelector("svg[data-avdesigner-output=engine-svg]");
  const labels = await print.locator('.drawing-frame [data-layer="labels"]').textContent();
  assert.ok(labels.includes(normal.replace("E2 Main", "E2 Backup"))); assert.ok(!labels.includes(renamed));
  assert.ok(!labels.includes("Camera Main to Stage Screen - 10 m")); assert.ok(!labels.includes("Camera Main to Stage Screen - 15 ft"));
  assert.ok(!labels.includes("Program return"));
  assert.equal(await print.locator("[data-jump-link-id]").count(), 0);
  await print.emulateMedia({ media: "print" });
  await print.pdf({ path: join(directory, "captions.pdf"), format: "A3", landscape: true, printBackground: true, preferCSSPageSize: true });
  assert.ok(readFileSync(join(directory, "captions.pdf")).length > 1000);
  checks.push("Chromium reference PDF retains normal captions but prints no Jump cable captions or virtual portal paths");
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ passed: checks.length, failed: 0, skipped: 0, checks, errors, directory }, null, 2));
} finally { await browser.close(); }
