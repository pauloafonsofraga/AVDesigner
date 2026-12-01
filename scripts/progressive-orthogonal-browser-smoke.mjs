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
  await page.locator("#wirePlacementSelect").selectOption("manual");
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
    const [x, y] = await screen(p(initial[1].x, (start.y + 265) / 2));
    const clip = { x: Math.round(x) - 4, y: Math.round(y) - 4, width: 8, height: 8 };
    const straightPixels = zoom === 1 ? await page.screenshot({ clip }) : null;
    await move(p(440, 265));
    const held = await read();
    assert.equal(held.active, false);
    assert.deepEqual(held.corners, [], "a held bend is not fixed yet");
    assert.equal(held.path.length, 3, "both legs are already visible before mouse-up");
    assert.deepEqual(held.path.slice(0, 2), initial);
    assert.equal(held.path[2].x, initial[1].x);
    near(held.path[2].y, 265);
    if (straightPixels) {
      await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
      assert.notDeepEqual(await page.screenshot({ clip }), straightPixels, "the perpendicular leg is rendered while held");
    }
    await page.mouse.up();
    const first = await read(), a = first.corners[0];
    assert.ok(first.active);
    assert.deepEqual(first.path, held.path, "releasing fixes the bend without changing the preview");
    assert.deepEqual(first.corners, [initial[1]]);
    assert.equal(first.wires.length, 0);
    await click(p(440, 265), { button: "right" });
    const backToStart = await read();
    assert.ok(backToStart.active, "stepping back past the first bend keeps the draft open");
    assert.deepEqual(backToStart.corners, []);
    assert.deepEqual(backToStart.path, held.path, "the undone bend becomes a preview again");
    await click(p(440, 265), { button: "right" });
    assert.deepEqual(await read(), backToStart, "right-click with no fixed bend does nothing");
    await click(p(440, 265));
    assert.deepEqual((await read()).corners, [a], "left-click can fix the first bend again");
    await move(p(a.x + 22 / zoom, a.y + 3 / zoom));
    assert.deepEqual((await read()).path, initial, "sub-threshold travel cannot create a vertical leg");
    await move(p(a.x + 4 / zoom, 265));
    const vertical = (await read()).path;
    assert.deepEqual(vertical.slice(0, 2), initial);
    assert.equal(vertical[2].x, a.x);
    near(vertical[2].y, 265);
    await move(p(a.x - 45, 265));
    const left = (await read()).path;
    assert.equal(left.length, 4, "sideways motion after the first release previews the next leg");
    assert.deepEqual(left.slice(0, 3), vertical);
    near(left[3].x, a.x - 45);
    assert.equal(left[3].y, vertical[2].y);
    await move(p(a.x + 65, 285));
    const right = await read();
    assert.deepEqual(right.corners, [a]);
    assert.deepEqual(right.path.slice(0, 2), initial);
    assert.equal(right.path[2].x, a.x);
    near(right.path[2].y, 285);
    assert.equal(right.path[3].y, right.path[2].y);
    near(right.path[3].x, a.x + 65);
    await page.mouse.down();
    assert.deepEqual((await read()).corners, [a], "later left presses also wait for release");
    await page.mouse.up();
    const second = await read(), b = second.corners[1];
    assert.deepEqual(second.corners, [a, right.path[2]], "the click fixes only the vertical leg");
    assert.deepEqual(second.path, right.path, "the horizontal preview stays in place");
    await move(p(615, b.y + 45));
    const horizontal = (await read()).path;
    assert.deepEqual(horizontal.slice(0, 3), [start, a, b]);
    assert.equal(horizontal[3].y, b.y);
    assert.equal(horizontal[4].x, horizontal[3].x);
    near(horizontal[4].y, b.y + 45);
    await click(p(615, b.y + 45));
    const fixed = (await read()).corners;
    assert.deepEqual(fixed, horizontal.slice(1, -1), "the left click fixes only the horizontal leg");
    await click(p(615, b.y + 45), { button: "right" });
    const backOne = await read();
    assert.ok(backOne.active);
    assert.deepEqual(backOne.corners, [a, b], "right-click removes only the most recent fixed bend");
    assert.deepEqual(backOne.path, horizontal);
    assert.equal(backOne.wires.length, 0);
    assert.equal(backOne.history, first.history);
    await click(p(615, b.y + 45));
    assert.deepEqual((await read()).corners, fixed);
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
    console.log(`PASS: hold, release, alternating legs, right-click step back, rejection and one-click commit at ${zoom * 100}%`);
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
  await move(p(start.x + 140, lead[1].y + 4));
  const held = (await read()).path;
  assert.equal(held.length, 3, "the horizontal leg is visible while a bottom connector is held");
  assert.equal(held[1].x, start.x);
  assert.equal(held[2].y, held[1].y);
  await page.mouse.up();
  const next = (await read()).path;
  assert.deepEqual(next, held);
  const [x, y] = await screen(next[2]);
  await page.mouse.down({ button: "middle" });
  await page.mouse.move(x + 50, y + 25, { steps: 5 });
  await page.mouse.up({ button: "middle" });
  await page.keyboard.down("Meta");
  await page.mouse.wheel(0, -80);
  await page.keyboard.up("Meta");
  await move(p(start.x + 130, held[1].y + 4));
  assert.deepEqual((await read()).path.slice(0, 2), held.slice(0, 2), "panning and zooming keep the fixed lead");
  await page.keyboard.press("Escape");
  assert.equal((await read()).path, null);
  assert.equal((await read()).wires.length, 0);
  assert.deepEqual(errors, []);
  console.log("PASS: vertical-first physical anchor, panning and zooming, and Escape cancellation");
} finally {
  await browser.close();
}
