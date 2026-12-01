import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { cableTypeSelectionFixture } from "../fixtures/cable-type-selection.mjs";

const { chromium } = createRequire(import.meta.url)(process.env.AVDESIGNER_PLAYWRIGHT_PATH || "playwright");
const base = new URL(process.env.AVDESIGNER_BASE_URL || "http://127.0.0.1:8959");
assert.ok(["127.0.0.1", "localhost"].includes(base.hostname));
const browser = await chromium.launch({ headless: true, executablePath: process.env.AVDESIGNER_CHROME_PATH ||
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" });
const p = (x, y) => ({ x, y });
const fixture = () => ({ ...cableTypeSelectionFixture(), wireMode: "orthogonal", connections: [] });

try {
  const ctx = await browser.newContext({ viewport: { width: 2080, height: 1180 }, acceptDownloads: true });
  await ctx.route("**/*", route => new URL(route.request().url()).origin === base.origin &&
    route.request().method() === "GET" ? route.continue() : route.abort());
  await ctx.route("**/account-config.json", route => route.fulfill({ json: { configured: false } }));
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("dialog", dialog => dialog.accept());
  await page.addInitScript(() => { window.showSaveFilePicker = undefined; });
  await page.goto(base.href);
  await page.waitForFunction(() => typeof activeEngineBridge === "function" && activeEngineBridge()?.ready && localUserSettingsLoaded);
  const load = async (project, zoom = 1) => {
    const buffer = Buffer.isBuffer(project) ? project : Buffer.from(JSON.stringify(project));
    await page.locator("#fileInput").setInputFiles({ name: "progressive.avd", mimeType: "application/json", buffer });
    await page.waitForFunction(() => activeEngineBridge()?.ready);
    await page.evaluate(zoom => activeEngineBridge().centerCameraAtWorldPoint({ x: 530, y: 340 }, "progressive-smoke", { zoom }), zoom);
  };
  const screen = point => page.evaluate(point => {
    const b = activeEngineBridge(), rect = b.canvas.getBoundingClientRect(), s = b.worldToScreenPoint(point);
    return [rect.x + s.x, rect.y + s.y];
  }, point);
  const port = (deviceId, connectorId = "port-0") => page.evaluate(([id, connector]) => {
    const { scene } = activeEngineBridge();
    return scene.connectorWorldPoint(scene.getDevice(id), scene.getConnector(id, connector));
  }, [deviceId, connectorId]);
  const move = async point => page.mouse.move(...await screen(point), { steps: 8 });
  const click = async (point, options) => page.mouse.click(...await screen(point), options);
  const read = () => page.evaluate(() => {
    const b = activeEngineBridge(), draft = b.wireCreate, preview = b.interactionRenderState().tempWire;
    return structuredClone({
      active: Boolean(draft?.progressive?.active), corners: draft?.routePoints || [],
      path: preview && [preview.from, ...preview.routePoints, preview.to], valid: preview?.validTarget,
      reason: preview?.targetError, wires: state.connections, history: b.commandIndex,
      savedPaths: b.scene.wires.map(wire => b.scene.wireRenderPolyline(wire))
    });
  });
  const near = (actual, expected) => assert.ok(Math.abs(actual - expected) <= 2, `${actual} near ${expected}`);
  let committed;
  for (const zoom of [.3, 1, 1.6]) {
    const project = fixture();
    project.devices[1].y = 170;
    await load(project, zoom);
    await move(await port("source"));
    await page.mouse.down();
    const start = (await read()).path[0];
    await move(p(440, start.y + 3 / zoom));
    const initial = (await read()).path;
    assert.equal(initial.length, 2);
    assert.equal(initial[1].y, start.y);
    near(initial[1].x, 440);
    await page.mouse.up();
    const first = await read(), a = first.corners[0];
    assert.ok(first.active);
    assert.deepEqual(first.path, initial);
    assert.equal(first.wires.length, 0);
    await move(p(a.x + 22 / zoom, a.y + 3 / zoom));
    assert.deepEqual((await read()).path, initial, "sub-threshold travel cannot create a vertical leg");
    await move(p(a.x + 4 / zoom, 265));
    const vertical = (await read()).path;
    assert.deepEqual(vertical.slice(0, 2), initial);
    assert.equal(vertical[2].x, a.x);
    near(vertical[2].y, 265);
    await page.mouse.down();
    assert.deepEqual((await read()).corners, [a], "later left presses also wait for release");
    await page.mouse.up();
    const b = (await read()).corners[1];
    assert.deepEqual(b, vertical[2]);
    await move(p(615, b.y + 3 / zoom));
    const horizontal = (await read()).path;
    assert.deepEqual(horizontal.slice(0, 3), [start, a, b]);
    assert.equal(horizontal[3].y, b.y);
    await click(p(615, b.y + 3 / zoom), { button: "right" });
    const fixed = (await read()).corners;
    assert.deepEqual(fixed, horizontal.slice(1));
    assert.equal((await read()).wires.length, 0);
    const wrong = await port("sink", "port-3");
    await move(wrong);
    const rejected = await read();
    assert.equal(rejected.valid, false);
    assert.ok(rejected.reason);
    await page.getByRole("status").filter({ hasText: rejected.reason }).waitFor();
    await click(wrong);
    assert.deepEqual((await read()).corners, fixed);
    assert.equal((await read()).history, first.history);
    const destination = await port("sink");
    await move(destination);
    const final = await read();
    assert.ok(final.valid, final.reason);
    assert.deepEqual(final.path.slice(1, 4), fixed);
    assert.equal(final.path.at(-2).y, final.path.at(-1).y);
    assert.ok(final.path.at(-2).x <= final.path.at(-1).x - 33);
    await click(destination);
    committed = await read();
    assert.equal(committed.active, false);
    assert.deepEqual(committed.savedPaths[0], final.path);
    assert.equal(committed.wires[0].from.deviceId, "source");
    assert.equal(committed.wires[0].to.deviceId, "sink");
    assert.equal(committed.wires[0].from.connectorId, "port-0");
    assert.equal(committed.wires[0].to.connectorId, "port-0");
    assert.equal(committed.wires[0].manualRoute, true);
    assert.equal(committed.history, first.history + 1);
    await page.locator("#undoAction").click();
    assert.equal((await read()).wires.length, 0);
    await page.locator("#redoAction").click();
    assert.deepEqual((await read()).savedPaths, committed.savedPaths);
    console.log(`PASS: hold, release, alternating legs, jitter, right-click, rejection and one-click commit at ${zoom * 100}%`);
  }
  const save = page.waitForEvent("download");
  await page.locator("#saveProjectAs").click();
  await load(await readFile(await (await save).path()));
  assert.deepEqual((await read()).savedPaths, committed.savedPaths);
  const reopened = (await read()).wires[0], original = committed.wires[0];
  for (const field of ["id", "from", "to", "routePoints", "manualRoute", "manualRouteStyle", "routeStyle",
    "cableType", "customColor", "length", "label", "notes", "fiberMode", "hideLabel"]) {
    assert.deepEqual(reopened[field], original[field], field);
  }
  const exported = page.waitForEvent("download");
  await page.locator("#exportHtml").click();
  const dir = await mkdtemp(join(tmpdir(), "wnx-progressive-viewer-"));
  const offline = await browser.newContext({ offline: true });
  try {
    const file = join(dir, "progressive.html");
    await (await exported).saveAs(file);
    const viewer = await offline.newPage();
    await viewer.goto(pathToFileURL(file).href);
    await viewer.waitForFunction(() => typeof outputViewer !== "undefined" && outputViewer?.model);
    assert.deepEqual(await viewer.evaluate(() => {
      const { scene } = outputViewer;
      return scene.wires.map(wire => scene.wireRenderPolyline(wire));
    }), committed.savedPaths);
  } finally {
    await offline.close();
    await rm(dir, { recursive: true, force: true });
  }
  console.log("PASS: exact route through Undo/Redo, .avd reopen and offline HTML");

  const verticalProject = fixture();
  const source = verticalProject.devices[0];
  source.x = 400;
  source.templateOverride.connectors[0].anchors = [{ id: "bottom", side: "bottom", x: 120, y: 430 }];
  source.templateOverride.connectors[0].primaryAnchorId = "bottom";
  await load(verticalProject);
  await move(await port("source"));
  await page.mouse.down();
  const start = (await read()).path[0];
  await move(p(start.x + 2, start.y + 70));
  const lead = (await read()).path;
  assert.equal(lead[1].x, start.x);
  assert.ok(lead[1].y >= start.y + 66);
  await page.mouse.up();
  await move(p(start.x + 140, lead[1].y + 4));
  const next = (await read()).path;
  assert.deepEqual(next.slice(0, 2), lead);
  assert.equal(next[2].y, lead[1].y);
  const [x, y] = await screen(next[2]);
  await page.mouse.down({ button: "middle" });
  await page.mouse.move(x + 50, y + 25, { steps: 5 });
  await page.mouse.up({ button: "middle" });
  await page.keyboard.down("Meta");
  await page.mouse.wheel(0, -80);
  await page.keyboard.up("Meta");
  await move(p(start.x + 130, lead[1].y + 4));
  assert.deepEqual((await read()).path.slice(0, 2), lead, "panning and zooming keep the fixed lead");
  await page.keyboard.press("Escape");
  assert.equal((await read()).path, null);
  assert.equal((await read()).wires.length, 0);
  assert.deepEqual(errors, []);
  console.log("PASS: vertical-first physical anchor, panning and zooming, and Escape cancellation");
} finally {
  await browser.close();
}
