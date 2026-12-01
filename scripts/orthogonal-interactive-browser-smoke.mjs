import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { cableTypeSelectionFixture } from "../fixtures/cable-type-selection.mjs";

const { chromium } = createRequire(import.meta.url)(process.env.AVDESIGNER_PLAYWRIGHT_PATH || "playwright");
const base = new URL(process.env.AVDESIGNER_BASE_URL || "http://127.0.0.1:8955");
assert.ok(["127.0.0.1", "localhost"].includes(base.hostname));
const browser = await chromium.launch({ headless: true, executablePath: process.env.AVDESIGNER_CHROME_PATH ||
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" });
const p = (x, y) => ({ x, y });
const orthogonal = path => path.slice(1).forEach((point, i) =>
  assert.notEqual(point.x === path[i].x, point.y === path[i].y));
const author = (wire, routePoints) => Object.assign(wire, {
  manualRoute: true, manualRouteStyle: "orthogonal", routeAutomatic: false, routePoints
});
function fixture(y, count) {
  const project = cableTypeSelectionFixture();
  project.wireMode = "orthogonal";
  project.devices[1].y = y;
  project.connections = project.connections.slice(0, count);
  project.connections.forEach((wire, i) => Object.assign(wire, {
    routeStyle: "orthogonal", routeAutomatic: true, manualRoute: false, orthogonalRoutePoints: [],
    cableNumber: "VX-00" + (i + 1)
  }));
  return project;
}

try {
  const ctx = await browser.newContext({ viewport: { width: 2080, height: 1180 }, acceptDownloads: true });
  await ctx.route("**/*", route => new URL(route.request().url()).origin === base.origin &&
    route.request().method() === "GET" ? route.continue() : route.abort());
  await ctx.route("**/account-config.json", route => route.fulfill({ json: { configured: false } }));
  const page = await ctx.newPage(), errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("dialog", dialog => dialog.accept());
  await page.addInitScript(() => { window.showSaveFilePicker = undefined; });
  await page.goto(base.href);
  await page.waitForFunction(() => typeof activeEngineBridge === "function" && activeEngineBridge()?.ready && localUserSettingsLoaded);
  const frame = () => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  const load = async (project, zoom = .85, center = p(550, 350)) => {
    const data = Buffer.isBuffer(project) ? project : Buffer.from(JSON.stringify(project));
    await page.locator("#fileInput").setInputFiles({ name: "routing.avd", mimeType: "application/json", buffer: data });
    await page.waitForFunction(() => activeEngineBridge()?.ready);
    await page.evaluate(({ zoom, center }) => activeEngineBridge().centerCameraAtWorldPoint(center, "interactive-orthogonal", { zoom }),
      { zoom, center });
    await frame();
  };
  const screen = point => page.evaluate(point => {
    const b = activeEngineBridge(), rect = b.canvas.getBoundingClientRect(), s = b.worldToScreenPoint(point);
    return [rect.x + s.x, rect.y + s.y];
  }, point);
  const port = (deviceId, id = "port-0") => page.evaluate(([deviceId, id]) => {
    const { scene } = activeEngineBridge();
    return scene.connectorWorldPoint(scene.getDevice(deviceId), scene.getConnector(deviceId, id));
  }, [deviceId, id]);
  const click = async (point, options) => page.mouse.click(...await screen(point), options);
  const press = async point => { await page.mouse.move(...await screen(point)); await page.mouse.down(); };
  const move = async point => page.mouse.move(...await screen(point), { steps: 10 });
  const selected = () => page.evaluate(() => [...activeEngineBridge().scene.selectedWireIds]);
  const read = () => page.evaluate(() => {
    const b = activeEngineBridge();
    return structuredClone({ raw: state.connections, paths: b.scene.wires.map(wire => b.scene.wireRenderPolyline(wire)),
      history: b.commandIndex, dirty: b.productionDirty, mutations: b.mutations.stats().mutationCount });
  });
  const preview = () => page.evaluate(() => {
    const wire = activeEngineBridge().interactionRenderState().tempWire;
    return [wire.from, ...wire.routePoints, wire.to];
  });

  const authoredProject = () => {
    const project = fixture(144, 1);
    author(project.connections[0], [p(440, 170), p(440, 255), p(650, 255), p(650, 314)]);
    return project;
  };
  for (const zoom of [.3, 1.15]) {
    for (const axis of ["horizontal", "vertical"]) {
      const location = axis === "horizontal" ? p(545, 255) : p(440, 210);
      const target = axis === "horizontal" ? p(location.x, location.y + 32 / zoom) : p(location.x + 32 / zoom, location.y);
      let plain;
      for (const modifier of ["plain", "held", "late"]) {
        await load(authoredProject(), zoom);
        await click(location);
        const before = await read();
        if (modifier === "held") await page.keyboard.down("Shift");
        await press(location);
        if (modifier === "late") await page.keyboard.down("Shift");
        await move(target);
        const draft = await read();
        const [path] = draft.paths;
        assert.notDeepEqual(draft.paths, before.paths);
        assert.equal(path.length, before.paths[0].length, "drag moves a span without adding bends");
        assert.deepEqual(path[0], before.paths[0][0]);
        assert.deepEqual(path.at(-1), before.paths[0].at(-1));
        orthogonal(path);
        assert.deepEqual(draft.raw, before.raw);
        if (modifier === "late") await page.keyboard.up("Shift");
        await page.mouse.up();
        await page.keyboard.up("Shift");
        const committed = await read();
        assert.deepEqual(committed.paths, draft.paths);
        assert.equal(committed.history, before.history + 1);
        if (modifier === "plain") plain = committed.paths;
        else assert.deepEqual(committed.paths, plain, "Shift and plain drags use identical geometry");
      }
    }
    for (const layout of ["left to right", "input first", "outward-facing"]) {
      const project = fixture(-156, 0);
      const inputFirst = layout === "input first";
      if (layout === "outward-facing") {
        project.devices[0].x = 800;
        project.devices[1].x = 100;
      }
      await load(project, zoom);
      const start = inputFirst ? "sink" : "source";
      const end = inputFirst ? "source" : "sink";
      const outward = inputFirst ? -1 : 1;
      await press(await port(start));
      await move(await port(end));
      const normal = await preview();
      const anchor = normal[0], destination = normal.at(-1);
      if (layout === "left to right") {
        assert.deepEqual(normal, [anchor, p(537, anchor.y), p(537, destination.y), destination], "baseline shape");
      }
      orthogonal(normal);
      assert.ok((normal[1].x - anchor.x) * outward >= 33);
      assert.ok((destination.x - normal.at(-2).x) * outward >= 33);
      await page.keyboard.down("Shift");
      await frame();
      assert.deepEqual(await preview(), normal);
      await page.keyboard.up("Shift");
      await frame();
      assert.deepEqual(await preview(), normal);
      await page.keyboard.down("Shift");
      await move(p(destination.x + 2 / zoom, destination.y));
      assert.deepEqual(await preview(), normal, "Shift does not change the route on mouse movement either");
      await page.mouse.up();
      await page.keyboard.up("Shift");
      const { paths, raw } = await read();
      assert.deepEqual(paths[0], raw[0].from.deviceId === start ? normal : [...normal].reverse());
    }
    console.log(`PASS: plain and Shift segment dragging and unchanged creation preview at ${Math.round(zoom * 100)}% zoom`);
  }
  let q = fixture(160, 0);
  await load(q);
  await page.locator("#wirePlacementSelect").selectOption("manual");
  await click(await port("source"));
  await click(p(410, 360));
  await move(await port("sink"));
  const waypointRoute = await preview();
  await page.keyboard.down("Shift");
  assert.deepEqual(await preview(), waypointRoute);
  await click(await port("sink"));
  await page.keyboard.up("Shift");
  assert.ok((await read()).raw[0].routePoints.some(point => point.x === 410 && point.y === 360));
  await page.locator("#wirePlacementSelect").selectOption("auto");
  console.log("PASS: clicked waypoints retain their existing behavior");

  await load(authoredProject());
  const span = p(545, 255), before = await read();
  await click(span);
  await page.keyboard.down("Shift"); await click(span); await page.keyboard.up("Shift");
  assert.deepEqual(await selected(), []);
  assert.deepEqual(await read(), before);
  await page.keyboard.down("Shift"); await click(span); await page.keyboard.up("Shift");
  assert.deepEqual(await selected(), ["cable-0"]);
  await page.keyboard.down("Shift"); await press(span); await move(p(580, 255)); await page.mouse.up(); await page.keyboard.up("Shift");
  assert.deepEqual(await read(), before, "drag along the span is not an edit");
  await page.keyboard.down("Shift"); await press(span); await move(p(545, 300)); await move(span); await page.mouse.up(); await page.keyboard.up("Shift");
  assert.deepEqual(await read(), before, "return to the origin stays a no-op");
  await page.keyboard.down("Shift"); await press(span); await move(p(545, 300)); await page.keyboard.press("Escape");
  await page.mouse.up(); await page.keyboard.up("Shift");
  assert.deepEqual(await read(), before, "Escape cancels a segment drag without committing");

  await load(fixture(0, 1));
  const middle = p(520, 170);
  const straight = await read();
  await click(middle, { button: "right" });
  await page.getByRole("button", { name: "Create Corner", exact: true }).click();
  const corner = await read();
  assert.equal(corner.history, straight.history + 1);
  assert.equal(corner.raw[0].routePoints.length, 1);
  const handle = corner.raw[0].routePoints[0];
  assert.ok(Math.abs(handle.x - middle.x) <= 1 && handle.y === middle.y);
  await page.keyboard.down("Shift"); await click(handle); await page.keyboard.up("Shift");
  assert.deepEqual(await selected(), []);
  assert.deepEqual(await read(), corner, "Shift-clicking the handle is also selection only");
  await click(handle);
  await press(handle);
  await move(p(520, 250));
  const cornerDraft = await read();
  await page.mouse.up();
  const moved = await read();
  assert.notDeepEqual(moved.paths, corner.paths);
  assert.deepEqual(moved.paths, cornerDraft.paths);
  orthogonal(moved.paths[0]);
  assert.deepEqual(moved.paths[0][0], straight.paths[0][0]);
  assert.deepEqual(moved.paths[0].at(-1), straight.paths[0].at(-1));
  assert.equal(moved.history, corner.history + 1);
  await page.locator("#undoAction").click();
  assert.deepEqual((await read()).raw, corner.raw);
  assert.deepEqual((await read()).paths, corner.paths);
  await page.locator("#undoAction").click();
  assert.deepEqual((await read()).paths, straight.paths);
  await page.locator("#redoAction").click();
  assert.deepEqual((await read()).raw, corner.raw);
  await page.locator("#redoAction").click();
  assert.deepEqual((await read()).raw, moved.raw);
  assert.deepEqual((await read()).paths, moved.paths);
  const downloaded = page.waitForEvent("download");
  await page.locator("#saveProjectAs").click();
  await load(await readFile(await (await downloaded).path()));
  assert.deepEqual((await read()).paths, moved.paths);
  assert.deepEqual((await read()).raw, moved.raw);
  const exported = page.waitForEvent("download");
  await page.locator("#exportHtml").click();
  const directory = await mkdtemp(join(tmpdir(), "wirenexus-ortho-interactive-"));
  const offline = await browser.newContext({ offline: true });
  try {
    const path = join(directory, "routing.html");
    await (await exported).saveAs(path);
    const viewer = await offline.newPage();
    await viewer.goto(pathToFileURL(path).href);
    await viewer.waitForFunction(() => typeof outputViewer !== "undefined" && outputViewer?.model);
    assert.deepEqual(await viewer.evaluate(() => {
      const scene = outputViewer.scene;
      return scene.wireRenderPolyline(scene.getWire("cable-0"));
    }), moved.paths[0]);
  } finally {
    await offline.close();
    await rm(directory, { recursive: true, force: true });
  }
  console.log("PASS: Shift-click, no-op and cancellation, Create Corner and corner dragging, Undo/Redo, .avd reopen, and offline HTML");

  for (const zoom of [.2, .7, 1.6]) {
    q = fixture(160, 1);
    author(q.connections[0], [p(464, 170), p(464, 179), p(630, 179), p(630, 330)]);
    await load(q, zoom, p(530, 220));
    await click(p(535, 179));
    await press(p(464, 174.5));
    assert.equal(await page.evaluate(() => activeEngineBridge().wireSegmentDrag?.segmentIndex), 1);
    await move(p(500, 174.5)); await page.mouse.up();
    const points = (await read()).raw[0].routePoints;
    assert.equal(points[0].x, points[1].x);
    assert.notEqual(points[0].x, 464);
    await press(points[1]);
    assert.notEqual(await page.evaluate(() => activeEngineBridge().routePointDrag?.pointIndex), undefined);
    await page.mouse.up();
  }
  console.log("PASS: short segments and exact corner targets at 20%, 70%, and 160% zoom");

  q = fixture(140, 3);
  for (let i = 0; i < 3; i++) {
    author(q.connections[i], [p(430 + i * 14, 170 + i * 64), p(430 + i * 14, 265),
      p(675 - i * 16, 265), p(675 - i * 16, 310 + i * 64)]);
  }
  await load(q);
  await click(p(444, 245));
  await click(p(545, 265));
  assert.deepEqual(await selected(), ["cable-1"]);
  const overlap = await read();
  await page.keyboard.down("Alt"); await click(p(545, 265)); await page.keyboard.up("Alt");
  assert.deepEqual(await selected(), ["cable-2"]);
  await page.keyboard.down("Alt"); await click(p(545, 265)); await page.keyboard.up("Alt");
  assert.deepEqual(await selected(), ["cable-0"]);
  await page.keyboard.down("Shift"); await click(p(710, 438)); await page.keyboard.up("Shift");
  assert.deepEqual(await selected(), ["cable-0", "cable-2"]);
  await page.keyboard.down("Meta"); await click(p(710, 374)); await page.keyboard.up("Meta");
  assert.deepEqual(await selected(), ["cable-0", "cable-2", "cable-1"]);
  assert.deepEqual(await read(), overlap);
  await page.keyboard.down("Control"); await click(p(710, 438)); await page.keyboard.up("Control");
  await page.getByRole("button", { name: "Create Corner", exact: true }).waitFor({ timeout: 3000 });
  assert.deepEqual(await read(), overlap);
  await page.keyboard.press("Escape");
  await click(p(710, 310), { button: "right" });
  await page.getByRole("button", { name: "Create Corner", exact: true }).waitFor({ timeout: 3000 });
  await page.keyboard.press("Escape");
  console.log("PASS: selection preference, Option cycling, Shift/Command selection, and macOS Ctrl-click menu");

  q = fixture(128, 1);
  author(q.connections[0], [p(450, 170), p(450, 230), p(620, 230), p(620, 298)]);
  q.devices.push({ ...structuredClone(q.devices[1]), instanceId: "spare", x: 650, y: -180 });
  await load(q, .85, p(575, 425));
  await page.keyboard.down("Shift");
  await press(await port("sink"));
  assert.ok(await page.evaluate(() => activeEngineBridge().pendingWireRewire), "occupied connector still owns Shift press");
  await move(await port("spare"));
  const replug = await page.evaluate(() => {
    const b = activeEngineBridge();
    const wire = b.interactionRenderState().tempWire;
    return { active: Boolean(b.wireCreate?.rewire), valid: wire?.validTarget, reason: b.wireCreate?.compatibility?.reason };
  });
  assert.deepEqual([replug.active, replug.valid], [true, true], JSON.stringify(replug));
  await page.mouse.up(); await page.keyboard.up("Shift");
  await frame();
  assert.equal((await read()).raw[0].to.deviceId, "spare");
  await press(p(100, 40));
  await page.keyboard.down("Shift");
  await move(p(205, 72));
  const axis = await page.evaluate(() => activeEngineBridge().dragSession?.axisLock);
  assert.equal(axis, "x");
  await page.mouse.up(); await page.keyboard.up("Shift");

  q = fixture(0, 0);
  q.looms = [{ id: "axis-loom", name: "LM-Axis", sideA: { ...p(420, 340), label: "A" },
    sideB: { ...p(680, 340), label: "B" }, routeStyle: "orthogonal", routePoints: [] }];
  await load(q);
  await page.keyboard.down("Shift");
  await press(p(550, 340));
  await move(p(620, 364));
  await page.mouse.up(); await page.keyboard.up("Shift");
  const loom = await page.evaluate(() => activeEngineBridge().mutations.root.looms[0]);
  assert.ok(loom.sideA.x > 420 && loom.sideB.x > 680);
  assert.equal(loom.sideA.y, 340);
  assert.equal(loom.sideB.y, 340);
  console.log("PASS: Shift still replugs occupied connectors and locks device and Loom drag axes");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
